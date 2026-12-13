import { ok, handleError, readJson } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { getUserById, publicUser, updateProfile, changePassword } from "@/lib/services/auth-service";
import { profilePatchSchema, changePasswordSchema } from "@/lib/schemas";
import { ApiError } from "@/lib/api";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return ok({ user: null });
    const user = await getUserById(session.userId);
    if (!user) return ok({ user: null });
    return ok({ user: publicUser(user as never) });
  } catch (e) { return handleError(e); }
}

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    if (!session) throw new ApiError("You must be signed in.", 401, "UNAUTHORIZED");
    const body = profilePatchSchema.parse(await readJson(request));
    const user = await updateProfile(session.userId, body.name ?? "");
    return ok({ user: publicUser(user as never) });
  } catch (e) { return handleError(e); }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) throw new ApiError("You must be signed in.", 401, "UNAUTHORIZED");
    const body = changePasswordSchema.parse(await readJson(request));
    await changePassword(session.userId, body.currentPassword, body.newPassword);
    return ok({ changed: true });
  } catch (e) { return handleError(e); }
}
