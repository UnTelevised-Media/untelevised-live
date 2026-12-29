/**
 * GET /api/auth/init – system status check
 *
 * This route used to create admin accounts with a password written in this
 * public repo. That is gone on purpose. Give someone the admin role from the
 * admin area, or with a D1 query, instead.
 */

import { createSuccessResponse, createErrorResponse } from "../../lib/response-helpers";
import { getUserCount } from "../../lib/db";

interface Env {
  DB: D1Database;
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    const initialized = (await getUserCount(context.env.DB)) > 0;
    return createSuccessResponse({ initialized, dbAvailable: true });
  } catch (err) {
    console.error("Error checking system status:", err);
    return createErrorResponse("Failed to check system status", null, 500);
  }
}
