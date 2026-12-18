import { NextRequest, NextResponse } from "next/server";
import { hashPassword, verifyPassword, signToken, setTokenCookie, clearTokenCookie } from "@/lib/auth";
import { createUser, findUserByName, getSessionUser, toUser } from "@/lib/users";
import { jsonError, readJson, asString } from "@/lib/api";
import { allowRequest, clientIp } from "@/lib/rateLimit";
import type { User } from "@/types";

// Compared against when the username doesn't exist, so a miss costs the same bcrypt time as a hit.
const DUMMY_HASH = hashPassword("timing-equalizer");

const USERNAME_PATTERN = /^[A-Za-z0-9_.-]{3,24}$/;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;
const LOGIN_LIMIT = 10;
const LOGIN_IP_LIMIT = 50;
const REGISTER_LIMIT = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const REGISTER_WINDOW_MS = 60 * 60 * 1000;

function signedIn(user: User): NextResponse {
  const res = NextResponse.json({ ok: true, user });
  res.headers.set("Set-Cookie", setTokenCookie(signToken({ userId: user.id, username: user.username })));
  return res;
}

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  if (!body) return jsonError("Expected a JSON body", 400);
  const action = asString(body.action);
  const username = asString(body.username);
  const password = typeof body.password === "string" ? body.password : "";
  const ip = clientIp(req);

  if (action === "register") {
    if (!USERNAME_PATTERN.test(username)) {
      return jsonError("Username: 3-24 letters, numbers, dots, dashes or underscores", 400);
    }
    if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
      return jsonError(`Password must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_LENGTH} characters`, 400);
    }
    if (!allowRequest(`register:${ip}`, REGISTER_LIMIT, REGISTER_WINDOW_MS)) {
      return jsonError("Too many sign-ups from here. Try again later.", 429);
    }
    if (findUserByName(username)) return jsonError("Username taken", 409);
    return signedIn(toUser(createUser(username, hashPassword(password))));
  }

  if (action === "login") {
    const perAccount = allowRequest(`login:${ip}:${username.toLowerCase()}`, LOGIN_LIMIT, LOGIN_WINDOW_MS);
    const perIp = allowRequest(`login-ip:${ip}`, LOGIN_IP_LIMIT, LOGIN_WINDOW_MS);
    if (!perAccount || !perIp) return jsonError("Too many attempts. Try again in a few minutes.", 429);
    const row = findUserByName(username);
    const ok = verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
    if (!row || !ok) return jsonError("Invalid username or password", 401);
    return signedIn(toUser(row));
  }

  return jsonError("Invalid action", 400);
}

export async function GET(req: NextRequest) {
  const user = getSessionUser(req);
  return NextResponse.json({ ok: !!user, user });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.headers.set("Set-Cookie", clearTokenCookie());
  return res;
}
