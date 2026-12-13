import { ok, handleError, readJson } from "@/lib/api";
import { registerSchema } from "@/lib/schemas";
import { registerUser, publicUser } from "@/lib/services/auth-service";
import { signSession, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  try {
    const body = registerSchema.parse(await readJson(request));
    const user = await registerUser(body);
    const token = await signSession({ userId: String(user._id), email: user.email, accountType: user.accountType });
    const store = await cookies();
    store.set(SESSION_COOKIE, token, sessionCookieOptions());
    return ok({ user: publicUser(user.toJSON() as never) }, 201);
  } catch (e) { return handleError(e); }
}
