/**
 * Shared response helper functions for Cloudflare Pages Functions
 */

export function createSuccessResponse(data: unknown, message?: string) {
  return new Response(
    JSON.stringify({
      success: true,
      data,
      message,
      timestamp: new Date().toISOString(),
    }),
    {
      headers: { "Content-Type": "application/json" },
    }
  );
}

export function createErrorResponse(
  message: string,
  details?: unknown,
  status = 500
) {
  return new Response(
    JSON.stringify({
      success: false,
      error: message,
      details,
      timestamp: new Date().toISOString(),
    }),
    {
      status,
      headers: { "Content-Type": "application/json" },
    }
  );
}
