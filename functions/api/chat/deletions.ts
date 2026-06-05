/**
 * GET /api/chat/deletions – lightweight endpoint returning recently deleted
 * message IDs. Polled every 2 seconds by all clients so deletions propagate
 * in near-real-time without a full WebSocket upgrade.
 */

import { getRecentlyDeletedIds } from "../../lib/db";

interface Env { DB: D1Database }

function json(data: object, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const url = new URL(context.request.url);
  const roomId = url.searchParams.get("roomId") ?? "main";

  // `since` is an ISO timestamp; default to last 30 seconds
  const sinceParam = url.searchParams.get("since");
  const since = sinceParam ?? new Date(Date.now() - 30_000).toISOString();

  try {
    const deletedIds = await getRecentlyDeletedIds(context.env.DB, roomId, since);
    return json({ deletedIds });
  } catch (error) {
    console.error("deletions fetch error:", error);
    return json({ deletedIds: [] });
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
