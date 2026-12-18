import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { parse } from "cookie";
import type { AuthUser } from "@/types";

export const TOKEN_NAME = "token";
const SALT_ROUNDS = 10;
const TOKEN_EXPIRY = "30d";
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const DEV_SECRET = "local-dev-only-secret";
const MIN_SECRET_LENGTH = 32;

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= MIN_SECRET_LENGTH) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET must be set (32+ chars) in production");
  }
  return DEV_SECRET;
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, SALT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function signToken(user: AuthUser): string {
  return jwt.sign(user, getSecret(), { expiresIn: TOKEN_EXPIRY, algorithm: "HS256" });
}

function verifyToken(token: string): AuthUser | null {
  try {
    const decoded = jwt.verify(token, getSecret(), { algorithms: ["HS256"] });
    if (typeof decoded !== "object" || !decoded.userId || !decoded.username) return null;
    return { userId: String(decoded.userId), username: String(decoded.username) };
  } catch {
    return null;
  }
}

export function getTokenUserFromValue(token: string): AuthUser | null {
  return verifyToken(token);
}

export function getTokenUser(request: Request): AuthUser | null {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;
  const token = parse(cookieHeader)[TOKEN_NAME];
  return token ? verifyToken(token) : null;
}

function cookieFlags(): string {
  const secure = process.env.NODE_ENV === "production" && process.env.COOKIE_INSECURE !== "1";
  return `Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export function setTokenCookie(token: string): string {
  return `${TOKEN_NAME}=${token}; ${cookieFlags()}; Max-Age=${MAX_AGE_SECONDS}`;
}

export function clearTokenCookie(): string {
  return `${TOKEN_NAME}=; ${cookieFlags()}; Max-Age=0`;
}
