import { ok, handleError, readJson } from "@/lib/api";
import { loginSchema } from "@/lib/schemas";
import { loginUser, publicUser } from "@/lib/services/auth-service";
import { signSession, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await readJson(request));
    const user = await loginUser(body.email, body.password);
    const token = await signSession({ userId: String(user._id), email: user.email as string, accountType: user.accountType as "shopper" | "seller" });
    const store = await cookies();
    store.set(SESSION_COOKIE, token, sessionCookieOptions());
    return ok({ user: publicUser(user as never) });
  } catch (e) { return handleError(e); }
}
