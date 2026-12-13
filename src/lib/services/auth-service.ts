import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { User } from "@/models";
import { serialize } from "@/lib/serialize";
import { publish } from "@/lib/events";

export function publicUser(u: {
  _id: unknown;
  name: string;
  email: string;
  accountType: string;
  storeName?: string;
  primeMember?: boolean;
}) {
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    accountType: u.accountType,
    storeName: u.storeName ?? "",
    primeMember: Boolean(u.primeMember),
  };
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  accountType: "shopper" | "seller";
}) {
  await connectDB();
  const existing = await User.findOne({ email: input.email }).select("_id").lean();
  if (existing) throw new ApiError("An account with this email already exists.", 409, "CONFLICT");
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    accountType: input.accountType,
    storeName: input.accountType === "seller" ? `${input.name}'s Store` : "",
    primeMember: false,
  });
  publish({ type: "user.registered", entity: "user", entityId: String(user._id) });
  return user;
}

export async function loginUser(email: string, password: string) {
  await connectDB();
  const user = await User.findOne({ email }).select("+passwordHash").lean();
  if (!user) throw new ApiError("Invalid email or password.", 401, "UNAUTHORIZED");
  const okPw = await bcrypt.compare(password, user.passwordHash as string);
  if (!okPw) throw new ApiError("Invalid email or password.", 401, "UNAUTHORIZED");
  return user;
}

export async function getUserById(userId: string) {
  await connectDB();
  const user = await User.findById(userId).lean();
  return user;
}

export async function updateProfile(userId: string, name: string) {
  await connectDB();
  const user = await User.findByIdAndUpdate(userId, { name }, { new: true }).lean();
  if (!user) throw new ApiError("User not found.", 404, "NOT_FOUND");
  return user;
}

export async function changePassword(userId: string, current: string, next: string) {
  await connectDB();
  const user = await User.findById(userId).select("+passwordHash").lean();
  if (!user) throw new ApiError("User not found.", 404, "NOT_FOUND");
  const okPw = await bcrypt.compare(current, user.passwordHash as string);
  if (!okPw) throw new ApiError("Current password is incorrect.", 401, "UNAUTHORIZED");
  const passwordHash = await bcrypt.hash(next, 12);
  await User.findByIdAndUpdate(userId, { passwordHash });
  return true;
}

export { serialize };
