/**
 * Access rules for every /api route. Used by functions/api/_middleware.ts.
 *
 * Writes are denied unless a rule below allows them, so a new endpoint that
 * forgets its own login check fails closed instead of being open to everyone.
 */

export type AccessDecision =
  | { kind: "public" }
  | { kind: "permission"; permission: string }
  | { kind: "deny" };

const READ_METHODS = new Set(["GET", "HEAD"]);

// Routes under /api/admin that need something other than admin.access.
const ADMIN_PERMISSIONS: Record<string, string> = {
  "/api/admin/streams": "stream.manage",
  "/api/admin/users": "user.role.assign",
  "/api/admin/roles": "user.role.assign",
};

// Writes that need a permission although they live outside /api/admin.
const PROTECTED_WRITES: Record<string, string> = {
  "/api/video-mode": "video.mode.switch",
  "/api/chat/settings": "chat.slowmode",
  "/api/layouts": "layout.create",
  "/api/streams": "stream.create",
};

// Writes visitors may make, or whose handler does its own login check.
const OPEN_WRITES = new Set([
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/guest",
  "/api/auth/upgrade",
  "/api/auth/logout",
  "/api/auth/avatar",
  "/api/auth/password",
  "/api/auth/profile",
  "/api/auth/username",
  "/api/chat/messages",
  "/api/chat/report",
  "/api/chat/stats",
  "/api/chat/moderation",
  "/api/chat/filters",
  "/api/moderation/appeals",
  "/api/moderation/reports",
  "/api/rmtv/state",
  "/api/analytics",
  "/api/health",
]);

function within(path: string, base: string): boolean {
  return path === base || path.startsWith(`${base}/`);
}

/** Collapse case, encoding, repeated and trailing slashes so rules can't be sidestepped. */
export function normalizePath(pathname: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  path = path.toLowerCase().replace(/\\/g, "/").replace(/\/{2,}/g, "/");
  if (path.split("/").some((part) => part === "." || part === "..")) { return null; }
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

export function decideAccess(method: string, pathname: string): AccessDecision {
  const verb = method.toUpperCase();
  if (verb === "OPTIONS") { return { kind: "public" }; }

  const path = normalizePath(pathname);
  if (path === null) { return { kind: "deny" }; }
  const isRead = READ_METHODS.has(verb);

  if (within(path, "/api/admin")) {
    // Viewers' players read the schedule from this address. It is public data.
    if (isRead && path === "/api/admin/schedule") { return { kind: "public" }; }
    const match = Object.keys(ADMIN_PERMISSIONS).find((base) => within(path, base));
    return { kind: "permission", permission: match ? ADMIN_PERMISSIONS[match]! : "admin.access" };
  }

  if (within(path, "/api/storage")) {
    return { kind: "permission", permission: "admin.access" };
  }

  if (isRead) { return { kind: "public" }; }

  const protectedBase = Object.keys(PROTECTED_WRITES).find((base) => within(path, base));
  if (protectedBase) {
    return { kind: "permission", permission: PROTECTED_WRITES[protectedBase]! };
  }

  for (const base of OPEN_WRITES) {
    if (within(path, base)) { return { kind: "public" }; }
  }
  return { kind: "deny" };
}
