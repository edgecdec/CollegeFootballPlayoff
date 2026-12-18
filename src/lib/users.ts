import { v4 as uuid } from "uuid";
import { getDb, EVERYONE_POOL_ID } from "@/lib/db";
import { getTokenUser, getTokenUserFromValue } from "@/lib/auth";
import type { User } from "@/types";

interface UserRow {
  id: string;
  username: string;
  password_hash: string;
  is_admin: number;
  is_hidden: number;
}

/** ADMIN_USERNAMES (comma-separated) wins when set; otherwise the first registered user is admin. */
function configuredAdmins(): string[] | null {
  const raw = process.env.ADMIN_USERNAMES?.trim();
  if (!raw) return null;
  return raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}

function isAdminRow(row: UserRow): boolean {
  const admins = configuredAdmins();
  return admins ? admins.includes(row.username.toLowerCase()) : !!row.is_admin;
}

export function toUser(row: UserRow): User {
  return { id: row.id, username: row.username, is_admin: isAdminRow(row) };
}

export function findUserByName(username: string): UserRow | undefined {
  return getDb().prepare("SELECT * FROM users WHERE username = ?").get(username) as UserRow | undefined;
}

export function findUserById(id: string): UserRow | undefined {
  return getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
}

export function createUser(username: string, passwordHash: string): UserRow {
  const db = getDb();
  const id = uuid();
  const create = db.transaction(() => {
    const { count } = db.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number };
    const firstUserIsAdmin = !configuredAdmins() && count === 0;
    db.prepare("INSERT INTO users (id, username, password_hash, is_admin) VALUES (?, ?, ?, ?)")
      .run(id, username, passwordHash, firstUserIsAdmin ? 1 : 0);
    db.prepare("INSERT OR IGNORE INTO predictions (user_id) VALUES (?)").run(id);
    db.prepare("INSERT OR IGNORE INTO pool_members (pool_id, user_id) VALUES (?, ?)").run(EVERYONE_POOL_ID, id);
  });
  create();
  return findUserById(id)!;
}

/** Resolves the signed-in user from the cookie and re-reads them, so deleted users lose access. */
export function getSessionUser(request: Request): User | null {
  return userFromToken(getTokenUser(request));
}

/** Same as getSessionUser, for server components that read the cookie via next/headers. */
export function getSessionUserFromCookie(tokenValue: string | undefined): User | null {
  return userFromToken(tokenValue ? getTokenUserFromValue(tokenValue) : null);
}

function userFromToken(token: { userId: string } | null): User | null {
  if (!token) return null;
  const row = findUserById(token.userId);
  return row ? toUser(row) : null;
}
