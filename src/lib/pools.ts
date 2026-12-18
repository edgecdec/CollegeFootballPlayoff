import crypto from "crypto";
import { v4 as uuid } from "uuid";
import { getDb, EVERYONE_POOL_ID } from "@/lib/db";
import type { Pool } from "@/types";

const INVITE_CODE_BYTES = 5;
export const MAX_POOL_NAME_LENGTH = 50;
export const MAX_POOLS_PER_USER = 20;

const POOL_SELECT = `
  SELECT p.id, p.name, p.invite_code, p.created_by,
    COALESCE(u.username, 'System') AS creator_name,
    (SELECT COUNT(*) FROM pool_members m2 JOIN users u2 ON u2.id = m2.user_id AND u2.is_hidden = 0
      WHERE m2.pool_id = p.id) AS member_count
  FROM pools p LEFT JOIN users u ON u.id = p.created_by`;

export function listPoolsForUser(userId: string): Pool[] {
  return getDb().prepare(
    `${POOL_SELECT} JOIN pool_members m ON m.pool_id = p.id AND m.user_id = ?
     ORDER BY p.id = '${EVERYONE_POOL_ID}' DESC, p.created_at`,
  ).all(userId) as Pool[];
}

export function getPoolByInvite(code: string): Pool | undefined {
  return getDb().prepare(`${POOL_SELECT} WHERE p.invite_code = ?`).get(code) as Pool | undefined;
}

export function getPool(id: string): Pool | undefined {
  return getDb().prepare(`${POOL_SELECT} WHERE p.id = ?`).get(id) as Pool | undefined;
}

export function isMember(poolId: string, userId: string): boolean {
  return !!getDb().prepare("SELECT 1 FROM pool_members WHERE pool_id = ? AND user_id = ?").get(poolId, userId);
}

export function countCreatedPools(userId: string): number {
  const row = getDb().prepare("SELECT COUNT(*) AS c FROM pools WHERE created_by = ?").get(userId) as { c: number };
  return row.c;
}

export function createPool(name: string, userId: string): Pool {
  const db = getDb();
  const id = uuid();
  const code = crypto.randomBytes(INVITE_CODE_BYTES).toString("hex");
  db.transaction(() => {
    db.prepare("INSERT INTO pools (id, name, invite_code, created_by) VALUES (?, ?, ?, ?)").run(id, name, code, userId);
    db.prepare("INSERT INTO pool_members (pool_id, user_id) VALUES (?, ?)").run(id, userId);
  })();
  return getPool(id)!;
}

export function joinPool(poolId: string, userId: string): void {
  getDb().prepare("INSERT OR IGNORE INTO pool_members (pool_id, user_id) VALUES (?, ?)").run(poolId, userId);
}

export function leavePool(poolId: string, userId: string): void {
  getDb().prepare("DELETE FROM pool_members WHERE pool_id = ? AND user_id = ?").run(poolId, userId);
}

export function deletePool(poolId: string): void {
  getDb().prepare("DELETE FROM pools WHERE id = ?").run(poolId);
}
