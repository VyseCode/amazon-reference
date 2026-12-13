import { connection } from "next/server";
import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { questionSchema } from "@/lib/schemas";
import { listQuestions, createQuestion } from "@/lib/services/review-service";

export async function GET(request: Request) {
  await connection();
  try {
    const sp = new URL(request.url).searchParams;
    return ok(await listQuestions(sp.get("productId") ?? ""));
  } catch (e) { return handleError(e); }
}

export async function POST(request: Request) {
  try {
    const s = await requireSession();
    const body = questionSchema.parse(await readJson(request));
    return ok(await createQuestion(s.userId, body), 201);
  } catch (e) { return handleError(e); }
}
