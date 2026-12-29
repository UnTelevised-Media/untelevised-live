/**
 * Runs before every /api route and enforces functions/lib/access-rules.ts.
 */

import { requirePermission } from "../lib/auth-middleware";
import { decideAccess } from "../lib/access-rules";

interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  JWT_SECRET: string;
}

export async function onRequest(context: {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
}): Promise<Response> {
  const { request, env, next } = context;
  const decision = decideAccess(request.method, new URL(request.url).pathname);

  if (decision.kind === "deny") {
    return new Response(JSON.stringify({ success: false, error: "Not allowed" }), {
      status: 403,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }

  if (decision.kind === "permission") {
    const auth = await requirePermission(decision.permission)(request, env);
    if (!auth.success) { return auth.response; }
  }

  return next();
}
