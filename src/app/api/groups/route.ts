import { NextRequest, NextResponse } from "next/server";
import { jsonError, readJson, requireUser, asString } from "@/lib/api";
import { EVERYONE_POOL_ID } from "@/lib/db";
import {
  listPoolsForUser, getPoolByInvite, getPool, isMember, createPool, joinPool, leavePool, deletePool,
  countCreatedPools, MAX_POOL_NAME_LENGTH, MAX_POOLS_PER_USER,
} from "@/lib/pools";

export async function GET(req: NextRequest) {
  const auth = requireUser(req);
  if (auth.error) return auth.error;
  const code = req.nextUrl.searchParams.get("invite_code");
  if (code) {
    const pool = getPoolByInvite(code);
    if (!pool) return jsonError("Pool not found", 404);
    return NextResponse.json({ pool: { ...pool, is_member: isMember(pool.id, auth.user.id) } });
  }
  return NextResponse.json({ pools: listPoolsForUser(auth.user.id) });
}

export async function POST(req: NextRequest) {
  const auth = requireUser(req);
  if (auth.error) return auth.error;
  const body = await readJson(req);
  if (!body) return jsonError("Expected a JSON body", 400);
  const userId = auth.user.id;

  switch (asString(body.action)) {
    case "create": {
      const name = asString(body.name);
      if (!name || name.length > MAX_POOL_NAME_LENGTH) return jsonError(`Pool name: 1-${MAX_POOL_NAME_LENGTH} characters`, 400);
      if (countCreatedPools(userId) >= MAX_POOLS_PER_USER) return jsonError("You've created the maximum number of pools", 400);
      return NextResponse.json({ ok: true, pool: createPool(name, userId) });
    }
    case "join": {
      const pool = getPoolByInvite(asString(body.invite_code));
      if (!pool) return jsonError("Pool not found", 404);
      joinPool(pool.id, userId);
      return NextResponse.json({ ok: true, pool_id: pool.id });
    }
    case "leave": {
      const poolId = asString(body.pool_id);
      if (poolId === EVERYONE_POOL_ID) return jsonError("Everyone can't leave the Everyone pool", 400);
      leavePool(poolId, userId);
      return NextResponse.json({ ok: true });
    }
    case "delete": {
      const pool = getPool(asString(body.pool_id));
      if (!pool || pool.id === EVERYONE_POOL_ID) return jsonError("Pool not found", 404);
      if (pool.created_by !== userId && !auth.user.is_admin) return jsonError("Only the creator can delete a pool", 403);
      deletePool(pool.id);
      return NextResponse.json({ ok: true });
    }
    default:
      return jsonError("Invalid action", 400);
  }
}
