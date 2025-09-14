var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// .wrangler/tmp/bundle-TpLcwX/checked-fetch.js
var urls = /* @__PURE__ */ new Set();
function checkURL(request, init) {
  const url = request instanceof URL ? request : new URL(
    (typeof request === "string" ? new Request(request, init) : request).url
  );
  if (url.port && url.port !== "443" && url.protocol === "https:") {
    if (!urls.has(url.toString())) {
      urls.add(url.toString());
      console.warn(
        `WARNING: known issue with \`fetch()\` requests to custom HTTPS ports in published Workers:
 - ${url.toString()} - the custom port will be ignored when the Worker is published using the \`wrangler deploy\` command.
`
      );
    }
  }
}
__name(checkURL, "checkURL");
globalThis.fetch = new Proxy(globalThis.fetch, {
  apply(target, thisArg, argArray) {
    const [request, init] = argArray;
    checkURL(request, init);
    return Reflect.apply(target, thisArg, argArray);
  }
});

// .wrangler/tmp/pages-O6hYEI/functionsWorker-0.00039503359791126513.mjs
var __defProp2 = Object.defineProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
var urls2 = /* @__PURE__ */ new Set();
function checkURL2(request, init) {
  const url = request instanceof URL ? request : new URL(
    (typeof request === "string" ? new Request(request, init) : request).url
  );
  if (url.port && url.port !== "443" && url.protocol === "https:") {
    if (!urls2.has(url.toString())) {
      urls2.add(url.toString());
      console.warn(
        `WARNING: known issue with \`fetch()\` requests to custom HTTPS ports in published Workers:
 - ${url.toString()} - the custom port will be ignored when the Worker is published using the \`wrangler deploy\` command.
`
      );
    }
  }
}
__name(checkURL2, "checkURL");
__name2(checkURL2, "checkURL");
globalThis.fetch = new Proxy(globalThis.fetch, {
  apply(target, thisArg, argArray) {
    const [request, init] = argArray;
    checkURL2(request, init);
    return Reflect.apply(target, thisArg, argArray);
  }
});
function createSuccessResponse(data, message) {
  return new Response(JSON.stringify({
    success: true,
    data,
    message,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  }), {
    headers: { "Content-Type": "application/json" }
  });
}
__name(createSuccessResponse, "createSuccessResponse");
__name2(createSuccessResponse, "createSuccessResponse");
function createErrorResponse(message, details, status = 500) {
  return new Response(JSON.stringify({
    success: false,
    error: message,
    details,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  }), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
__name(createErrorResponse, "createErrorResponse");
__name2(createErrorResponse, "createErrorResponse");
async function getCompositionStatus(cache) {
  const statusData = await cache.get("composition:status");
  if (!statusData) {
    return { status: "stopped" };
  }
  return JSON.parse(statusData);
}
__name(getCompositionStatus, "getCompositionStatus");
__name2(getCompositionStatus, "getCompositionStatus");
async function saveCompositionStatus(cache, status) {
  await cache.put("composition:status", JSON.stringify(status));
}
__name(saveCompositionStatus, "saveCompositionStatus");
__name2(saveCompositionStatus, "saveCompositionStatus");
async function getCompositionConfig(cache) {
  const configData = await cache.get("composition:config");
  if (!configData) {
    return null;
  }
  return JSON.parse(configData);
}
__name(getCompositionConfig, "getCompositionConfig");
__name2(getCompositionConfig, "getCompositionConfig");
async function saveCompositionConfig(cache, config) {
  await cache.put("composition:config", JSON.stringify(config));
}
__name(saveCompositionConfig, "saveCompositionConfig");
__name2(saveCompositionConfig, "saveCompositionConfig");
async function onRequestGet(context) {
  try {
    const status = await getCompositionStatus(context.env.CACHE);
    const config = await getCompositionConfig(context.env.CACHE);
    return createSuccessResponse({
      status: status.status,
      outputUrl: status.outputUrl,
      startedAt: status.startedAt,
      error: status.error,
      config
    });
  } catch (error) {
    console.error("Error getting composition engine status:", error);
    return createErrorResponse(
      "Failed to get composition engine status",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestGet, "onRequestGet");
__name2(onRequestGet, "onRequestGet");
async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    if (!body.layout || !body.streams || body.streams.length === 0) {
      return createErrorResponse(
        "Missing required fields: layout and streams are required",
        null,
        400
      );
    }
    await saveCompositionConfig(context.env.CACHE, body);
    const status = {
      status: "starting",
      startedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await saveCompositionStatus(context.env.CACHE, status);
    setTimeout(async () => {
      const runningStatus = {
        status: "running",
        outputUrl: "https://stream.untelevised.live/composite.m3u8",
        startedAt: status.startedAt
      };
      await saveCompositionStatus(context.env.CACHE, runningStatus);
    }, 2e3);
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["composition_started", body.layout.id],
        doubles: [Date.now()],
        indexes: ["admin", "composition"]
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse(
      {
        status: status.status,
        startedAt: status.startedAt,
        config: body
      },
      "Composition engine starting"
    );
  } catch (error) {
    console.error("Error starting composition engine:", error);
    return createErrorResponse(
      "Failed to start composition engine",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestPost, "onRequestPost");
__name2(onRequestPost, "onRequestPost");
async function onRequestDelete(context) {
  try {
    const stoppingStatus = {
      status: "stopping"
    };
    await saveCompositionStatus(context.env.CACHE, stoppingStatus);
    setTimeout(async () => {
      const stoppedStatus = {
        status: "stopped"
      };
      await saveCompositionStatus(context.env.CACHE, stoppedStatus);
    }, 1e3);
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["composition_stopped"],
        doubles: [Date.now()],
        indexes: ["admin", "composition"]
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse(
      { status: "stopping" },
      "Composition engine stopping"
    );
  } catch (error) {
    console.error("Error stopping composition engine:", error);
    return createErrorResponse(
      "Failed to stop composition engine",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestDelete, "onRequestDelete");
__name2(onRequestDelete, "onRequestDelete");
function createErrorResponse2(error, status = 401) {
  return new Response(
    JSON.stringify({
      success: false,
      error,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createErrorResponse2, "createErrorResponse2");
__name2(createErrorResponse2, "createErrorResponse");
function extractToken(request) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.substring(7);
}
__name(extractToken, "extractToken");
__name2(extractToken, "extractToken");
async function validateSessionToken(kv, token) {
  try {
    if (token.startsWith("gst_")) {
      return await validateGuestToken(kv, token);
    }
    const userId = await kv.get(`session:${token}`);
    if (!userId) {
      return null;
    }
    const userData = await kv.get(`user:${userId}`);
    if (!userData) {
      return null;
    }
    const user = JSON.parse(userData);
    user.lastActiveAt = (/* @__PURE__ */ new Date()).toISOString();
    await kv.put(`user:${userId}`, JSON.stringify(user));
    return user;
  } catch (error) {
    console.error("Token validation error:", error);
    return null;
  }
}
__name(validateSessionToken, "validateSessionToken");
__name2(validateSessionToken, "validateSessionToken");
async function validateGuestToken(kv, token) {
  try {
    const guestId = await kv.get(`session:${token}`);
    if (!guestId) {
      return null;
    }
    const guestData = await kv.get(`guest:${guestId}`);
    if (!guestData) {
      return null;
    }
    const guest = JSON.parse(guestData);
    return {
      id: guest.id,
      username: `guest_${guest.id.split("_")[1]}`,
      displayName: guest.displayName,
      role: "viewer",
      permissions: ["chat.send"],
      isGuest: true,
      createdAt: guest.createdAt,
      lastActiveAt: (/* @__PURE__ */ new Date()).toISOString()
    };
  } catch (error) {
    console.error("Guest token validation error:", error);
    return null;
  }
}
__name(validateGuestToken, "validateGuestToken");
__name2(validateGuestToken, "validateGuestToken");
function getUserPermissions(role) {
  const rolePermissions = {
    viewer: ["chat.send"],
    moderator: ["chat.send", "chat.moderate", "user.kick", "user.timeout"],
    admin: [
      "chat.send",
      "chat.moderate",
      "user.kick",
      "user.timeout",
      "user.ban",
      "user.role.assign",
      "admin.access",
      "video.mode.switch",
      "video.layout.manage",
      "video.streams.assign",
      "stream.manage",
      "stream.create",
      "announcement.manage",
      "settings.manage"
    ]
  };
  return rolePermissions[role] ?? rolePermissions.viewer ?? [];
}
__name(getUserPermissions, "getUserPermissions");
__name2(getUserPermissions, "getUserPermissions");
function createAuthContext(user) {
  return {
    user,
    hasPermission: /* @__PURE__ */ __name2((permission) => user.permissions.includes(permission), "hasPermission"),
    isAdmin: /* @__PURE__ */ __name2(() => user.role === "admin", "isAdmin"),
    isModerator: /* @__PURE__ */ __name2(() => user.role === "moderator" || user.role === "admin", "isModerator")
  };
}
__name(createAuthContext, "createAuthContext");
__name2(createAuthContext, "createAuthContext");
async function authenticate(request, env) {
  const token = extractToken(request);
  if (!token) {
    return {
      success: false,
      response: createErrorResponse2("Authentication required")
    };
  }
  const user = await validateSessionToken(env.CACHE, token);
  if (!user) {
    return {
      success: false,
      response: createErrorResponse2("Invalid or expired token")
    };
  }
  user.permissions = getUserPermissions(user.role);
  return {
    success: true,
    auth: createAuthContext(user)
  };
}
__name(authenticate, "authenticate");
__name2(authenticate, "authenticate");
function requirePermission(permission) {
  return async function(request, env) {
    const authResult = await authenticate(request, env);
    if (!authResult.success) {
      return authResult;
    }
    if (!authResult.auth.hasPermission(permission)) {
      return {
        success: false,
        response: createErrorResponse2(
          `Insufficient permissions. Required: ${permission}`,
          403
        )
      };
    }
    return authResult;
  };
}
__name(requirePermission, "requirePermission");
__name2(requirePermission, "requirePermission");
function requireAdmin() {
  return requirePermission("admin.access");
}
__name(requireAdmin, "requireAdmin");
__name2(requireAdmin, "requireAdmin");
function createSuccessResponse2(data) {
  return new Response(
    JSON.stringify({
      success: true,
      ...data,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, PATCH, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createSuccessResponse2, "createSuccessResponse2");
__name2(createSuccessResponse2, "createSuccessResponse");
function createErrorResponse3(error, details, status = 400) {
  return new Response(
    JSON.stringify({
      success: false,
      error,
      details,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, PATCH, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createErrorResponse3, "createErrorResponse3");
__name2(createErrorResponse3, "createErrorResponse");
async function getCurrentVideoMode(kv) {
  try {
    const storedMode = await kv.get("video-mode:current");
    if (storedMode) {
      return JSON.parse(storedMode);
    }
    return null;
  } catch (error) {
    console.error("Error fetching video mode from KV:", error);
    return null;
  }
}
__name(getCurrentVideoMode, "getCurrentVideoMode");
__name2(getCurrentVideoMode, "getCurrentVideoMode");
async function saveVideoMode(kv, mode) {
  await kv.put("video-mode:current", JSON.stringify(mode));
}
__name(saveVideoMode, "saveVideoMode");
__name2(saveVideoMode, "saveVideoMode");
function validatePrimaryVideoRequest(body) {
  if (!body || typeof body !== "object") {
    return false;
  }
  if (body.streamUrl !== void 0 && typeof body.streamUrl !== "string") {
    return false;
  }
  if (body.title !== void 0 && typeof body.title !== "string") {
    return false;
  }
  if (body.autoplay !== void 0 && typeof body.autoplay !== "boolean") {
    return false;
  }
  if (body.controls !== void 0 && typeof body.controls !== "boolean") {
    return false;
  }
  if (body.muted !== void 0 && typeof body.muted !== "boolean") {
    return false;
  }
  return true;
}
__name(validatePrimaryVideoRequest, "validatePrimaryVideoRequest");
__name2(validatePrimaryVideoRequest, "validatePrimaryVideoRequest");
async function onRequestGet2(context) {
  const { request, env } = context;
  const authResult = await requirePermission("video.mode.switch")(request, env);
  if (!authResult.success) {
    return authResult.response;
  }
  try {
    const currentMode = await getCurrentVideoMode(env.CACHE);
    if (!currentMode) {
      return createErrorResponse3("No video mode is currently configured", null, 404);
    }
    if (currentMode.mode !== "primary") {
      return createErrorResponse3(
        `Current mode is ${currentMode.mode}, not primary`,
        null,
        400
      );
    }
    if (!currentMode.primaryVideo) {
      return createErrorResponse3("Primary video configuration not found", null, 404);
    }
    return createSuccessResponse2({
      config: currentMode.primaryVideo,
      lastUpdated: new Date(currentMode.lastUpdated),
      updatedBy: currentMode.updatedBy
    });
  } catch (error) {
    console.error("Error getting primary video config:", error);
    return createErrorResponse3(
      "Failed to get primary video configuration",
      error instanceof Error ? error.message : "Unknown error",
      500
    );
  }
}
__name(onRequestGet2, "onRequestGet2");
__name2(onRequestGet2, "onRequestGet");
async function onRequestPatch(context) {
  const { request, env } = context;
  const authResult = await requirePermission("video.mode.switch")(request, env);
  if (!authResult.success) {
    return authResult.response;
  }
  try {
    const body = await request.json();
    if (!validatePrimaryVideoRequest(body)) {
      return createErrorResponse3(
        "Invalid primary video configuration",
        null,
        400
      );
    }
    const currentMode = await getCurrentVideoMode(env.CACHE);
    if (!currentMode) {
      return createErrorResponse3("No video mode is currently configured", null, 404);
    }
    if (currentMode.mode !== "primary") {
      return createErrorResponse3(
        `Current mode is ${currentMode.mode}, not primary`,
        null,
        400
      );
    }
    if (!currentMode.primaryVideo) {
      return createErrorResponse3("Primary video configuration not found", null, 404);
    }
    const updatedPrimaryVideo = {
      ...currentMode.primaryVideo,
      ...body
    };
    const updatedMode = {
      ...currentMode,
      primaryVideo: updatedPrimaryVideo,
      lastUpdated: (/* @__PURE__ */ new Date()).toISOString(),
      updatedBy: authResult.auth.user.username
    };
    await saveVideoMode(env.CACHE, updatedMode);
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["primary_video_updated", authResult.auth.user.id],
        doubles: [Date.now()],
        indexes: ["admin", "video-mode"]
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse2({
      config: updatedPrimaryVideo,
      lastUpdated: new Date(updatedMode.lastUpdated),
      updatedBy: updatedMode.updatedBy,
      message: "Primary video configuration updated successfully"
    });
  } catch (error) {
    console.error("Error updating primary video config:", error);
    if (error instanceof SyntaxError) {
      return createErrorResponse3("Invalid JSON in request body", null, 400);
    }
    return createErrorResponse3("Failed to update primary video configuration", null, 500);
  }
}
__name(onRequestPatch, "onRequestPatch");
__name2(onRequestPatch, "onRequestPatch");
async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, PATCH, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(onRequestOptions, "onRequestOptions");
__name2(onRequestOptions, "onRequestOptions");
function createSuccessResponse3(data, message) {
  return new Response(
    JSON.stringify({
      success: true,
      data,
      message,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      headers: { "Content-Type": "application/json" }
    }
  );
}
__name(createSuccessResponse3, "createSuccessResponse3");
__name2(createSuccessResponse3, "createSuccessResponse");
function createErrorResponse4(message, details, status = 500) {
  return new Response(
    JSON.stringify({
      success: false,
      error: message,
      details,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status,
      headers: { "Content-Type": "application/json" }
    }
  );
}
__name(createErrorResponse4, "createErrorResponse4");
__name2(createErrorResponse4, "createErrorResponse");
async function getPendingSubmissions(cache) {
  const submissionsData = await cache.get("admin:submissions:pending");
  return submissionsData ? JSON.parse(submissionsData) : [];
}
__name(getPendingSubmissions, "getPendingSubmissions");
__name2(getPendingSubmissions, "getPendingSubmissions");
async function getApprovedStreams(cache) {
  const streamsData = await cache.get("admin:streams:approved");
  return streamsData ? JSON.parse(streamsData) : [];
}
__name(getApprovedStreams, "getApprovedStreams");
__name2(getApprovedStreams, "getApprovedStreams");
async function getStreamWallStreams(cache) {
  const streams = await getApprovedStreams(cache);
  return streams.filter((stream) => stream.isOnStreamWall).sort((a, b) => (a.streamWallPosition ?? 0) - (b.streamWallPosition ?? 0));
}
__name(getStreamWallStreams, "getStreamWallStreams");
__name2(getStreamWallStreams, "getStreamWallStreams");
async function savePendingSubmissions(cache, submissions) {
  await cache.put("admin:submissions:pending", JSON.stringify(submissions));
}
__name(savePendingSubmissions, "savePendingSubmissions");
__name2(savePendingSubmissions, "savePendingSubmissions");
async function saveApprovedStreams(cache, streams) {
  await cache.put("admin:streams:approved", JSON.stringify(streams));
}
__name(saveApprovedStreams, "saveApprovedStreams");
__name2(saveApprovedStreams, "saveApprovedStreams");
async function approveSubmission(cache, submissionId) {
  const submissions = await getPendingSubmissions(cache);
  const submissionIndex = submissions.findIndex((s) => s.id === submissionId);
  if (submissionIndex === -1) {
    return null;
  }
  const submission = submissions[submissionIndex];
  if (!submission) {
    return null;
  }
  submissions.splice(submissionIndex, 1);
  await savePendingSubmissions(cache, submissions);
  const approvedStream = {
    id: submission.id,
    title: submission.title,
    url: submission.url,
    type: submission.type,
    status: "offline",
    approvedAt: (/* @__PURE__ */ new Date()).toISOString(),
    isOnStreamWall: false
  };
  const approvedStreams = await getApprovedStreams(cache);
  approvedStreams.push(approvedStream);
  await saveApprovedStreams(cache, approvedStreams);
  return approvedStream;
}
__name(approveSubmission, "approveSubmission");
__name2(approveSubmission, "approveSubmission");
async function rejectSubmission(cache, submissionId, reason) {
  const submissions = await getPendingSubmissions(cache);
  const submissionIndex = submissions.findIndex((s) => s.id === submissionId);
  if (submissionIndex === -1) {
    return false;
  }
  const submission = submissions[submissionIndex];
  if (!submission) {
    return false;
  }
  submission.status = "rejected";
  submission.rejectionReason = reason;
  submission.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
  await savePendingSubmissions(cache, submissions);
  return true;
}
__name(rejectSubmission, "rejectSubmission");
__name2(rejectSubmission, "rejectSubmission");
async function addToStreamWall(cache, streamId) {
  const streams = await getApprovedStreams(cache);
  const streamIndex = streams.findIndex((s) => s.id === streamId);
  if (streamIndex === -1) {
    return null;
  }
  const stream = streams[streamIndex];
  if (!stream) {
    return null;
  }
  const wallStreams = streams.filter((s) => s.isOnStreamWall);
  const nextPosition = wallStreams.length > 0 ? Math.max(...wallStreams.map((s) => s.streamWallPosition ?? 0)) + 1 : 1;
  stream.isOnStreamWall = true;
  stream.streamWallPosition = nextPosition;
  await saveApprovedStreams(cache, streams);
  return stream;
}
__name(addToStreamWall, "addToStreamWall");
__name2(addToStreamWall, "addToStreamWall");
async function removeFromStreamWall(cache, streamId) {
  const streams = await getApprovedStreams(cache);
  const streamIndex = streams.findIndex((s) => s.id === streamId);
  if (streamIndex === -1) {
    return null;
  }
  const stream = streams[streamIndex];
  if (!stream) {
    return null;
  }
  stream.isOnStreamWall = false;
  stream.streamWallPosition = void 0;
  await saveApprovedStreams(cache, streams);
  return stream;
}
__name(removeFromStreamWall, "removeFromStreamWall");
__name2(removeFromStreamWall, "removeFromStreamWall");
async function onRequestGet3(context) {
  try {
    const url = new URL(context.request.url);
    const type = url.searchParams.get("type");
    switch (type) {
      case "pending":
        const pendingSubmissions = await getPendingSubmissions(
          context.env.CACHE
        );
        return createSuccessResponse3({ submissions: pendingSubmissions });
      case "approved":
        const approvedStreams = await getApprovedStreams(context.env.CACHE);
        return createSuccessResponse3({ streams: approvedStreams });
      case "stream-wall":
        const streamWallStreams = await getStreamWallStreams(context.env.CACHE);
        return createSuccessResponse3({ streams: streamWallStreams });
      default:
        return createErrorResponse4("Invalid type parameter", null, 400);
    }
  } catch (error) {
    console.error("Error getting admin streams:", error);
    return createErrorResponse4(
      "Failed to get streams",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestGet3, "onRequestGet3");
__name2(onRequestGet3, "onRequestGet");
async function onRequestPost2(context) {
  try {
    const body = await context.request.json();
    const url = new URL(context.request.url);
    const action = url.searchParams.get("action");
    switch (action) {
      case "review":
        const reviewData = body;
        if (!reviewData.submissionId || !reviewData.action) {
          return createErrorResponse4(
            "Submission ID and action are required",
            null,
            400
          );
        }
        if (reviewData.action === "approve") {
          const stream = await approveSubmission(
            context.env.CACHE,
            reviewData.submissionId
          );
          if (!stream) {
            return createErrorResponse4("Submission not found", null, 404);
          }
          try {
            await context.env["UNTELEVISED-LIVE"].writeDataPoint({
              blobs: ["stream_approved", reviewData.submissionId],
              doubles: [Date.now()],
              indexes: ["admin", "streams"]
            });
          } catch (analyticsError) {
            console.warn("Failed to log analytics:", analyticsError);
          }
          return createSuccessResponse3(
            { stream },
            "Stream approved successfully"
          );
        } else {
          if (!reviewData.rejectionReason) {
            return createErrorResponse4(
              "Rejection reason is required",
              null,
              400
            );
          }
          const success = await rejectSubmission(
            context.env.CACHE,
            reviewData.submissionId,
            reviewData.rejectionReason
          );
          if (!success) {
            return createErrorResponse4("Submission not found", null, 404);
          }
          try {
            await context.env["UNTELEVISED-LIVE"].writeDataPoint({
              blobs: ["stream_rejected", reviewData.submissionId],
              doubles: [Date.now()],
              indexes: ["admin", "streams"]
            });
          } catch (analyticsError) {
            console.warn("Failed to log analytics:", analyticsError);
          }
          return createSuccessResponse3({}, "Stream rejected successfully");
        }
      case "stream-wall":
        const wallData = body;
        if (!wallData.streamId || !wallData.action) {
          return createErrorResponse4(
            "Stream ID and action are required",
            null,
            400
          );
        }
        if (wallData.action === "add") {
          const stream = await addToStreamWall(
            context.env.CACHE,
            wallData.streamId
          );
          if (!stream) {
            return createErrorResponse4("Stream not found", null, 404);
          }
          return createSuccessResponse3(
            { stream },
            "Stream added to wall successfully"
          );
        } else {
          const stream = await removeFromStreamWall(
            context.env.CACHE,
            wallData.streamId
          );
          if (!stream) {
            return createErrorResponse4("Stream not found", null, 404);
          }
          return createSuccessResponse3(
            { stream },
            "Stream removed from wall successfully"
          );
        }
      default:
        return createErrorResponse4("Invalid action parameter", null, 400);
    }
  } catch (error) {
    console.error("Error processing admin stream action:", error);
    return createErrorResponse4(
      "Failed to process action",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestPost2, "onRequestPost2");
__name2(onRequestPost2, "onRequestPost");
function createSuccessResponse4(data) {
  return new Response(
    JSON.stringify({
      success: true,
      ...data,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createSuccessResponse4, "createSuccessResponse4");
__name2(createSuccessResponse4, "createSuccessResponse");
function createErrorResponse5(error, details, status = 400) {
  return new Response(
    JSON.stringify({
      success: false,
      error,
      details,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createErrorResponse5, "createErrorResponse5");
__name2(createErrorResponse5, "createErrorResponse");
async function getAllUsers(kv) {
  try {
    const users = [];
    const userKeys = await kv.list({ prefix: "user:" });
    for (const key of userKeys.keys) {
      if (key.name.includes(":username:") || key.name.includes(":email:")) {
        continue;
      }
      try {
        const userData = await kv.get(key.name);
        if (userData) {
          const user = JSON.parse(userData);
          const userListItem = {
            id: user.id,
            username: user.username,
            email: user.email,
            displayName: user.displayName,
            role: user.role,
            isGuest: user.isGuest,
            createdAt: user.createdAt,
            lastActiveAt: user.lastActiveAt
          };
          users.push(userListItem);
        }
      } catch (error) {
        console.error(`Error parsing user data for key ${key.name}:`, error);
      }
    }
    const guestKeys = await kv.list({ prefix: "guest:" });
    for (const key of guestKeys.keys) {
      if (key.name.includes(":token:")) {
        continue;
      }
      try {
        const guestData = await kv.get(key.name);
        if (guestData) {
          const guest = JSON.parse(guestData);
          const guestUser = {
            id: guest.id,
            username: `guest_${guest.id.split("_")[1]}`,
            displayName: guest.displayName,
            role: "viewer",
            isGuest: true,
            createdAt: guest.createdAt,
            lastActiveAt: guest.lastActive || guest.createdAt
          };
          users.push(guestUser);
        }
      } catch (error) {
        console.error(`Error parsing guest data for key ${key.name}:`, error);
      }
    }
    users.sort((a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime());
    return users;
  } catch (error) {
    console.error("Error getting all users:", error);
    return [];
  }
}
__name(getAllUsers, "getAllUsers");
__name2(getAllUsers, "getAllUsers");
async function onRequestGet4(context) {
  const { request, env } = context;
  const authResult = await requirePermission("user.role.assign")(request, env);
  if (!authResult.success) {
    return authResult.response;
  }
  try {
    const users = await getAllUsers(env.CACHE);
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["admin_users_viewed", authResult.auth.user.id],
        doubles: [Date.now()],
        indexes: ["admin"]
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse4({
      users,
      count: users.length,
      message: "Users retrieved successfully"
    });
  } catch (error) {
    console.error("Error getting users:", error);
    return createErrorResponse5(
      "Failed to retrieve users",
      error instanceof Error ? error.message : "Unknown error",
      500
    );
  }
}
__name(onRequestGet4, "onRequestGet4");
__name2(onRequestGet4, "onRequestGet");
async function onRequestOptions2() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(onRequestOptions2, "onRequestOptions2");
__name2(onRequestOptions2, "onRequestOptions");
function createSuccessResponse5(data) {
  return new Response(
    JSON.stringify({
      success: true,
      ...data,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createSuccessResponse5, "createSuccessResponse5");
__name2(createSuccessResponse5, "createSuccessResponse");
function createErrorResponse6(error, details, status = 400) {
  return new Response(
    JSON.stringify({
      success: false,
      error,
      details,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createErrorResponse6, "createErrorResponse6");
__name2(createErrorResponse6, "createErrorResponse");
async function getCurrentVideoMode2(kv) {
  try {
    const storedMode = await kv.get("video-mode:current");
    if (storedMode) {
      return JSON.parse(storedMode);
    }
  } catch (error) {
    console.error("Error fetching video mode from KV:", error);
  }
  return {
    mode: "primary",
    primaryVideo: {
      streamUrl: "",
      title: "UnTelevised Live",
      autoplay: true,
      controls: true,
      muted: false
    },
    lastUpdated: (/* @__PURE__ */ new Date()).toISOString()
  };
}
__name(getCurrentVideoMode2, "getCurrentVideoMode2");
__name2(getCurrentVideoMode2, "getCurrentVideoMode");
async function saveVideoMode2(kv, mode) {
  await kv.put("video-mode:current", JSON.stringify(mode));
}
__name(saveVideoMode2, "saveVideoMode2");
__name2(saveVideoMode2, "saveVideoMode");
function validateVideoModeRequest(body) {
  if (!body || typeof body !== "object") {
    return false;
  }
  if (!body.mode || !["primary", "stream-wall"].includes(body.mode)) {
    return false;
  }
  if (body.mode === "primary" && body.primaryVideo) {
    const pv = body.primaryVideo;
    if (typeof pv.streamUrl !== "string" || typeof pv.title !== "string" || typeof pv.autoplay !== "boolean" || typeof pv.controls !== "boolean" || typeof pv.muted !== "boolean") {
      return false;
    }
  }
  if (body.mode === "stream-wall" && body.streamWall) {
    const sw = body.streamWall;
    if (typeof sw.layout !== "string" || !Array.isArray(sw.streams) || !Array.isArray(sw.overlays)) {
      return false;
    }
  }
  return true;
}
__name(validateVideoModeRequest, "validateVideoModeRequest");
__name2(validateVideoModeRequest, "validateVideoModeRequest");
async function onRequestGet5(context) {
  const { request, env } = context;
  const authResult = await requirePermission("video.mode.switch")(request, env);
  if (!authResult.success) {
    return authResult.response;
  }
  try {
    const currentMode = await getCurrentVideoMode2(env.CACHE);
    const transformedMode = {
      ...currentMode,
      lastUpdated: new Date(currentMode.lastUpdated)
    };
    return createSuccessResponse5({
      mode: transformedMode
    });
  } catch (error) {
    console.error("Error getting video mode:", error);
    return createErrorResponse6(
      "Failed to get video mode configuration",
      error instanceof Error ? error.message : "Unknown error",
      500
    );
  }
}
__name(onRequestGet5, "onRequestGet5");
__name2(onRequestGet5, "onRequestGet");
async function onRequestPut(context) {
  const { request, env } = context;
  const authResult = await requirePermission("video.mode.switch")(request, env);
  if (!authResult.success) {
    return authResult.response;
  }
  try {
    const body = await request.json();
    if (!validateVideoModeRequest(body)) {
      return createErrorResponse6("Invalid video mode configuration", null, 400);
    }
    const currentMode = await getCurrentVideoMode2(env.CACHE);
    const updatedMode = {
      ...currentMode,
      mode: body.mode,
      lastUpdated: (/* @__PURE__ */ new Date()).toISOString(),
      updatedBy: authResult.auth.user.username
    };
    if (body.mode === "primary" && body.primaryVideo) {
      updatedMode.primaryVideo = {
        ...currentMode.primaryVideo,
        ...body.primaryVideo
      };
      delete updatedMode.streamWall;
    } else if (body.mode === "stream-wall" && body.streamWall) {
      updatedMode.streamWall = {
        ...currentMode.streamWall,
        ...body.streamWall
      };
      delete updatedMode.primaryVideo;
    }
    await saveVideoMode2(env.CACHE, updatedMode);
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["video_mode_changed", body.mode, authResult.auth.user.id],
        doubles: [Date.now()],
        indexes: ["admin", "video-mode"]
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
    }
    const transformedMode = {
      ...updatedMode,
      lastUpdated: new Date(updatedMode.lastUpdated)
    };
    return createSuccessResponse5({
      mode: transformedMode,
      message: "Video mode updated successfully"
    });
  } catch (error) {
    console.error("Error updating video mode:", error);
    if (error instanceof SyntaxError) {
      return createErrorResponse6("Invalid JSON in request body", null, 400);
    }
    return createErrorResponse6(
      "Failed to update video mode configuration",
      null,
      500
    );
  }
}
__name(onRequestPut, "onRequestPut");
__name2(onRequestPut, "onRequestPut");
async function onRequestOptions3() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(onRequestOptions3, "onRequestOptions3");
__name2(onRequestOptions3, "onRequestOptions");
function createResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(createResponse, "createResponse");
__name2(createResponse, "createResponse");
function createSuccessResponse6(data) {
  return createResponse({
    success: true,
    ...data,
    timestamp: /* @__PURE__ */ new Date()
  });
}
__name(createSuccessResponse6, "createSuccessResponse6");
__name2(createSuccessResponse6, "createSuccessResponse");
function createErrorResponse7(error, details, status = 500) {
  return createResponse(
    {
      success: false,
      error,
      details,
      timestamp: /* @__PURE__ */ new Date()
    },
    status
  );
}
__name(createErrorResponse7, "createErrorResponse7");
__name2(createErrorResponse7, "createErrorResponse");
function generateGuestId() {
  return `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
__name(generateGuestId, "generateGuestId");
__name2(generateGuestId, "generateGuestId");
function generateSessionToken() {
  return `gst_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
}
__name(generateSessionToken, "generateSessionToken");
__name2(generateSessionToken, "generateSessionToken");
function isValidDisplayName(name) {
  if (!name || name.length < 1 || name.length > 50) {
    return false;
  }
  const validPattern = /^[a-zA-Z0-9\s\-_]+$/;
  return validPattern.test(name);
}
__name(isValidDisplayName, "isValidDisplayName");
__name2(isValidDisplayName, "isValidDisplayName");
async function saveGuestUser(kv, user) {
  await Promise.all([
    kv.put(`guest:${user.id}`, JSON.stringify(user), { expirationTtl: 86400 }),
    // 24 hours
    kv.put(`session:${user.sessionToken}`, user.id, { expirationTtl: 86400 })
    // 24 hours
  ]);
}
__name(saveGuestUser, "saveGuestUser");
__name2(saveGuestUser, "saveGuestUser");
async function getGuestUser(kv, userId) {
  try {
    const userData = await kv.get(`guest:${userId}`);
    return userData ? JSON.parse(userData) : null;
  } catch {
    return null;
  }
}
__name(getGuestUser, "getGuestUser");
__name2(getGuestUser, "getGuestUser");
async function getGuestUserByToken(kv, token) {
  try {
    const userId = await kv.get(`session:${token}`);
    if (!userId) {
      return null;
    }
    return await getGuestUser(kv, userId);
  } catch {
    return null;
  }
}
__name(getGuestUserByToken, "getGuestUserByToken");
__name2(getGuestUserByToken, "getGuestUserByToken");
async function onRequestPost3(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    const { displayName } = body;
    if (!displayName || !isValidDisplayName(displayName)) {
      return createErrorResponse7(
        "Invalid display name. Must be 1-50 characters and contain only letters, numbers, spaces, hyphens, and underscores.",
        null,
        400
      );
    }
    const guestUser = {
      id: generateGuestId(),
      displayName: displayName.trim(),
      role: "viewer",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      lastActive: (/* @__PURE__ */ new Date()).toISOString(),
      sessionToken: generateSessionToken(),
      isGuest: true,
      permissions: ["chat.send"]
    };
    await saveGuestUser(env.CACHE, guestUser);
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["guest_created", guestUser.id],
        doubles: [Date.now()],
        indexes: ["auth"]
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse6({
      user: {
        id: guestUser.id,
        displayName: guestUser.displayName,
        role: guestUser.role,
        createdAt: guestUser.createdAt
      },
      sessionToken: guestUser.sessionToken,
      expiresAt: new Date(Date.now() + 864e5).toISOString(),
      // 24 hours
      message: "Guest session created successfully"
    });
  } catch (error) {
    console.error("Error creating guest session:", error);
    if (error instanceof SyntaxError) {
      return createErrorResponse7("Invalid JSON in request body", null, 400);
    }
    return createErrorResponse7("Failed to create guest session");
  }
}
__name(onRequestPost3, "onRequestPost3");
__name2(onRequestPost3, "onRequestPost");
async function onRequestGet6(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  if (!token) {
    return createErrorResponse7("Missing session token", null, 400);
  }
  try {
    const guestUser = await getGuestUserByToken(env.CACHE, token);
    if (!guestUser) {
      return createErrorResponse7("Invalid or expired session token", null, 401);
    }
    guestUser.lastActive = (/* @__PURE__ */ new Date()).toISOString();
    await saveGuestUser(env.CACHE, guestUser);
    return createSuccessResponse6({
      user: {
        id: guestUser.id,
        displayName: guestUser.displayName,
        role: guestUser.role,
        createdAt: guestUser.createdAt,
        lastActive: guestUser.lastActive
      },
      valid: true
    });
  } catch (error) {
    console.error("Error validating guest session:", error);
    return createErrorResponse7("Failed to validate guest session");
  }
}
__name(onRequestGet6, "onRequestGet6");
__name2(onRequestGet6, "onRequestGet");
async function onRequestOptions4() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(onRequestOptions4, "onRequestOptions4");
__name2(onRequestOptions4, "onRequestOptions");
function createSuccessResponse7(data) {
  return new Response(
    JSON.stringify({
      success: true,
      ...data,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createSuccessResponse7, "createSuccessResponse7");
__name2(createSuccessResponse7, "createSuccessResponse");
function createErrorResponse8(error, details, status = 400) {
  return new Response(
    JSON.stringify({
      success: false,
      error,
      details,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createErrorResponse8, "createErrorResponse8");
__name2(createErrorResponse8, "createErrorResponse");
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "untelevised_salt_2024");
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(hashPassword, "hashPassword");
__name2(hashPassword, "hashPassword");
async function verifyPassword(password, hash) {
  const passwordHash = await hashPassword(password);
  return passwordHash === hash;
}
__name(verifyPassword, "verifyPassword");
__name2(verifyPassword, "verifyPassword");
function generateSessionToken2() {
  return `usr_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
}
__name(generateSessionToken2, "generateSessionToken2");
__name2(generateSessionToken2, "generateSessionToken");
function getUserPermissions2(role) {
  const rolePermissions = {
    viewer: ["chat.send"],
    moderator: ["chat.send", "chat.moderate", "user.kick", "user.timeout"],
    admin: [
      "chat.send",
      "chat.moderate",
      "user.kick",
      "user.timeout",
      "user.ban",
      "user.role.assign",
      "admin.access",
      "video.mode.switch",
      "video.layout.manage",
      "video.streams.assign",
      "stream.manage",
      "stream.create",
      "announcement.manage",
      "settings.manage"
    ]
  };
  return rolePermissions[role] ?? rolePermissions.viewer ?? [];
}
__name(getUserPermissions2, "getUserPermissions2");
__name2(getUserPermissions2, "getUserPermissions");
async function getUserByUsername(kv, username) {
  try {
    const userData = await kv.get(`user:username:${username.toLowerCase()}`);
    if (!userData) {
      return null;
    }
    const userId = userData;
    const userRecord = await kv.get(`user:${userId}`);
    if (!userRecord) {
      return null;
    }
    return JSON.parse(userRecord);
  } catch (error) {
    console.error("Error getting user by username:", error);
    return null;
  }
}
__name(getUserByUsername, "getUserByUsername");
__name2(getUserByUsername, "getUserByUsername");
async function createSession(kv, user) {
  const sessionToken = generateSessionToken2();
  const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1e3;
  await kv.put(`session:${sessionToken}`, user.id, {
    expirationTtl: 30 * 24 * 60 * 60
    // 30 days in seconds
  });
  user.lastActiveAt = (/* @__PURE__ */ new Date()).toISOString();
  await kv.put(`user:${user.id}`, JSON.stringify(user));
  return sessionToken;
}
__name(createSession, "createSession");
__name2(createSession, "createSession");
function validateLoginRequest(body) {
  return body && typeof body.username === "string" && typeof body.password === "string" && body.username.length >= 3 && body.username.length <= 30 && body.password.length >= 6;
}
__name(validateLoginRequest, "validateLoginRequest");
__name2(validateLoginRequest, "validateLoginRequest");
async function onRequestPost4(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    if (!validateLoginRequest(body)) {
      return createErrorResponse8(
        "Invalid login request. Username must be 3-30 characters, password must be at least 6 characters.",
        null,
        400
      );
    }
    const { username, password } = body;
    const user = await getUserByUsername(env.CACHE, username);
    if (!user) {
      return createErrorResponse8("Invalid username or password", null, 401);
    }
    const isValidPassword = await verifyPassword(password, user.passwordHash);
    if (!isValidPassword) {
      return createErrorResponse8("Invalid username or password", null, 401);
    }
    const sessionToken = await createSession(env.CACHE, user);
    user.permissions = getUserPermissions2(user.role);
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["user_login", user.id, user.role],
        doubles: [Date.now()],
        indexes: ["auth"]
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
    }
    const { passwordHash, ...userWithoutPassword } = user;
    return createSuccessResponse7({
      user: userWithoutPassword,
      sessionToken,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1e3).toISOString(),
      message: "Login successful"
    });
  } catch (error) {
    console.error("Error during login:", error);
    if (error instanceof SyntaxError) {
      return createErrorResponse8("Invalid JSON in request body", null, 400);
    }
    return createErrorResponse8("Login failed", null, 500);
  }
}
__name(onRequestPost4, "onRequestPost4");
__name2(onRequestPost4, "onRequestPost");
async function onRequestOptions5() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(onRequestOptions5, "onRequestOptions5");
__name2(onRequestOptions5, "onRequestOptions");
function createSuccessResponse8(data) {
  return new Response(
    JSON.stringify({
      success: true,
      ...data,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createSuccessResponse8, "createSuccessResponse8");
__name2(createSuccessResponse8, "createSuccessResponse");
function extractToken2(request) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.substring(7);
}
__name(extractToken2, "extractToken2");
__name2(extractToken2, "extractToken");
async function invalidateSession(kv, token) {
  try {
    await kv.delete(`session:${token}`);
    if (token.startsWith("gst_")) {
      const guestId = await kv.get(`guest:token:${token}`);
      if (guestId) {
        await kv.delete(`guest:token:${token}`);
        await kv.delete(`guest:${guestId}`);
      }
    }
  } catch (error) {
    console.error("Error invalidating session:", error);
  }
}
__name(invalidateSession, "invalidateSession");
__name2(invalidateSession, "invalidateSession");
async function onRequestPost5(context) {
  const { request, env } = context;
  try {
    const token = extractToken2(request);
    if (!token) {
      return createSuccessResponse8({
        message: "Logged out successfully"
      });
    }
    const authResult = await authenticate(request, env);
    let userId = "unknown";
    if (authResult.success) {
      userId = authResult.auth.user.id;
    }
    await invalidateSession(env.CACHE, token);
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["user_logout", userId],
        doubles: [Date.now()],
        indexes: ["auth"]
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse8({
      message: "Logged out successfully"
    });
  } catch (error) {
    console.error("Error during logout:", error);
    return createSuccessResponse8({
      message: "Logged out successfully"
    });
  }
}
__name(onRequestPost5, "onRequestPost5");
__name2(onRequestPost5, "onRequestPost");
async function onRequestOptions6() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(onRequestOptions6, "onRequestOptions6");
__name2(onRequestOptions6, "onRequestOptions");
function createSuccessResponse9(data) {
  return new Response(
    JSON.stringify({
      success: true,
      ...data,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createSuccessResponse9, "createSuccessResponse9");
__name2(createSuccessResponse9, "createSuccessResponse");
function createErrorResponse9(error, details, status = 400) {
  return new Response(
    JSON.stringify({
      success: false,
      error,
      details,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createErrorResponse9, "createErrorResponse9");
__name2(createErrorResponse9, "createErrorResponse");
function getUserPermissions3(role) {
  const rolePermissions = {
    viewer: ["chat.send"],
    moderator: ["chat.send", "chat.moderate", "user.kick", "user.timeout"],
    admin: [
      "chat.send",
      "chat.moderate",
      "user.kick",
      "user.timeout",
      "user.ban",
      "user.role.assign",
      "admin.access",
      "video.mode.switch",
      "video.layout.manage",
      "video.streams.assign",
      "stream.manage",
      "stream.create",
      "announcement.manage",
      "settings.manage"
    ]
  };
  return rolePermissions[role] ?? rolePermissions.viewer ?? [];
}
__name(getUserPermissions3, "getUserPermissions3");
__name2(getUserPermissions3, "getUserPermissions");
async function getUserById(kv, userId) {
  try {
    const userData = await kv.get(`user:${userId}`);
    if (!userData) {
      return null;
    }
    return JSON.parse(userData);
  } catch (error) {
    console.error("Error getting user by ID:", error);
    return null;
  }
}
__name(getUserById, "getUserById");
__name2(getUserById, "getUserById");
async function updateUserProfile(kv, userId, updates) {
  try {
    const user = await getUserById(kv, userId);
    if (!user) {
      return null;
    }
    if (updates.displayName !== void 0) {
      user.displayName = updates.displayName;
    }
    if (updates.email !== void 0) {
      if (user.email) {
        await kv.delete(`user:email:${user.email.toLowerCase()}`);
      }
      if (updates.email) {
        await kv.put(`user:email:${updates.email.toLowerCase()}`, userId);
      }
      user.email = updates.email;
    }
    user.lastActiveAt = (/* @__PURE__ */ new Date()).toISOString();
    await kv.put(`user:${userId}`, JSON.stringify(user));
    return user;
  } catch (error) {
    console.error("Error updating user profile:", error);
    return null;
  }
}
__name(updateUserProfile, "updateUserProfile");
__name2(updateUserProfile, "updateUserProfile");
async function updateUserRole(kv, targetUserId, newRole) {
  try {
    const user = await getUserById(kv, targetUserId);
    if (!user) {
      return null;
    }
    user.role = newRole;
    user.permissions = getUserPermissions3(newRole);
    user.lastActiveAt = (/* @__PURE__ */ new Date()).toISOString();
    await kv.put(`user:${targetUserId}`, JSON.stringify(user));
    return user;
  } catch (error) {
    console.error("Error updating user role:", error);
    return null;
  }
}
__name(updateUserRole, "updateUserRole");
__name2(updateUserRole, "updateUserRole");
function validateProfileUpdate(body) {
  if (!body || typeof body !== "object") {
    return false;
  }
  if (body.displayName !== void 0) {
    if (typeof body.displayName !== "string" || body.displayName.length > 50) {
      return false;
    }
  }
  if (body.email !== void 0) {
    if (body.email !== null && (typeof body.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))) {
      return false;
    }
  }
  return true;
}
__name(validateProfileUpdate, "validateProfileUpdate");
__name2(validateProfileUpdate, "validateProfileUpdate");
function validateRoleUpdate(body) {
  return body && typeof body.userId === "string" && typeof body.role === "string" && ["viewer", "moderator", "admin"].includes(body.role);
}
__name(validateRoleUpdate, "validateRoleUpdate");
__name2(validateRoleUpdate, "validateRoleUpdate");
async function onRequestGet7(context) {
  const { request, env } = context;
  const authResult = await authenticate(request, env);
  if (!authResult.success) {
    return authResult.response;
  }
  const { user } = authResult.auth;
  const { passwordHash, ...userWithoutPassword } = user;
  return createSuccessResponse9({
    user: userWithoutPassword
  });
}
__name(onRequestGet7, "onRequestGet7");
__name2(onRequestGet7, "onRequestGet");
async function onRequestPut2(context) {
  const { request, env } = context;
  const authResult = await authenticate(request, env);
  if (!authResult.success) {
    return authResult.response;
  }
  try {
    const body = await request.json();
    const url = new URL(request.url);
    const isRoleUpdate = url.searchParams.get("action") === "update-role";
    if (isRoleUpdate) {
      const adminAuthResult = await requireAdmin()(request, env);
      if (!adminAuthResult.success) {
        return adminAuthResult.response;
      }
      if (!validateRoleUpdate(body)) {
        return createErrorResponse9("Invalid role update request", null, 400);
      }
      const { userId, role } = body;
      const updatedUser = await updateUserRole(env.CACHE, userId, role);
      if (!updatedUser) {
        return createErrorResponse9("User not found", null, 404);
      }
      try {
        await env["UNTELEVISED-LIVE"].writeDataPoint({
          blobs: ["user_role_updated", userId, role],
          doubles: [Date.now()],
          indexes: ["admin"]
        });
      } catch (analyticsError) {
        console.error("Failed to log analytics:", analyticsError);
      }
      const { passwordHash, ...userWithoutPassword } = updatedUser;
      return createSuccessResponse9({
        user: userWithoutPassword,
        message: `User role updated to ${role}`
      });
    } else {
      if (!validateProfileUpdate(body)) {
        return createErrorResponse9("Invalid profile update request", null, 400);
      }
      const updatedUser = await updateUserProfile(
        env.CACHE,
        authResult.auth.user.id,
        body
      );
      if (!updatedUser) {
        return createErrorResponse9("Failed to update profile", null, 500);
      }
      const { passwordHash, ...userWithoutPassword } = updatedUser;
      return createSuccessResponse9({
        user: userWithoutPassword,
        message: "Profile updated successfully"
      });
    }
  } catch (error) {
    console.error("Error updating profile:", error);
    if (error instanceof SyntaxError) {
      return createErrorResponse9("Invalid JSON in request body", null, 400);
    }
    return createErrorResponse9("Profile update failed", null, 500);
  }
}
__name(onRequestPut2, "onRequestPut2");
__name2(onRequestPut2, "onRequestPut");
async function onRequestOptions7() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(onRequestOptions7, "onRequestOptions7");
__name2(onRequestOptions7, "onRequestOptions");
function createSuccessResponse10(data) {
  return new Response(
    JSON.stringify({
      success: true,
      ...data,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status: 201,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createSuccessResponse10, "createSuccessResponse10");
__name2(createSuccessResponse10, "createSuccessResponse");
function createErrorResponse10(error, details, status = 400) {
  return new Response(
    JSON.stringify({
      success: false,
      error,
      details,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  );
}
__name(createErrorResponse10, "createErrorResponse10");
__name2(createErrorResponse10, "createErrorResponse");
function generateUserId() {
  return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
__name(generateUserId, "generateUserId");
__name2(generateUserId, "generateUserId");
function generateSessionToken3() {
  return `usr_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
}
__name(generateSessionToken3, "generateSessionToken3");
__name2(generateSessionToken3, "generateSessionToken");
async function hashPassword2(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "untelevised_salt_2024");
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(hashPassword2, "hashPassword2");
__name2(hashPassword2, "hashPassword");
function getUserPermissions4(role) {
  const rolePermissions = {
    viewer: ["chat.send"],
    moderator: ["chat.send", "chat.moderate", "user.kick", "user.timeout"],
    admin: [
      "chat.send",
      "chat.moderate",
      "user.kick",
      "user.timeout",
      "user.ban",
      "user.role.assign",
      "admin.access",
      "video.mode.switch",
      "video.layout.manage",
      "video.streams.assign",
      "stream.manage",
      "stream.create",
      "announcement.manage",
      "settings.manage"
    ]
  };
  return rolePermissions[role] ?? rolePermissions.viewer ?? [];
}
__name(getUserPermissions4, "getUserPermissions4");
__name2(getUserPermissions4, "getUserPermissions");
function validateRegisterRequest(body) {
  if (!body || typeof body !== "object") {
    return false;
  }
  if (typeof body.username !== "string" || body.username.length < 3 || body.username.length > 30 || !/^[a-zA-Z0-9_-]+$/.test(body.username)) {
    return false;
  }
  if (typeof body.password !== "string" || body.password.length < 6 || body.password.length > 128) {
    return false;
  }
  if (body.email !== void 0) {
    if (typeof body.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      return false;
    }
  }
  if (body.displayName !== void 0) {
    if (typeof body.displayName !== "string" || body.displayName.length > 50) {
      return false;
    }
  }
  return true;
}
__name(validateRegisterRequest, "validateRegisterRequest");
__name2(validateRegisterRequest, "validateRegisterRequest");
async function isUsernameAvailable(kv, username) {
  try {
    const existing = await kv.get(`user:username:${username.toLowerCase()}`);
    return existing === null;
  } catch {
    return false;
  }
}
__name(isUsernameAvailable, "isUsernameAvailable");
__name2(isUsernameAvailable, "isUsernameAvailable");
async function isEmailAvailable(kv, email) {
  try {
    const existing = await kv.get(`user:email:${email.toLowerCase()}`);
    return existing === null;
  } catch {
    return false;
  }
}
__name(isEmailAvailable, "isEmailAvailable");
__name2(isEmailAvailable, "isEmailAvailable");
async function isFirstUser(kv) {
  try {
    const userCountKey = "system:user_count";
    const userCount = await kv.get(userCountKey);
    return userCount === null || parseInt(userCount) === 0;
  } catch (error) {
    console.error("Error checking if first user:", error);
    return false;
  }
}
__name(isFirstUser, "isFirstUser");
__name2(isFirstUser, "isFirstUser");
async function incrementUserCount(kv) {
  try {
    const userCountKey = "system:user_count";
    const currentCount = await kv.get(userCountKey);
    const newCount = currentCount ? parseInt(currentCount) + 1 : 1;
    await kv.put(userCountKey, newCount.toString());
  } catch (error) {
    console.error("Error incrementing user count:", error);
  }
}
__name(incrementUserCount, "incrementUserCount");
__name2(incrementUserCount, "incrementUserCount");
async function ensureAdminUser(kv) {
  const adminEmail = "digitalalchemiststudios@gmail.com";
  const adminUsername = "admin";
  try {
    const existingAdminId = await kv.get(
      `user:email:${adminEmail.toLowerCase()}`
    );
    if (existingAdminId) {
      return;
    }
    const existingUsernameId = await kv.get(
      `user:username:${adminUsername.toLowerCase()}`
    );
    if (existingUsernameId) {
      return;
    }
    const userId = generateUserId();
    const passwordHash = await hashPassword2("admin123!");
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const adminUser = {
      id: userId,
      username: adminUsername,
      email: adminEmail,
      displayName: "Digital Alchemist Studios",
      role: "admin",
      permissions: getUserPermissions4("admin"),
      isGuest: false,
      passwordHash,
      createdAt: now,
      lastActiveAt: now
    };
    await kv.put(`user:${userId}`, JSON.stringify(adminUser));
    await kv.put(`user:username:${adminUsername.toLowerCase()}`, userId);
    await kv.put(`user:email:${adminEmail.toLowerCase()}`, userId);
    await incrementUserCount(kv);
    console.log("Admin user created successfully:", adminEmail);
  } catch (error) {
    console.error("Error creating admin user:", error);
  }
}
__name(ensureAdminUser, "ensureAdminUser");
__name2(ensureAdminUser, "ensureAdminUser");
async function createUser(kv, userData) {
  const userId = generateUserId();
  const passwordHash = await hashPassword2(userData.password);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const firstUser = await isFirstUser(kv);
  const role = firstUser ? "admin" : "viewer";
  const user = {
    id: userId,
    username: userData.username,
    email: userData.email,
    displayName: userData.displayName || userData.username,
    role,
    permissions: getUserPermissions4(role),
    isGuest: false,
    passwordHash,
    createdAt: now,
    lastActiveAt: now
  };
  await kv.put(`user:${userId}`, JSON.stringify(user));
  await kv.put(`user:username:${userData.username.toLowerCase()}`, userId);
  if (userData.email) {
    await kv.put(`user:email:${userData.email.toLowerCase()}`, userId);
  }
  await incrementUserCount(kv);
  return user;
}
__name(createUser, "createUser");
__name2(createUser, "createUser");
async function createSession2(kv, user) {
  const sessionToken = generateSessionToken3();
  await kv.put(`session:${sessionToken}`, user.id, {
    expirationTtl: 30 * 24 * 60 * 60
    // 30 days in seconds
  });
  return sessionToken;
}
__name(createSession2, "createSession2");
__name2(createSession2, "createSession");
async function onRequestPost6(context) {
  const { request, env } = context;
  try {
    await ensureAdminUser(env.CACHE);
    const body = await request.json();
    if (!validateRegisterRequest(body)) {
      return createErrorResponse10(
        "Invalid registration data. Username must be 3-30 alphanumeric characters, password must be 6-128 characters.",
        null,
        400
      );
    }
    const { username, email, password, displayName } = body;
    const usernameAvailable = await isUsernameAvailable(env.CACHE, username);
    if (!usernameAvailable) {
      return createErrorResponse10(
        "Username is already taken",
        { field: "username" },
        409
      );
    }
    if (email) {
      const emailAvailable = await isEmailAvailable(env.CACHE, email);
      if (!emailAvailable) {
        return createErrorResponse10(
          "Email is already registered",
          { field: "email" },
          409
        );
      }
    }
    const user = await createUser(env.CACHE, {
      username,
      email,
      password,
      displayName
    });
    const sessionToken = await createSession2(env.CACHE, user);
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["user_registered", user.id],
        doubles: [Date.now()],
        indexes: ["auth"]
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
    }
    const { passwordHash, ...userWithoutPassword } = user;
    return createSuccessResponse10({
      user: userWithoutPassword,
      sessionToken,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1e3).toISOString(),
      message: "Registration successful"
    });
  } catch (error) {
    console.error("Error during registration:", error);
    if (error instanceof SyntaxError) {
      return createErrorResponse10("Invalid JSON in request body", null, 400);
    }
    return createErrorResponse10("Registration failed", null, 500);
  }
}
__name(onRequestPost6, "onRequestPost6");
__name2(onRequestPost6, "onRequestPost");
async function onRequestOptions8() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(onRequestOptions8, "onRequestOptions8");
__name2(onRequestOptions8, "onRequestOptions");
function createSuccessResponse11(data, message) {
  return new Response(
    JSON.stringify({
      success: true,
      data,
      message,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      headers: { "Content-Type": "application/json" }
    }
  );
}
__name(createSuccessResponse11, "createSuccessResponse11");
__name2(createSuccessResponse11, "createSuccessResponse");
function createErrorResponse11(message, details, status = 500) {
  return new Response(
    JSON.stringify({
      success: false,
      error: message,
      details,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status,
      headers: { "Content-Type": "application/json" }
    }
  );
}
__name(createErrorResponse11, "createErrorResponse11");
__name2(createErrorResponse11, "createErrorResponse");
function validateUsername(username) {
  if (!username || username.length < 3) {
    return { valid: false, error: "Username must be at least 3 characters" };
  }
  if (username.length > 30) {
    return { valid: false, error: "Username too long" };
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
    return { valid: false, error: "Username contains invalid characters" };
  }
  return { valid: true };
}
__name(validateUsername, "validateUsername");
__name2(validateUsername, "validateUsername");
function validatePassword(password) {
  if (!password || password.length < 8) {
    return { valid: false, error: "Password must be at least 8 characters" };
  }
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
    return {
      valid: false,
      error: "Password must contain uppercase, lowercase, and number"
    };
  }
  return { valid: true };
}
__name(validatePassword, "validatePassword");
__name2(validatePassword, "validatePassword");
function validateEmail(email) {
  if (!email) {
    return { valid: true };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: "Invalid email address" };
  }
  return { valid: true };
}
__name(validateEmail, "validateEmail");
__name2(validateEmail, "validateEmail");
async function checkUsernameAvailability(cache, username) {
  const reservedUsernames = [
    "admin",
    "moderator",
    "system",
    "guest",
    "anonymous"
  ];
  if (reservedUsernames.includes(username.toLowerCase())) {
    return false;
  }
  const existingUser = await cache.get(
    `user:username:${username.toLowerCase()}`
  );
  return !existingUser;
}
__name(checkUsernameAvailability, "checkUsernameAvailability");
__name2(checkUsernameAvailability, "checkUsernameAvailability");
async function checkEmailAvailability(cache, email) {
  if (!email) {
    return true;
  }
  const existingUser = await cache.get(`user:email:${email.toLowerCase()}`);
  return !existingUser;
}
__name(checkEmailAvailability, "checkEmailAvailability");
__name2(checkEmailAvailability, "checkEmailAvailability");
async function getGuestUser2(cache, guestId) {
  const guestData = await cache.get(`guest:${guestId}`);
  return guestData ? JSON.parse(guestData) : null;
}
__name(getGuestUser2, "getGuestUser2");
__name2(getGuestUser2, "getGuestUser");
function generateUserId2() {
  return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
__name(generateUserId2, "generateUserId2");
__name2(generateUserId2, "generateUserId");
function generateAccessToken(userId) {
  return `token_${userId}_${Date.now()}_${Math.random().toString(36).substring(2)}`;
}
__name(generateAccessToken, "generateAccessToken");
__name2(generateAccessToken, "generateAccessToken");
async function createUserAccount(cache, userData) {
  const userId = generateUserId2();
  const user = {
    id: userId,
    username: userData.username,
    email: userData.email,
    displayName: userData.username,
    role: "viewer",
    permissions: ["chat.send", "stream.view"],
    isGuest: false,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await cache.put(`user:${userId}`, JSON.stringify(user));
  await cache.put(`user:username:${userData.username.toLowerCase()}`, userId);
  if (userData.email) {
    await cache.put(`user:email:${userData.email.toLowerCase()}`, userId);
  }
  return user;
}
__name(createUserAccount, "createUserAccount");
__name2(createUserAccount, "createUserAccount");
async function onRequestPost7(context) {
  try {
    const body = await context.request.json();
    if (!body.guestId || !body.username || !body.password) {
      return createErrorResponse11(
        "Guest ID, username, and password are required",
        null,
        400
      );
    }
    const usernameValidation = validateUsername(body.username);
    if (!usernameValidation.valid) {
      return createErrorResponse11(
        usernameValidation.error,
        { field: "username" },
        400
      );
    }
    const passwordValidation = validatePassword(body.password);
    if (!passwordValidation.valid) {
      return createErrorResponse11(
        passwordValidation.error,
        { field: "password" },
        400
      );
    }
    if (body.email) {
      const emailValidation = validateEmail(body.email);
      if (!emailValidation.valid) {
        return createErrorResponse11(
          emailValidation.error,
          { field: "email" },
          400
        );
      }
    }
    const guestUser = await getGuestUser2(context.env.CACHE, body.guestId);
    if (!guestUser) {
      return createErrorResponse11("Guest user not found", null, 404);
    }
    const usernameAvailable = await checkUsernameAvailability(
      context.env.CACHE,
      body.username
    );
    if (!usernameAvailable) {
      return createErrorResponse11(
        "Username is already taken",
        { field: "username" },
        409
      );
    }
    if (body.email) {
      const emailAvailable = await checkEmailAvailability(
        context.env.CACHE,
        body.email
      );
      if (!emailAvailable) {
        return createErrorResponse11(
          "Email is already registered",
          { field: "email" },
          409
        );
      }
    }
    const newUser = await createUserAccount(context.env.CACHE, body);
    const accessToken = generateAccessToken(newUser.id);
    await context.env.CACHE.put(`token:${accessToken}`, newUser.id, {
      expirationTtl: 86400 * 30
    });
    await context.env.CACHE.delete(`guest:${body.guestId}`);
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["guest_upgraded", newUser.id, body.username],
        doubles: [Date.now()],
        indexes: ["auth", "upgrade"]
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse11(
      {
        user: newUser,
        token: accessToken
      },
      "Account upgraded successfully"
    );
  } catch (error) {
    console.error("Guest upgrade failed:", error);
    return createErrorResponse11(
      "Failed to upgrade guest account",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestPost7, "onRequestPost7");
__name2(onRequestPost7, "onRequestPost");
async function onRequestGet8(context) {
  try {
    const url = new URL(context.request.url);
    const username = url.searchParams.get("username");
    const email = url.searchParams.get("email");
    if (!username && !email) {
      return createErrorResponse11(
        "Username or email parameter is required",
        null,
        400
      );
    }
    const result = {};
    if (username) {
      const available = await checkUsernameAvailability(
        context.env.CACHE,
        username
      );
      result.username = { available };
    }
    if (email) {
      const available = await checkEmailAvailability(context.env.CACHE, email);
      result.email = { available };
    }
    return createSuccessResponse11({ availability: result });
  } catch (error) {
    console.error("Availability check failed:", error);
    return createErrorResponse11("Failed to check availability");
  }
}
__name(onRequestGet8, "onRequestGet8");
__name2(onRequestGet8, "onRequestGet");
function createResponse2(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(createResponse2, "createResponse2");
__name2(createResponse2, "createResponse");
function createSuccessResponse12(data) {
  return createResponse2({
    success: true,
    ...data,
    timestamp: /* @__PURE__ */ new Date()
  });
}
__name(createSuccessResponse12, "createSuccessResponse12");
__name2(createSuccessResponse12, "createSuccessResponse");
function createErrorResponse12(error, details, status = 500) {
  return createResponse2(
    {
      success: false,
      error,
      details,
      timestamp: /* @__PURE__ */ new Date()
    },
    status
  );
}
__name(createErrorResponse12, "createErrorResponse12");
__name2(createErrorResponse12, "createErrorResponse");
function generateMessageId() {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
__name(generateMessageId, "generateMessageId");
__name2(generateMessageId, "generateMessageId");
function extractTimestampFromMessageId(messageId) {
  try {
    const parts = messageId.split("_");
    if (parts.length >= 2 && parts[0] === "msg" && parts[1]) {
      const timestamp = parseInt(parts[1]);
      return isNaN(timestamp) ? null : timestamp;
    }
    return null;
  } catch {
    return null;
  }
}
__name(extractTimestampFromMessageId, "extractTimestampFromMessageId");
__name2(extractTimestampFromMessageId, "extractTimestampFromMessageId");
function isValidMessage(content) {
  if (!content || content.trim().length === 0) {
    return false;
  }
  if (content.length > 500) {
    return false;
  }
  const bannedWords = ["spam", "scam"];
  const lowerContent = content.toLowerCase();
  return !bannedWords.some((word) => lowerContent.includes(word));
}
__name(isValidMessage, "isValidMessage");
__name2(isValidMessage, "isValidMessage");
async function getUserFromToken(kv, authHeader) {
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.substring(7);
  try {
    const userId = await kv.get(`session:${token}`);
    if (!userId) {
      return null;
    }
    const userData = await kv.get(`guest:${userId}`);
    if (!userData) {
      return null;
    }
    const user = JSON.parse(userData);
    return {
      id: user.id,
      username: user.displayName,
      role: user.role
    };
  } catch {
    return null;
  }
}
__name(getUserFromToken, "getUserFromToken");
__name2(getUserFromToken, "getUserFromToken");
async function getRecentMessages(kv, roomId, limit) {
  try {
    const messagesKey = `chat:${roomId}:messages`;
    const messagesData = await kv.get(messagesKey);
    if (!messagesData) {
      return [];
    }
    const messages = JSON.parse(messagesData);
    return messages.slice(-limit).reverse();
  } catch (error) {
    console.error("Error fetching messages:", error);
    return [];
  }
}
__name(getRecentMessages, "getRecentMessages");
__name2(getRecentMessages, "getRecentMessages");
async function saveMessage(kv, roomId, message) {
  try {
    const messagesKey = `chat:${roomId}:messages`;
    const messagesData = await kv.get(messagesKey);
    let messages = [];
    if (messagesData) {
      messages = JSON.parse(messagesData);
    }
    messages.push(message);
    if (messages.length > 1e3) {
      messages = messages.slice(-1e3);
    }
    await kv.put(messagesKey, JSON.stringify(messages));
  } catch (error) {
    console.error("Error saving message:", error);
    throw error;
  }
}
__name(saveMessage, "saveMessage");
__name2(saveMessage, "saveMessage");
async function onRequestGet9(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const roomId = url.searchParams.get("roomId") ?? "main";
  const limit = parseInt(url.searchParams.get("limit") ?? "50");
  const after = url.searchParams.get("after");
  try {
    let messages = await getRecentMessages(
      env.CACHE,
      roomId,
      Math.min(limit, 100)
    );
    if (after && after.trim() !== "") {
      const afterTimestamp = extractTimestampFromMessageId(after);
      if (afterTimestamp) {
        messages = messages.filter((msg) => {
          const msgTimestamp = extractTimestampFromMessageId(msg.id);
          return msgTimestamp && msgTimestamp > afterTimestamp;
        });
      }
    }
    const transformedMessages = messages.map((msg) => ({
      id: msg.id,
      content: msg.content,
      user: {
        id: msg.userId,
        username: msg.username,
        displayName: msg.username
      },
      timestamp: msg.timestamp,
      createdAt: msg.timestamp,
      roomId,
      type: msg.type,
      metadata: msg.metadata
    }));
    return createSuccessResponse12({
      messages: transformedMessages,
      roomId,
      count: transformedMessages.length
    });
  } catch (error) {
    console.error("Error fetching chat messages:", error);
    return createErrorResponse12("Failed to fetch chat messages");
  }
}
__name(onRequestGet9, "onRequestGet9");
__name2(onRequestGet9, "onRequestGet");
async function onRequestPost8(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    const { content, type = "message", roomId = "main" } = body;
    const authHeader = request.headers.get("Authorization");
    const user = await getUserFromToken(env.CACHE, authHeader ?? void 0);
    if (!user) {
      return createErrorResponse12("Authentication required", null, 401);
    }
    if (!isValidMessage(content)) {
      return createErrorResponse12("Invalid message content", null, 400);
    }
    const message = {
      id: generateMessageId(),
      userId: user.id,
      username: user.username,
      content: content.trim(),
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      type,
      metadata: {
        emotes: [],
        // TODO: Parse emotes
        mentions: [],
        // TODO: Parse mentions
        isModerated: false
      }
    };
    await saveMessage(env.CACHE, roomId, message);
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["chat_message_sent", roomId, user.id],
        doubles: [Date.now(), content.length],
        indexes: ["chat"]
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
    }
    const transformedMessage = {
      id: message.id,
      content: message.content,
      user: {
        id: message.userId,
        username: message.username,
        displayName: message.username
      },
      timestamp: message.timestamp,
      createdAt: message.timestamp,
      roomId,
      type: message.type,
      metadata: message.metadata
    };
    return createSuccessResponse12({
      message: transformedMessage,
      success: true
    });
  } catch (error) {
    console.error("Error sending chat message:", error);
    if (error instanceof SyntaxError) {
      return createErrorResponse12("Invalid JSON in request body", null, 400);
    }
    return createErrorResponse12("Failed to send message");
  }
}
__name(onRequestPost8, "onRequestPost8");
__name2(onRequestPost8, "onRequestPost");
async function onRequestOptions9() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(onRequestOptions9, "onRequestOptions9");
__name2(onRequestOptions9, "onRequestOptions");
function createSuccessResponse13(data, message) {
  return new Response(JSON.stringify({
    success: true,
    data,
    message,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  }), {
    headers: { "Content-Type": "application/json" }
  });
}
__name(createSuccessResponse13, "createSuccessResponse13");
__name2(createSuccessResponse13, "createSuccessResponse");
function createErrorResponse13(message, details, status = 500) {
  return new Response(JSON.stringify({
    success: false,
    error: message,
    details,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  }), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
__name(createErrorResponse13, "createErrorResponse13");
__name2(createErrorResponse13, "createErrorResponse");
async function getChatSettings(cache, roomId) {
  const settingsData = await cache.get(`chat:settings:${roomId}`);
  if (!settingsData) {
    return getDefaultChatSettings(roomId);
  }
  return JSON.parse(settingsData);
}
__name(getChatSettings, "getChatSettings");
__name2(getChatSettings, "getChatSettings");
async function saveChatSettings(cache, settings) {
  await cache.put(`chat:settings:${settings.roomId}`, JSON.stringify(settings));
}
__name(saveChatSettings, "saveChatSettings");
__name2(saveChatSettings, "saveChatSettings");
function getDefaultChatSettings(roomId) {
  return {
    roomId,
    maxMessageLength: 500,
    slowMode: false,
    slowModeDelay: 5,
    moderationEnabled: true,
    allowEmotes: true,
    allowLinks: false,
    allowImages: false,
    bannedWords: ["spam", "scam", "hack"],
    moderators: [],
    mutedUsers: [],
    roomTitle: `Chat Room ${roomId}`,
    roomDescription: "Live chat for UnTelevised Live",
    isPublic: true,
    maxUsers: 1e3,
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
__name(getDefaultChatSettings, "getDefaultChatSettings");
__name2(getDefaultChatSettings, "getDefaultChatSettings");
function validateChatSettings(settings) {
  const errors = [];
  if (settings.maxMessageLength !== void 0) {
    if (settings.maxMessageLength < 10 || settings.maxMessageLength > 2e3) {
      errors.push("Max message length must be between 10 and 2000 characters");
    }
  }
  if (settings.slowModeDelay !== void 0) {
    if (settings.slowModeDelay < 1 || settings.slowModeDelay > 300) {
      errors.push("Slow mode delay must be between 1 and 300 seconds");
    }
  }
  if (settings.maxUsers !== void 0) {
    if (settings.maxUsers < 1 || settings.maxUsers > 1e4) {
      errors.push("Max users must be between 1 and 10000");
    }
  }
  if (settings.roomTitle !== void 0) {
    if (settings.roomTitle.length < 1 || settings.roomTitle.length > 100) {
      errors.push("Room title must be between 1 and 100 characters");
    }
  }
  if (settings.roomDescription !== void 0) {
    if (settings.roomDescription.length > 500) {
      errors.push("Room description must be less than 500 characters");
    }
  }
  return { valid: errors.length === 0, errors };
}
__name(validateChatSettings, "validateChatSettings");
__name2(validateChatSettings, "validateChatSettings");
async function onRequestGet10(context) {
  try {
    const url = new URL(context.request.url);
    const roomId = url.searchParams.get("roomId") ?? "main";
    const settings = await getChatSettings(context.env.CACHE, roomId);
    return createSuccessResponse13(settings);
  } catch (error) {
    console.error("Error fetching chat settings:", error);
    return createErrorResponse13("Failed to fetch chat settings");
  }
}
__name(onRequestGet10, "onRequestGet10");
__name2(onRequestGet10, "onRequestGet");
async function onRequestPut3(context) {
  try {
    const url = new URL(context.request.url);
    const roomId = url.searchParams.get("roomId") ?? "main";
    const body = await context.request.json();
    const validation = validateChatSettings(body);
    if (!validation.valid) {
      return createErrorResponse13(
        "Invalid settings",
        { errors: validation.errors },
        400
      );
    }
    const currentSettings = await getChatSettings(context.env.CACHE, roomId);
    const updatedSettings = {
      ...currentSettings,
      ...body,
      roomId,
      // Ensure roomId doesn't change
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await saveChatSettings(context.env.CACHE, updatedSettings);
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["chat_settings_updated", roomId],
        doubles: [Date.now()],
        indexes: ["chat", "settings"]
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse13(updatedSettings, "Chat settings updated successfully");
  } catch (error) {
    console.error("Error updating chat settings:", error);
    return createErrorResponse13(
      "Failed to update chat settings",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestPut3, "onRequestPut3");
__name2(onRequestPut3, "onRequestPut");
function createSuccessResponse14(data, message) {
  return new Response(
    JSON.stringify({
      success: true,
      data,
      message,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      headers: { "Content-Type": "application/json" }
    }
  );
}
__name(createSuccessResponse14, "createSuccessResponse14");
__name2(createSuccessResponse14, "createSuccessResponse");
function createErrorResponse14(message, details, status = 500) {
  return new Response(
    JSON.stringify({
      success: false,
      error: message,
      details,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status,
      headers: { "Content-Type": "application/json" }
    }
  );
}
__name(createErrorResponse14, "createErrorResponse14");
__name2(createErrorResponse14, "createErrorResponse");
async function getChatUsers(cache, roomId) {
  const usersData = await cache.get(`chat:users:${roomId}`);
  if (!usersData) {
    return [];
  }
  const users = JSON.parse(usersData);
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1e3).toISOString();
  const activeUsers = users.filter(
    (user) => user.status !== "offline" || user.lastActive > oneHourAgo
  );
  return activeUsers;
}
__name(getChatUsers, "getChatUsers");
__name2(getChatUsers, "getChatUsers");
async function saveChatUsers(cache, roomId, users) {
  await cache.put(`chat:users:${roomId}`, JSON.stringify(users));
}
__name(saveChatUsers, "saveChatUsers");
__name2(saveChatUsers, "saveChatUsers");
async function addUserToRoom(cache, roomId, user) {
  const users = await getChatUsers(cache, roomId);
  const existingUserIndex = users.findIndex((u) => u.id === user.id);
  const chatUser = {
    ...user,
    joinedAt: (/* @__PURE__ */ new Date()).toISOString(),
    lastActive: (/* @__PURE__ */ new Date()).toISOString(),
    status: "online"
  };
  if (existingUserIndex >= 0) {
    users[existingUserIndex] = chatUser;
  } else {
    users.push(chatUser);
  }
  await saveChatUsers(cache, roomId, users);
  return chatUser;
}
__name(addUserToRoom, "addUserToRoom");
__name2(addUserToRoom, "addUserToRoom");
async function performUserAction(cache, roomId, action) {
  const users = await getChatUsers(cache, roomId);
  const userIndex = users.findIndex((u) => u.id === action.userId);
  if (userIndex === -1) {
    return { success: false, message: "User not found" };
  }
  const user = users[userIndex];
  if (!user) {
    return { success: false, message: "User not found" };
  }
  switch (action.action) {
    case "mute":
      user.isMuted = true;
      if (action.duration) {
        user.mutedUntil = new Date(
          Date.now() + action.duration * 60 * 1e3
        ).toISOString();
      }
      break;
    case "unmute":
      user.isMuted = false;
      user.mutedUntil = void 0;
      break;
    case "kick":
      user.status = "offline";
      break;
    case "ban":
      user.status = "offline";
      break;
    case "promote":
      if (user.role === "viewer") {
        user.role = "moderator";
        user.permissions = [
          ...user.permissions,
          "chat.moderate",
          "chat.timeout"
        ];
      }
      break;
    case "demote":
      if (user.role === "moderator") {
        user.role = "viewer";
        user.permissions = user.permissions.filter(
          (p) => !p.startsWith("chat.moderate")
        );
      }
      break;
    default:
      return { success: false, message: "Unknown action" };
  }
  users[userIndex] = user;
  await saveChatUsers(cache, roomId, users);
  return { success: true, message: `User ${action.action} successful` };
}
__name(performUserAction, "performUserAction");
__name2(performUserAction, "performUserAction");
async function onRequestGet11(context) {
  try {
    const url = new URL(context.request.url);
    const roomId = url.searchParams.get("roomId") ?? "main";
    const users = await getChatUsers(context.env.CACHE, roomId);
    const usersByStatus = {
      online: users.filter((u) => u.status === "online"),
      away: users.filter((u) => u.status === "away"),
      offline: users.filter((u) => u.status === "offline")
    };
    return createSuccessResponse14({
      users,
      usersByStatus,
      totalUsers: users.length,
      onlineCount: usersByStatus.online.length
    });
  } catch (error) {
    console.error("Error fetching chat users:", error);
    return createErrorResponse14("Failed to fetch chat users");
  }
}
__name(onRequestGet11, "onRequestGet11");
__name2(onRequestGet11, "onRequestGet");
async function onRequestPost9(context) {
  try {
    const url = new URL(context.request.url);
    const roomId = url.searchParams.get("roomId") ?? "main";
    const body = await context.request.json();
    if (body.action) {
      const action = body;
      if (!action.userId || !action.action) {
        return createErrorResponse14(
          "User ID and action are required",
          null,
          400
        );
      }
      const result = await performUserAction(context.env.CACHE, roomId, action);
      if (!result.success) {
        return createErrorResponse14(result.message, null, 400);
      }
      try {
        await context.env["UNTELEVISED-LIVE"].writeDataPoint({
          blobs: ["chat_user_action", action.action, action.userId],
          doubles: [Date.now()],
          indexes: ["chat", "moderation"]
        });
      } catch (analyticsError) {
        console.warn("Failed to log analytics:", analyticsError);
      }
      return createSuccessResponse14(
        { action: action.action, userId: action.userId },
        result.message
      );
    } else {
      const userToAdd = body;
      if (!userToAdd.id || !userToAdd.displayName) {
        return createErrorResponse14(
          "User ID and display name are required",
          null,
          400
        );
      }
      const chatUser = await addUserToRoom(
        context.env.CACHE,
        roomId,
        userToAdd
      );
      try {
        await context.env["UNTELEVISED-LIVE"].writeDataPoint({
          blobs: ["chat_user_joined", roomId, chatUser.id],
          doubles: [Date.now()],
          indexes: ["chat", "users"]
        });
      } catch (analyticsError) {
        console.warn("Failed to log analytics:", analyticsError);
      }
      return createSuccessResponse14(chatUser, "User added to chat room");
    }
  } catch (error) {
    console.error("Error handling chat users request:", error);
    return createErrorResponse14(
      "Failed to handle chat users request",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestPost9, "onRequestPost9");
__name2(onRequestPost9, "onRequestPost");
function createSuccessResponse15(data, message) {
  return new Response(JSON.stringify({
    success: true,
    data,
    message,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  }), {
    headers: { "Content-Type": "application/json" }
  });
}
__name(createSuccessResponse15, "createSuccessResponse15");
__name2(createSuccessResponse15, "createSuccessResponse");
function createErrorResponse15(message, details, status = 500) {
  return new Response(JSON.stringify({
    success: false,
    error: message,
    details,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  }), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
__name(createErrorResponse15, "createErrorResponse15");
__name2(createErrorResponse15, "createErrorResponse");
function getPublicUrl(key) {
  const baseUrl = process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "https://pub-your-bucket.r2.dev";
  return `${baseUrl}/${key}`;
}
__name(getPublicUrl, "getPublicUrl");
__name2(getPublicUrl, "getPublicUrl");
function getFileType(key) {
  const extension = key.split(".").pop()?.toLowerCase();
  if (!extension) {
    return "unknown";
  }
  const imageExtensions = ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"];
  const videoExtensions = ["mp4", "webm", "mov", "avi", "mkv", "flv", "m4v"];
  const audioExtensions = ["mp3", "wav", "ogg", "m4a", "aac", "flac"];
  const documentExtensions = ["pdf", "doc", "docx", "txt", "rtf"];
  if (imageExtensions.includes(extension)) {
    return "image";
  }
  if (videoExtensions.includes(extension)) {
    return "video";
  }
  if (audioExtensions.includes(extension)) {
    return "audio";
  }
  if (documentExtensions.includes(extension)) {
    return "document";
  }
  return "other";
}
__name(getFileType, "getFileType");
__name2(getFileType, "getFileType");
async function onRequestGet12(context) {
  try {
    const url = new URL(context.request.url);
    const prefix = url.searchParams.get("prefix") ?? "";
    const maxKeys = parseInt(url.searchParams.get("limit") ?? "100");
    const folder = url.searchParams.get("folder");
    const searchPrefix = folder ? `${folder}/${prefix}` : prefix;
    const listResult = await context.env.STORAGE.list({
      prefix: searchPrefix,
      limit: Math.min(maxKeys, 1e3)
      // R2 limit is 1000
    });
    const enhancedFiles = listResult.objects.map((obj) => ({
      key: obj.key,
      size: obj.size,
      lastModified: obj.uploaded.toISOString(),
      etag: obj.etag,
      url: getPublicUrl(obj.key),
      folder: obj.key.split("/").slice(0, -1).join("/"),
      filename: obj.key.split("/").pop() || obj.key,
      type: getFileType(obj.key)
    }));
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["files_listed", searchPrefix],
        doubles: [Date.now(), enhancedFiles.length],
        indexes: ["storage", "list"]
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse15({
      files: enhancedFiles,
      total: enhancedFiles.length,
      prefix: searchPrefix,
      truncated: listResult.truncated
    });
  } catch (error) {
    console.error("File listing error:", error);
    return createErrorResponse15(
      "Failed to list files",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestGet12, "onRequestGet12");
__name2(onRequestGet12, "onRequestGet");
async function onRequestDelete2(context) {
  try {
    const body = await context.request.json();
    if (!body.keys || !Array.isArray(body.keys) || body.keys.length === 0) {
      return createErrorResponse15("Keys array is required", null, 400);
    }
    if (body.keys.length > 100) {
      return createErrorResponse15(
        "Cannot delete more than 100 files at once",
        null,
        400
      );
    }
    const deleteResults = await Promise.allSettled(
      body.keys.map(async (key) => {
        await context.env.STORAGE.delete(key);
        return key;
      })
    );
    const successful = deleteResults.filter((result) => result.status === "fulfilled").map((result) => result.value);
    const failed = deleteResults.filter((result) => result.status === "rejected").map((result, index) => ({
      key: body.keys[index],
      error: result.reason?.message || "Unknown error"
    }));
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["files_deleted"],
        doubles: [Date.now(), successful.length, failed.length],
        indexes: ["storage", "delete"]
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse15({
      deleted: successful,
      failed,
      totalDeleted: successful.length,
      totalFailed: failed.length
    }, `Successfully deleted ${successful.length} files`);
  } catch (error) {
    console.error("File deletion error:", error);
    return createErrorResponse15(
      "Failed to delete files",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestDelete2, "onRequestDelete2");
__name2(onRequestDelete2, "onRequestDelete");
var MAX_FILE_SIZE = 100 * 1024 * 1024;
var ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
];
var ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/mov",
  "video/avi"
];
var ALLOWED_AUDIO_TYPES = [
  "audio/mp3",
  "audio/wav",
  "audio/ogg",
  "audio/m4a"
];
function createSuccessResponse16(data, message) {
  return new Response(JSON.stringify({
    success: true,
    data,
    message,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  }), {
    headers: { "Content-Type": "application/json" }
  });
}
__name(createSuccessResponse16, "createSuccessResponse16");
__name2(createSuccessResponse16, "createSuccessResponse");
function createErrorResponse16(message, details, status = 500) {
  return new Response(JSON.stringify({
    success: false,
    error: message,
    details,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  }), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
__name(createErrorResponse16, "createErrorResponse16");
__name2(createErrorResponse16, "createErrorResponse");
function generateUniqueId() {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
__name(generateUniqueId, "generateUniqueId");
__name2(generateUniqueId, "generateUniqueId");
function getPublicUrl2(key) {
  const baseUrl = process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "https://pub-your-bucket.r2.dev";
  return `${baseUrl}/${key}`;
}
__name(getPublicUrl2, "getPublicUrl2");
__name2(getPublicUrl2, "getPublicUrl");
async function onRequestPost10(context) {
  try {
    const formData = await context.request.formData();
    const file = formData.get("file");
    const type = formData.get("type") ?? "general";
    const folder = formData.get("folder") ?? "uploads";
    if (!file) {
      return createErrorResponse16("No file provided", null, 400);
    }
    if (file.size > MAX_FILE_SIZE) {
      return createErrorResponse16(
        `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit`,
        null,
        400
      );
    }
    const allowedTypes = [
      ...ALLOWED_IMAGE_TYPES,
      ...ALLOWED_VIDEO_TYPES,
      ...ALLOWED_AUDIO_TYPES
    ];
    if (!allowedTypes.includes(file.type)) {
      return createErrorResponse16("File type not allowed", null, 400);
    }
    const fileExtension = file.name.split(".").pop();
    const uniqueId = generateUniqueId();
    const timestamp = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const key = `${folder}/${timestamp}/${uniqueId}.${fileExtension}`;
    const arrayBuffer = await file.arrayBuffer();
    await context.env.STORAGE.put(key, arrayBuffer, {
      httpMetadata: {
        contentType: file.type
      },
      customMetadata: {
        originalName: file.name,
        uploadedBy: "anonymous",
        uploadedAt: (/* @__PURE__ */ new Date()).toISOString(),
        type,
        size: file.size.toString()
      }
    });
    const publicUrl = getPublicUrl2(key);
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["file_uploaded", type, file.type],
        doubles: [Date.now(), file.size],
        indexes: ["storage", "uploads"]
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse16({
      key,
      url: publicUrl,
      size: file.size,
      type: file.type,
      originalName: file.name,
      uploadedAt: (/* @__PURE__ */ new Date()).toISOString()
    }, "File uploaded successfully");
  } catch (error) {
    console.error("Upload error:", error);
    return createErrorResponse16(
      "Upload failed",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestPost10, "onRequestPost10");
__name2(onRequestPost10, "onRequestPost");
async function onRequestGet13(context) {
  try {
    const url = new URL(context.request.url);
    const contentType = url.searchParams.get("contentType");
    const folder = url.searchParams.get("folder") ?? "uploads";
    const filename = url.searchParams.get("filename");
    if (!contentType || !filename) {
      return createErrorResponse16(
        "contentType and filename are required",
        null,
        400
      );
    }
    const allowedTypes = [
      ...ALLOWED_IMAGE_TYPES,
      ...ALLOWED_VIDEO_TYPES,
      ...ALLOWED_AUDIO_TYPES
    ];
    if (!allowedTypes.includes(contentType)) {
      return createErrorResponse16("Content type not allowed", null, 400);
    }
    const fileExtension = filename.split(".").pop();
    const uniqueId = generateUniqueId();
    const timestamp = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const key = `${folder}/${timestamp}/${uniqueId}.${fileExtension}`;
    const publicUrl = getPublicUrl2(key);
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["upload_url_requested", contentType],
        doubles: [Date.now()],
        indexes: ["storage", "presigned"]
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse16({
      uploadUrl: publicUrl,
      // In production, this would be a presigned URL
      key,
      publicUrl,
      expiresIn: 3600,
      note: "Direct upload to R2 requires presigned URL implementation"
    }, "Upload URL generated");
  } catch (error) {
    console.error("Signed URL generation error:", error);
    return createErrorResponse16(
      "Failed to generate upload URL",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestGet13, "onRequestGet13");
__name2(onRequestGet13, "onRequestGet");
function createResponse3(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(createResponse3, "createResponse3");
__name2(createResponse3, "createResponse");
function createSuccessResponse17(data) {
  return createResponse3({
    success: true,
    ...data,
    timestamp: /* @__PURE__ */ new Date()
  });
}
__name(createSuccessResponse17, "createSuccessResponse17");
__name2(createSuccessResponse17, "createSuccessResponse");
function createErrorResponse17(error, details, status = 500) {
  return createResponse3(
    {
      success: false,
      error,
      details,
      timestamp: /* @__PURE__ */ new Date()
    },
    status
  );
}
__name(createErrorResponse17, "createErrorResponse17");
__name2(createErrorResponse17, "createErrorResponse");
function generateMockAnalytics(service, timeRange) {
  const baseMultiplier = timeRange === "1h" ? 1 : timeRange === "24h" ? 24 : timeRange === "7d" ? 168 : 720;
  switch (service) {
    case "streams":
      return {
        total: Math.floor(Math.random() * 200 * baseMultiplier) + 50,
        active: Math.floor(Math.random() * 20) + 5,
        errors: Math.floor(Math.random() * 10),
        avgQuality: "1080p",
        totalWatchTime: Math.floor(Math.random() * 1e4 * baseMultiplier) + 1e3,
        topStreams: [
          { id: "stream_1", title: "Main Stream", viewers: 150 },
          { id: "stream_2", title: "Secondary Stream", viewers: 89 },
          { id: "stream_3", title: "Backup Stream", viewers: 45 }
        ]
      };
    case "chat":
      return {
        totalMessages: Math.floor(Math.random() * 5e3 * baseMultiplier) + 100,
        activeUsers: Math.floor(Math.random() * 100) + 10,
        messagesPerMinute: Math.floor(Math.random() * 50) + 5,
        moderationActions: Math.floor(Math.random() * 20),
        topUsers: [
          { username: "user123", messages: 45 },
          { username: "streamer_fan", messages: 32 },
          { username: "chat_master", messages: 28 }
        ]
      };
    case "viewers":
      return {
        concurrent: Math.floor(Math.random() * 500) + 50,
        peak: Math.floor(Math.random() * 1e3) + 200,
        total: Math.floor(Math.random() * 1e4 * baseMultiplier) + 500,
        averageWatchTime: Math.floor(Math.random() * 1800) + 300,
        // 5-35 minutes
        bounceRate: Math.random() * 0.3 + 0.1,
        // 10-40%
        topCountries: [
          { country: "US", viewers: 45 },
          { country: "UK", viewers: 23 },
          { country: "CA", viewers: 18 }
        ]
      };
    case "performance":
      return {
        avgLoadTime: Math.random() * 2 + 1,
        // 1-3 seconds
        errorRate: Math.random() * 0.05,
        // 0-5%
        uptime: 99.5 + Math.random() * 0.5,
        // 99.5-100%
        bandwidth: Math.floor(Math.random() * 1e3) + 500,
        // 500-1500 Mbps
        latency: Math.floor(Math.random() * 100) + 50
        // 50-150ms
      };
    default:
      return {
        message: "Service not found",
        availableServices: ["streams", "chat", "viewers", "performance"]
      };
  }
}
__name(generateMockAnalytics, "generateMockAnalytics");
__name2(generateMockAnalytics, "generateMockAnalytics");
async function onRequestGet14(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const timeRange = url.searchParams.get("timeRange") ?? "24h";
  const service = url.searchParams.get("service");
  try {
    if (service) {
      const data = generateMockAnalytics(service, timeRange);
      return createSuccessResponse17({
        data,
        service,
        timeRange
      });
    }
    const summary = {
      overview: {
        totalStreams: Math.floor(Math.random() * 50) + 10,
        activeStreams: Math.floor(Math.random() * 20) + 5,
        totalViewers: Math.floor(Math.random() * 1e3) + 100,
        totalChatMessages: Math.floor(Math.random() * 1e4) + 1e3
      },
      streams: generateMockAnalytics("streams", timeRange),
      chat: generateMockAnalytics("chat", timeRange),
      viewers: generateMockAnalytics("viewers", timeRange),
      performance: generateMockAnalytics("performance", timeRange)
    };
    return createSuccessResponse17({
      data: summary,
      timeRange
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    return createErrorResponse17("Failed to fetch analytics data");
  }
}
__name(onRequestGet14, "onRequestGet14");
__name2(onRequestGet14, "onRequestGet");
async function onRequestPost11(context) {
  const { request, env } = context;
  try {
    const events = await request.json();
    const eventArray = Array.isArray(events) ? events : [events];
    for (const event of eventArray) {
      if (!event.event || typeof event.event !== "string") {
        return createErrorResponse17(
          "Invalid event: missing or invalid event name",
          null,
          400
        );
      }
    }
    const results = [];
    for (const event of eventArray) {
      try {
        const dataPoint = {
          blobs: [
            event.event,
            event.userId ?? "anonymous",
            event.sessionId ?? "unknown",
            JSON.stringify(event.properties ?? {})
          ],
          doubles: [
            event.timestamp ?? Date.now(),
            1
            // Event count
          ],
          indexes: ["events", event.event]
        };
        await env["UNTELEVISED-LIVE"].writeDataPoint(dataPoint);
        results.push({
          event: event.event,
          status: "recorded",
          timestamp: event.timestamp ?? Date.now()
        });
      } catch (eventError) {
        console.error(`Failed to record event ${event.event}:`, eventError);
        results.push({
          event: event.event,
          status: "failed",
          error: eventError instanceof Error ? eventError.message : "Unknown error"
        });
      }
    }
    return createSuccessResponse17({
      data: {
        recorded: results.filter((r) => r.status === "recorded").length,
        failed: results.filter((r) => r.status === "failed").length,
        results
      },
      message: `Processed ${eventArray.length} event(s)`
    });
  } catch (error) {
    console.error("Error recording analytics events:", error);
    if (error instanceof SyntaxError) {
      return createErrorResponse17("Invalid JSON in request body", null, 400);
    }
    return createErrorResponse17("Failed to record analytics events");
  }
}
__name(onRequestPost11, "onRequestPost11");
__name2(onRequestPost11, "onRequestPost");
async function onRequestOptions10() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(onRequestOptions10, "onRequestOptions10");
__name2(onRequestOptions10, "onRequestOptions");
function createResponse4(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}
__name(createResponse4, "createResponse4");
__name2(createResponse4, "createResponse");
async function checkKVHealth(kv) {
  try {
    const testKey = `health-check-${Date.now()}`;
    const testValue = "test";
    await kv.put(testKey, testValue);
    const retrieved = await kv.get(testKey);
    await kv.delete(testKey);
    return {
      service: "kv",
      status: retrieved === testValue ? "healthy" : "degraded",
      responseTime: Date.now(),
      details: "KV operations successful"
    };
  } catch (error) {
    return {
      service: "kv",
      status: "unhealthy",
      responseTime: Date.now(),
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}
__name(checkKVHealth, "checkKVHealth");
__name2(checkKVHealth, "checkKVHealth");
async function checkR2Health(r2) {
  try {
    const objects = await r2.list({ limit: 1 });
    return {
      service: "r2",
      status: "healthy",
      responseTime: Date.now(),
      details: `R2 accessible, ${objects.objects.length} objects found`
    };
  } catch (error) {
    return {
      service: "r2",
      status: "unhealthy",
      responseTime: Date.now(),
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}
__name(checkR2Health, "checkR2Health");
__name2(checkR2Health, "checkR2Health");
async function checkAnalyticsHealth(analytics) {
  try {
    await analytics.writeDataPoint({
      blobs: ["health-check"],
      doubles: [Date.now()],
      indexes: ["health"]
    });
    return {
      service: "analytics",
      status: "healthy",
      responseTime: Date.now(),
      details: "Analytics write successful"
    };
  } catch (error) {
    return {
      service: "analytics",
      status: "unhealthy",
      responseTime: Date.now(),
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}
__name(checkAnalyticsHealth, "checkAnalyticsHealth");
__name2(checkAnalyticsHealth, "checkAnalyticsHealth");
async function checkDurableObjectsHealth(chatRoom) {
  try {
    const id = chatRoom.idFromName("health-check");
    const obj = chatRoom.get(id);
    const response = await obj.fetch("https://fake-host/health");
    return {
      service: "durable-objects",
      status: response.ok ? "healthy" : "degraded",
      responseTime: Date.now(),
      details: "Durable Objects accessible"
    };
  } catch (error) {
    return {
      service: "durable-objects",
      status: "unhealthy",
      responseTime: Date.now(),
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}
__name(checkDurableObjectsHealth, "checkDurableObjectsHealth");
__name2(checkDurableObjectsHealth, "checkDurableObjectsHealth");
async function onRequestGet15(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const full = url.searchParams.get("full") === "true";
  const service = url.searchParams.get("service");
  const startTime = Date.now();
  try {
    if (service) {
      let result;
      switch (service) {
        case "kv":
          result = await checkKVHealth(env.CACHE);
          break;
        case "r2":
          result = await checkR2Health(env.STORAGE);
          break;
        case "analytics":
          result = await checkAnalyticsHealth(env["UNTELEVISED-LIVE"]);
          break;
        case "durable-objects":
          result = await checkDurableObjectsHealth(env.CHAT_ROOM);
          break;
        default:
          return createResponse4(
            {
              success: false,
              error: "Invalid service specified",
              availableServices: ["kv", "r2", "analytics", "durable-objects"],
              timestamp: /* @__PURE__ */ new Date()
            },
            400
          );
      }
      return createResponse4({
        success: true,
        data: result,
        timestamp: /* @__PURE__ */ new Date()
      });
    }
    if (full) {
      const [kvHealth, r2Health, analyticsHealth, doHealth] = await Promise.all(
        [
          checkKVHealth(env.CACHE),
          checkR2Health(env.STORAGE),
          checkAnalyticsHealth(env["UNTELEVISED-LIVE"]),
          checkDurableObjectsHealth(env.CHAT_ROOM)
        ]
      );
      const services = [kvHealth, r2Health, analyticsHealth, doHealth];
      const unhealthyCount = services.filter(
        (s) => s.status === "unhealthy"
      ).length;
      const degradedCount = services.filter(
        (s) => s.status === "degraded"
      ).length;
      let overall;
      if (unhealthyCount > 0) {
        overall = "unhealthy";
      } else if (degradedCount > 0) {
        overall = "degraded";
      } else {
        overall = "healthy";
      }
      return createResponse4({
        success: true,
        data: {
          overall,
          services,
          responseTime: Date.now() - startTime
        },
        timestamp: /* @__PURE__ */ new Date()
      });
    }
    const basicHealth = {
      status: "healthy",
      timestamp: Date.now(),
      responseTime: Date.now() - startTime,
      environment: "production",
      services: {
        kv: "available",
        r2: "available",
        analytics: "available",
        durableObjects: "available"
      }
    };
    return createResponse4({
      success: true,
      data: basicHealth,
      timestamp: /* @__PURE__ */ new Date()
    });
  } catch (error) {
    console.error("Health check failed:", error);
    return createResponse4(
      {
        success: false,
        error: "Health check failed",
        details: error instanceof Error ? error.message : "Unknown error",
        timestamp: /* @__PURE__ */ new Date()
      },
      500
    );
  }
}
__name(onRequestGet15, "onRequestGet15");
__name2(onRequestGet15, "onRequestGet");
async function onRequestPost12(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    const { services = ["all"] } = body;
    const results = [];
    if (services.includes("all") || services.includes("kv")) {
      results.push(await checkKVHealth(env.CACHE));
    }
    if (services.includes("all") || services.includes("r2")) {
      results.push(await checkR2Health(env.STORAGE));
    }
    if (services.includes("all") || services.includes("analytics")) {
      results.push(await checkAnalyticsHealth(env["UNTELEVISED-LIVE"]));
    }
    if (services.includes("all") || services.includes("durable-objects")) {
      results.push(await checkDurableObjectsHealth(env.CHAT_ROOM));
    }
    const unhealthyCount = results.filter(
      (r) => r.status === "unhealthy"
    ).length;
    const degradedCount = results.filter((r) => r.status === "degraded").length;
    let overall;
    if (unhealthyCount > 0) {
      overall = "unhealthy";
    } else if (degradedCount > 0) {
      overall = "degraded";
    } else {
      overall = "healthy";
    }
    return createResponse4({
      success: true,
      data: {
        overall,
        services: results,
        requestedServices: services,
        timestamp: /* @__PURE__ */ new Date()
      }
    });
  } catch (error) {
    console.error("Manual health check failed:", error);
    return createResponse4(
      {
        success: false,
        error: "Manual health check failed",
        details: error instanceof Error ? error.message : "Unknown error",
        timestamp: /* @__PURE__ */ new Date()
      },
      500
    );
  }
}
__name(onRequestPost12, "onRequestPost12");
__name2(onRequestPost12, "onRequestPost");
async function onRequestPut4(context) {
  const { request } = context;
  try {
    const body = await request.json();
    const { interval, enabled, services } = body;
    return createResponse4({
      success: true,
      data: {
        interval: interval ?? 6e4,
        // 1 minute default
        enabled: enabled ?? true,
        services: services ?? ["kv", "r2", "analytics", "durable-objects"],
        updated: /* @__PURE__ */ new Date()
      }
    });
  } catch (error) {
    console.error("Health check configuration update failed:", error);
    return createResponse4(
      {
        success: false,
        error: "Configuration update failed",
        details: error instanceof Error ? error.message : "Unknown error",
        timestamp: /* @__PURE__ */ new Date()
      },
      500
    );
  }
}
__name(onRequestPut4, "onRequestPut4");
__name2(onRequestPut4, "onRequestPut");
async function onRequestOptions11() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}
__name(onRequestOptions11, "onRequestOptions11");
__name2(onRequestOptions11, "onRequestOptions");
function createSuccessResponse18(data, message) {
  return new Response(JSON.stringify({
    success: true,
    data,
    message,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  }), {
    headers: { "Content-Type": "application/json" }
  });
}
__name(createSuccessResponse18, "createSuccessResponse18");
__name2(createSuccessResponse18, "createSuccessResponse");
function createErrorResponse18(message, details, status = 500) {
  return new Response(JSON.stringify({
    success: false,
    error: message,
    details,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  }), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
__name(createErrorResponse18, "createErrorResponse18");
__name2(createErrorResponse18, "createErrorResponse");
async function getAllLayouts(cache) {
  const layoutsData = await cache.get("grid:layouts:all");
  if (!layoutsData) {
    return getDefaultLayouts();
  }
  const stored = JSON.parse(layoutsData);
  return [...getDefaultLayouts(), ...stored];
}
__name(getAllLayouts, "getAllLayouts");
__name2(getAllLayouts, "getAllLayouts");
async function saveCustomLayouts(cache, layouts) {
  const customLayouts = layouts.filter((layout) => !layout.id.startsWith("default-"));
  await cache.put("grid:layouts:all", JSON.stringify(customLayouts));
}
__name(saveCustomLayouts, "saveCustomLayouts");
__name2(saveCustomLayouts, "saveCustomLayouts");
function getDefaultLayouts() {
  return [
    {
      id: "default-1x1",
      name: "1x1 Single View",
      rows: 1,
      cols: 1,
      cells: [
        {
          id: "cell-0-0",
          x: 0,
          y: 0,
          width: 1,
          height: 1,
          streamId: void 0,
          isActive: false,
          overlayPosition: "bottom-right"
        }
      ],
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    },
    {
      id: "default-2x2",
      name: "2x2 Quad View",
      rows: 2,
      cols: 2,
      cells: [
        {
          id: "cell-0-0",
          x: 0,
          y: 0,
          width: 1,
          height: 1,
          streamId: void 0,
          isActive: false,
          overlayPosition: "bottom-right"
        },
        {
          id: "cell-1-0",
          x: 1,
          y: 0,
          width: 1,
          height: 1,
          streamId: void 0,
          isActive: false,
          overlayPosition: "bottom-right"
        },
        {
          id: "cell-0-1",
          x: 0,
          y: 1,
          width: 1,
          height: 1,
          streamId: void 0,
          isActive: false,
          overlayPosition: "bottom-right"
        },
        {
          id: "cell-1-1",
          x: 1,
          y: 1,
          width: 1,
          height: 1,
          streamId: void 0,
          isActive: false,
          overlayPosition: "bottom-right"
        }
      ],
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    },
    {
      id: "default-3x3",
      name: "3x3 Grid View",
      rows: 3,
      cols: 3,
      cells: Array.from({ length: 9 }, (_, i) => ({
        id: `cell-${i % 3}-${Math.floor(i / 3)}`,
        x: i % 3,
        y: Math.floor(i / 3),
        width: 1,
        height: 1,
        streamId: void 0,
        isActive: false,
        overlayPosition: "bottom-right"
      })),
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  ];
}
__name(getDefaultLayouts, "getDefaultLayouts");
__name2(getDefaultLayouts, "getDefaultLayouts");
function generateLayoutId() {
  return `layout-${Date.now()}-${Math.random().toString(36).substring(2)}`;
}
__name(generateLayoutId, "generateLayoutId");
__name2(generateLayoutId, "generateLayoutId");
async function onRequestGet16(context) {
  try {
    const url = new URL(context.request.url);
    const includeDefault = url.searchParams.get("includeDefault") !== "false";
    let allLayouts = await getAllLayouts(context.env.CACHE);
    if (!includeDefault) {
      allLayouts = allLayouts.filter(
        (layout) => !layout.id.startsWith("default-")
      );
    }
    return createSuccessResponse18(allLayouts);
  } catch (error) {
    console.error("Error fetching layouts:", error);
    return createErrorResponse18("Failed to fetch layouts");
  }
}
__name(onRequestGet16, "onRequestGet16");
__name2(onRequestGet16, "onRequestGet");
async function onRequestPost13(context) {
  try {
    const body = await context.request.json();
    if (!body.name || !body.rows || !body.cols) {
      return createErrorResponse18(
        "Name, rows, and cols are required",
        null,
        400
      );
    }
    if (body.rows < 1 || body.rows > 10 || body.cols < 1 || body.cols > 10) {
      return createErrorResponse18(
        "Rows and columns must be between 1 and 10",
        null,
        400
      );
    }
    const layoutId = generateLayoutId();
    let layoutCells;
    if (body.cells && Array.isArray(body.cells)) {
      layoutCells = body.cells.map((cell) => ({
        ...cell,
        isActive: cell.isActive ?? false,
        overlayPosition: cell.overlayPosition ?? "bottom-right"
      }));
    } else {
      layoutCells = [];
      for (let y = 0; y < body.rows; y++) {
        for (let x = 0; x < body.cols; x++) {
          layoutCells.push({
            id: `cell-${x}-${y}`,
            x,
            y,
            width: 1,
            height: 1,
            streamId: void 0,
            isActive: false,
            overlayPosition: "bottom-right"
          });
        }
      }
    }
    const layout = {
      id: layoutId,
      name: body.name,
      rows: body.rows,
      cols: body.cols,
      cells: layoutCells,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const allLayouts = await getAllLayouts(context.env.CACHE);
    allLayouts.push(layout);
    await saveCustomLayouts(context.env.CACHE, allLayouts);
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["layout_created", layout.id, layout.name],
        doubles: [Date.now(), body.rows, body.cols],
        indexes: ["layouts"]
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse18(layout, "Layout created successfully");
  } catch (error) {
    console.error("Error creating layout:", error);
    return createErrorResponse18(
      "Failed to create layout",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestPost13, "onRequestPost13");
__name2(onRequestPost13, "onRequestPost");
async function onRequestDelete3(context) {
  try {
    const allLayouts = await getAllLayouts(context.env.CACHE);
    const customLayouts = allLayouts.filter((layout) => !layout.id.startsWith("default-"));
    const deletedCount = customLayouts.length;
    await context.env.CACHE.delete("grid:layouts:all");
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["layouts_bulk_deleted"],
        doubles: [Date.now(), deletedCount],
        indexes: ["layouts"]
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse18(
      { deletedCount },
      `Deleted ${deletedCount} custom layouts`
    );
  } catch (error) {
    console.error("Error deleting layouts:", error);
    return createErrorResponse18("Failed to delete layouts");
  }
}
__name(onRequestDelete3, "onRequestDelete3");
__name2(onRequestDelete3, "onRequestDelete");
function createSuccessResponse19(data, message) {
  return new Response(
    JSON.stringify({
      success: true,
      data,
      message,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      headers: { "Content-Type": "application/json" }
    }
  );
}
__name(createSuccessResponse19, "createSuccessResponse19");
__name2(createSuccessResponse19, "createSuccessResponse");
function createErrorResponse19(message, details, status = 500) {
  return new Response(
    JSON.stringify({
      success: false,
      error: message,
      details,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }),
    {
      status,
      headers: { "Content-Type": "application/json" }
    }
  );
}
__name(createErrorResponse19, "createErrorResponse19");
__name2(createErrorResponse19, "createErrorResponse");
async function getModerationStats(cache) {
  const streamsData = await cache.get("streams:all");
  const streams = streamsData ? JSON.parse(streamsData) : [];
  return {
    totalStreams: streams.length,
    liveStreams: streams.filter((s) => s.status === "live").length,
    offlineStreams: streams.filter((s) => s.status === "offline").length,
    errorStreams: streams.filter((s) => s.status === "error").length,
    totalViewers: streams.reduce(
      (sum, s) => sum + (s.viewerCount ?? 0),
      0
    ),
    streamsByType: streams.reduce((acc, s) => {
      acc[s.type] = (acc[s.type] ?? 0) + 1;
      return acc;
    }, {})
  };
}
__name(getModerationStats, "getModerationStats");
__name2(getModerationStats, "getModerationStats");
async function getRecentActivity(cache) {
  const activityData = await cache.get("moderation:activity");
  if (!activityData) {
    return [
      {
        id: "1",
        type: "stream_created",
        message: "New stream added",
        timestamp: new Date(Date.now() - 3e5).toISOString(),
        // 5 minutes ago
        user: "system"
      },
      {
        id: "2",
        type: "moderation_enabled",
        message: "Moderation system initialized",
        timestamp: new Date(Date.now() - 6e5).toISOString(),
        // 10 minutes ago
        user: "system"
      }
    ];
  }
  return JSON.parse(activityData);
}
__name(getRecentActivity, "getRecentActivity");
__name2(getRecentActivity, "getRecentActivity");
async function logActivity(cache, activity) {
  const activities = await getRecentActivity(cache);
  const newActivity = {
    id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    ...activity
  };
  activities.unshift(newActivity);
  const trimmedActivities = activities.slice(0, 50);
  await cache.put("moderation:activity", JSON.stringify(trimmedActivities));
}
__name(logActivity, "logActivity");
__name2(logActivity, "logActivity");
async function getStreamById(cache, streamId) {
  const streamsData = await cache.get("streams:all");
  if (!streamsData) {
    return null;
  }
  const streams = JSON.parse(streamsData);
  return streams.find((s) => s.id === streamId) || null;
}
__name(getStreamById, "getStreamById");
__name2(getStreamById, "getStreamById");
async function updateStreamStatus(cache, streamId, status) {
  const streamsData = await cache.get("streams:all");
  if (!streamsData) {
    return;
  }
  const streams = JSON.parse(streamsData);
  const streamIndex = streams.findIndex((s) => s.id === streamId);
  if (streamIndex !== -1) {
    streams[streamIndex].status = status;
    streams[streamIndex].updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    await cache.put("streams:all", JSON.stringify(streams));
  }
}
__name(updateStreamStatus, "updateStreamStatus");
__name2(updateStreamStatus, "updateStreamStatus");
async function removeStream(cache, streamId) {
  const streamsData = await cache.get("streams:all");
  if (!streamsData) {
    return;
  }
  const streams = JSON.parse(streamsData);
  const filteredStreams = streams.filter((s) => s.id !== streamId);
  await cache.put("streams:all", JSON.stringify(filteredStreams));
}
__name(removeStream, "removeStream");
__name2(removeStream, "removeStream");
async function onRequestGet17(context) {
  try {
    const stats = await getModerationStats(context.env.CACHE);
    const recentActivity = await getRecentActivity(context.env.CACHE);
    const streamsData = await context.env.CACHE.get("streams:all");
    const streams = streamsData ? JSON.parse(streamsData) : [];
    const enhancedStreams = streams.map((stream) => ({
      ...stream,
      moderationFlags: stream.moderationFlags || [],
      lastModerated: stream.lastModerated || null
    }));
    return createSuccessResponse19({
      stats,
      recentActivity,
      streams: enhancedStreams
    });
  } catch (error) {
    console.error("Error fetching moderation data:", error);
    return createErrorResponse19("Failed to fetch moderation data");
  }
}
__name(onRequestGet17, "onRequestGet17");
__name2(onRequestGet17, "onRequestGet");
async function onRequestPost14(context) {
  try {
    const body = await context.request.json();
    if (!body.action || !body.target) {
      return createErrorResponse19("Action and target are required", null, 400);
    }
    let result = {};
    let activityMessage = "";
    switch (body.action) {
      case "disable_stream":
        const stream = await getStreamById(context.env.CACHE, body.target);
        if (stream) {
          await updateStreamStatus(context.env.CACHE, body.target, "offline");
          result = { streamId: body.target, status: "disabled" };
          activityMessage = `Stream ${body.target} disabled`;
        } else {
          return createErrorResponse19("Stream not found", null, 404);
        }
        break;
      case "enable_stream":
        const enableStream = await getStreamById(
          context.env.CACHE,
          body.target
        );
        if (enableStream) {
          await updateStreamStatus(context.env.CACHE, body.target, "live");
          result = { streamId: body.target, status: "enabled" };
          activityMessage = `Stream ${body.target} enabled`;
        } else {
          return createErrorResponse19("Stream not found", null, 404);
        }
        break;
      case "remove_stream":
        const removeStreamData = await getStreamById(
          context.env.CACHE,
          body.target
        );
        if (removeStreamData) {
          await removeStream(context.env.CACHE, body.target);
          result = { streamId: body.target, status: "removed" };
          activityMessage = `Stream ${body.target} removed`;
        } else {
          return createErrorResponse19("Stream not found", null, 404);
        }
        break;
      case "flag_stream":
        result = {
          streamId: body.target,
          status: "flagged",
          reason: body.reason
        };
        activityMessage = `Stream ${body.target} flagged: ${body.reason}`;
        break;
      case "clear_flags":
        result = { streamId: body.target, status: "flags_cleared" };
        activityMessage = `Flags cleared for stream ${body.target}`;
        break;
      default:
        return createErrorResponse19("Unknown moderation action", null, 400);
    }
    await logActivity(context.env.CACHE, {
      type: "moderation_action",
      message: activityMessage,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      user: "moderator"
    });
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["moderation_action", body.action, body.target],
        doubles: [Date.now()],
        indexes: ["moderation"]
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse19(
      {
        action: body.action,
        target: body.target,
        reason: body.reason,
        duration: body.duration,
        result,
        moderator: "moderator"
      },
      `Moderation action completed: ${body.action}`
    );
  } catch (error) {
    console.error("Error performing moderation action:", error);
    return createErrorResponse19(
      "Moderation action failed",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestPost14, "onRequestPost14");
__name2(onRequestPost14, "onRequestPost");
function createResponse5(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(createResponse5, "createResponse5");
__name2(createResponse5, "createResponse");
function createSuccessResponse20(data) {
  return createResponse5({
    success: true,
    ...data,
    timestamp: /* @__PURE__ */ new Date()
  });
}
__name(createSuccessResponse20, "createSuccessResponse20");
__name2(createSuccessResponse20, "createSuccessResponse");
function createErrorResponse20(error, details, status = 500) {
  return createResponse5(
    {
      success: false,
      error,
      details,
      timestamp: /* @__PURE__ */ new Date()
    },
    status
  );
}
__name(createErrorResponse20, "createErrorResponse20");
__name2(createErrorResponse20, "createErrorResponse");
function generateStreamId() {
  return `stream_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
__name(generateStreamId, "generateStreamId");
__name2(generateStreamId, "generateStreamId");
function isValidStreamUrl(url, type) {
  try {
    const parsedUrl = new URL(url);
    switch (type) {
      case "hls":
        return parsedUrl.pathname.endsWith(".m3u8");
      case "dash":
        return parsedUrl.pathname.endsWith(".mpd");
      case "rtmp":
        return parsedUrl.protocol === "rtmp:";
      case "webrtc":
        return parsedUrl.protocol === "https:" || parsedUrl.protocol === "wss:";
      default:
        return false;
    }
  } catch {
    return false;
  }
}
__name(isValidStreamUrl, "isValidStreamUrl");
__name2(isValidStreamUrl, "isValidStreamUrl");
async function getAllStreams(kv) {
  try {
    const streamsList = await kv.list({ prefix: "stream:" });
    const streams = [];
    for (const key of streamsList.keys) {
      const streamData = await kv.get(key.name);
      if (streamData) {
        try {
          streams.push(JSON.parse(streamData));
        } catch (e) {
          console.error(`Failed to parse stream data for ${key.name}:`, e);
        }
      }
    }
    return streams.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  } catch (error) {
    console.error("Error fetching streams from KV:", error);
    return [];
  }
}
__name(getAllStreams, "getAllStreams");
__name2(getAllStreams, "getAllStreams");
async function saveStream(kv, stream) {
  await kv.put(`stream:${stream.id}`, JSON.stringify(stream));
}
__name(saveStream, "saveStream");
__name2(saveStream, "saveStream");
async function onRequestGet18(context) {
  const { request, env } = context;
  try {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const type = url.searchParams.get("type");
    const limit = parseInt(url.searchParams.get("limit") ?? "50");
    const offset = parseInt(url.searchParams.get("offset") ?? "0");
    let streams = await getAllStreams(env.CACHE);
    if (status) {
      streams = streams.filter((stream) => stream.status === status);
    }
    if (type) {
      streams = streams.filter((stream) => stream.type === type);
    }
    const paginatedStreams = streams.slice(offset, offset + limit);
    return createSuccessResponse20({
      data: paginatedStreams,
      pagination: {
        total: streams.length,
        limit,
        offset,
        hasNext: offset + limit < streams.length,
        hasPrev: offset > 0
      }
    });
  } catch (error) {
    console.error("Error fetching streams:", error);
    return createErrorResponse20("Failed to fetch streams");
  }
}
__name(onRequestGet18, "onRequestGet18");
__name2(onRequestGet18, "onRequestGet");
async function onRequestPost15(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    const { title, url, type, quality, thumbnail } = body;
    if (!title || !url || !type) {
      return createErrorResponse20(
        "Missing required fields: title, url, type",
        null,
        400
      );
    }
    if (!isValidStreamUrl(url, type)) {
      return createErrorResponse20(
        "Invalid stream URL for the specified type",
        null,
        400
      );
    }
    const stream = {
      id: generateStreamId(),
      title: title.trim(),
      url: url.trim(),
      type,
      status: "offline",
      quality: quality ?? "auto",
      thumbnail,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await saveStream(env.CACHE, stream);
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["stream_created", stream.type, stream.id],
        doubles: [Date.now()],
        indexes: ["streams"]
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
    }
    return createSuccessResponse20({
      data: stream,
      message: "Stream created successfully"
    });
  } catch (error) {
    console.error("Error creating stream:", error);
    if (error instanceof SyntaxError) {
      return createErrorResponse20("Invalid JSON in request body", null, 400);
    }
    return createErrorResponse20("Failed to create stream");
  }
}
__name(onRequestPost15, "onRequestPost15");
__name2(onRequestPost15, "onRequestPost");
async function onRequestOptions12() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(onRequestOptions12, "onRequestOptions12");
__name2(onRequestOptions12, "onRequestOptions");
function createResponse6(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(createResponse6, "createResponse6");
__name2(createResponse6, "createResponse");
function createSuccessResponse21(data) {
  return createResponse6({
    success: true,
    ...data,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
}
__name(createSuccessResponse21, "createSuccessResponse21");
__name2(createSuccessResponse21, "createSuccessResponse");
function createErrorResponse21(error, details, status = 500) {
  return createResponse6(
    {
      success: false,
      error,
      details,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    },
    status
  );
}
__name(createErrorResponse21, "createErrorResponse21");
__name2(createErrorResponse21, "createErrorResponse");
async function getCurrentVideoMode3(kv) {
  try {
    const storedMode = await kv.get("video-mode:current");
    if (storedMode) {
      return JSON.parse(storedMode);
    }
  } catch (error) {
    console.error("Error fetching video mode from KV:", error);
  }
  return {
    mode: "primary",
    primaryVideo: {
      streamUrl: "",
      title: "UnTelevised Live",
      autoplay: true,
      controls: true,
      muted: false
    },
    lastUpdated: (/* @__PURE__ */ new Date()).toISOString()
  };
}
__name(getCurrentVideoMode3, "getCurrentVideoMode3");
__name2(getCurrentVideoMode3, "getCurrentVideoMode");
async function saveVideoMode3(kv, mode) {
  await kv.put("video-mode:current", JSON.stringify(mode));
}
__name(saveVideoMode3, "saveVideoMode3");
__name2(saveVideoMode3, "saveVideoMode");
async function onRequestGet19(context) {
  const { env } = context;
  try {
    const currentMode = await getCurrentVideoMode3(env.CACHE);
    const transformedMode = {
      ...currentMode,
      lastUpdated: new Date(currentMode.lastUpdated)
    };
    return createSuccessResponse21({
      mode: transformedMode
    });
  } catch (error) {
    console.error("Error getting video mode:", error);
    return createErrorResponse21(
      "Failed to get video mode configuration",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
__name(onRequestGet19, "onRequestGet19");
__name2(onRequestGet19, "onRequestGet");
async function onRequestPost16(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    if (!body.mode || !["primary", "stream-wall"].includes(body.mode)) {
      return createErrorResponse21(
        'Invalid or missing mode. Must be "primary" or "stream-wall"',
        null,
        400
      );
    }
    const currentMode = await getCurrentVideoMode3(env.CACHE);
    const updatedMode = {
      ...currentMode,
      mode: body.mode,
      lastUpdated: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (body.mode === "primary" && body.primaryVideo) {
      updatedMode.primaryVideo = {
        ...currentMode.primaryVideo,
        ...body.primaryVideo
      };
    } else if (body.mode === "stream-wall" && body.streamWall) {
      updatedMode.streamWall = {
        ...currentMode.streamWall,
        ...body.streamWall
      };
    }
    await saveVideoMode3(env.CACHE, updatedMode);
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["video_mode_changed", body.mode],
        doubles: [Date.now()],
        indexes: ["video-mode"]
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
    }
    const transformedMode = {
      ...updatedMode,
      lastUpdated: new Date(updatedMode.lastUpdated)
    };
    return createSuccessResponse21({
      mode: transformedMode,
      message: "Video mode updated successfully"
    });
  } catch (error) {
    console.error("Error updating video mode:", error);
    if (error instanceof SyntaxError) {
      return createErrorResponse21("Invalid JSON in request body", null, 400);
    }
    return createErrorResponse21("Failed to update video mode configuration");
  }
}
__name(onRequestPost16, "onRequestPost16");
__name2(onRequestPost16, "onRequestPost");
async function onRequestOptions13() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}
__name(onRequestOptions13, "onRequestOptions13");
__name2(onRequestOptions13, "onRequestOptions");
var routes = [
  {
    routePath: "/api/admin/composition",
    mountPath: "/api/admin",
    method: "DELETE",
    middlewares: [],
    modules: [onRequestDelete]
  },
  {
    routePath: "/api/admin/composition",
    mountPath: "/api/admin",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet]
  },
  {
    routePath: "/api/admin/composition",
    mountPath: "/api/admin",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost]
  },
  {
    routePath: "/api/admin/primary-video",
    mountPath: "/api/admin",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet2]
  },
  {
    routePath: "/api/admin/primary-video",
    mountPath: "/api/admin",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions]
  },
  {
    routePath: "/api/admin/primary-video",
    mountPath: "/api/admin",
    method: "PATCH",
    middlewares: [],
    modules: [onRequestPatch]
  },
  {
    routePath: "/api/admin/streams",
    mountPath: "/api/admin",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet3]
  },
  {
    routePath: "/api/admin/streams",
    mountPath: "/api/admin",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost2]
  },
  {
    routePath: "/api/admin/users",
    mountPath: "/api/admin",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet4]
  },
  {
    routePath: "/api/admin/users",
    mountPath: "/api/admin",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions2]
  },
  {
    routePath: "/api/admin/video-mode",
    mountPath: "/api/admin",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet5]
  },
  {
    routePath: "/api/admin/video-mode",
    mountPath: "/api/admin",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions3]
  },
  {
    routePath: "/api/admin/video-mode",
    mountPath: "/api/admin",
    method: "PUT",
    middlewares: [],
    modules: [onRequestPut]
  },
  {
    routePath: "/api/auth/guest",
    mountPath: "/api/auth",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet6]
  },
  {
    routePath: "/api/auth/guest",
    mountPath: "/api/auth",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions4]
  },
  {
    routePath: "/api/auth/guest",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost3]
  },
  {
    routePath: "/api/auth/login",
    mountPath: "/api/auth",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions5]
  },
  {
    routePath: "/api/auth/login",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost4]
  },
  {
    routePath: "/api/auth/logout",
    mountPath: "/api/auth",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions6]
  },
  {
    routePath: "/api/auth/logout",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost5]
  },
  {
    routePath: "/api/auth/profile",
    mountPath: "/api/auth",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet7]
  },
  {
    routePath: "/api/auth/profile",
    mountPath: "/api/auth",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions7]
  },
  {
    routePath: "/api/auth/profile",
    mountPath: "/api/auth",
    method: "PUT",
    middlewares: [],
    modules: [onRequestPut2]
  },
  {
    routePath: "/api/auth/register",
    mountPath: "/api/auth",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions8]
  },
  {
    routePath: "/api/auth/register",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost6]
  },
  {
    routePath: "/api/auth/upgrade",
    mountPath: "/api/auth",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet8]
  },
  {
    routePath: "/api/auth/upgrade",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost7]
  },
  {
    routePath: "/api/chat/messages",
    mountPath: "/api/chat",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet9]
  },
  {
    routePath: "/api/chat/messages",
    mountPath: "/api/chat",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions9]
  },
  {
    routePath: "/api/chat/messages",
    mountPath: "/api/chat",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost8]
  },
  {
    routePath: "/api/chat/settings",
    mountPath: "/api/chat",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet10]
  },
  {
    routePath: "/api/chat/settings",
    mountPath: "/api/chat",
    method: "PUT",
    middlewares: [],
    modules: [onRequestPut3]
  },
  {
    routePath: "/api/chat/users",
    mountPath: "/api/chat",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet11]
  },
  {
    routePath: "/api/chat/users",
    mountPath: "/api/chat",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost9]
  },
  {
    routePath: "/api/storage/files",
    mountPath: "/api/storage",
    method: "DELETE",
    middlewares: [],
    modules: [onRequestDelete2]
  },
  {
    routePath: "/api/storage/files",
    mountPath: "/api/storage",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet12]
  },
  {
    routePath: "/api/storage/upload",
    mountPath: "/api/storage",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet13]
  },
  {
    routePath: "/api/storage/upload",
    mountPath: "/api/storage",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost10]
  },
  {
    routePath: "/api/analytics",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet14]
  },
  {
    routePath: "/api/analytics",
    mountPath: "/api",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions10]
  },
  {
    routePath: "/api/analytics",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost11]
  },
  {
    routePath: "/api/health",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet15]
  },
  {
    routePath: "/api/health",
    mountPath: "/api",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions11]
  },
  {
    routePath: "/api/health",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost12]
  },
  {
    routePath: "/api/health",
    mountPath: "/api",
    method: "PUT",
    middlewares: [],
    modules: [onRequestPut4]
  },
  {
    routePath: "/api/layouts",
    mountPath: "/api",
    method: "DELETE",
    middlewares: [],
    modules: [onRequestDelete3]
  },
  {
    routePath: "/api/layouts",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet16]
  },
  {
    routePath: "/api/layouts",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost13]
  },
  {
    routePath: "/api/moderation",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet17]
  },
  {
    routePath: "/api/moderation",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost14]
  },
  {
    routePath: "/api/streams",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet18]
  },
  {
    routePath: "/api/streams",
    mountPath: "/api",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions12]
  },
  {
    routePath: "/api/streams",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost15]
  },
  {
    routePath: "/api/video-mode",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet19]
  },
  {
    routePath: "/api/video-mode",
    mountPath: "/api",
    method: "OPTIONS",
    middlewares: [],
    modules: [onRequestOptions13]
  },
  {
    routePath: "/api/video-mode",
    mountPath: "/api",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost16]
  }
];
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
__name2(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name2(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name2(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name2(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name2(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name2(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
__name2(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
__name2(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name2(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
__name2(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
__name2(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
__name2(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
__name2(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
__name2(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
__name2(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
__name2(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");
__name2(pathToRegexp, "pathToRegexp");
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult) {
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: mountMatchResult.path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
__name2(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name2(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name2(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name2((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
var drainBody = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
__name2(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    return Response.json(error, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = pages_template_worker_default;
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
__name2(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
__name2(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");
__name2(__facade_invoke__, "__facade_invoke__");
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  static {
    __name(this, "___Facade_ScheduledController__");
  }
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  static {
    __name2(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name2(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name2(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
__name2(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name2((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name2((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
__name2(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;

// node_modules/.pnpm/wrangler@4.33.1_@cloudflare+workers-types@4.20250902.0/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default2 = drainBody2;

// node_modules/.pnpm/wrangler@4.33.1_@cloudflare+workers-types@4.20250902.0/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError2(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError2(e.cause)
  };
}
__name(reduceError2, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError2(e);
    return Response.json(error, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default2 = jsonError2;

// .wrangler/tmp/bundle-TpLcwX/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__2 = [
  middleware_ensure_req_body_drained_default2,
  middleware_miniflare3_json_error_default2
];
var middleware_insertion_facade_default2 = middleware_loader_entry_default;

// node_modules/.pnpm/wrangler@4.33.1_@cloudflare+workers-types@4.20250902.0/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__2 = [];
function __facade_register__2(...args) {
  __facade_middleware__2.push(...args.flat());
}
__name(__facade_register__2, "__facade_register__");
function __facade_invokeChain__2(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__2(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__2, "__facade_invokeChain__");
function __facade_invoke__2(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__2(request, env, ctx, dispatch, [
    ...__facade_middleware__2,
    finalMiddleware
  ]);
}
__name(__facade_invoke__2, "__facade_invoke__");

// .wrangler/tmp/bundle-TpLcwX/middleware-loader.entry.ts
var __Facade_ScheduledController__2 = class ___Facade_ScheduledController__2 {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__2)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler2(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__2(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__2(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler2, "wrapExportedHandler");
function wrapWorkerEntrypoint2(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__2(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__2(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint2, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY2;
if (typeof middleware_insertion_facade_default2 === "object") {
  WRAPPED_ENTRY2 = wrapExportedHandler2(middleware_insertion_facade_default2);
} else if (typeof middleware_insertion_facade_default2 === "function") {
  WRAPPED_ENTRY2 = wrapWorkerEntrypoint2(middleware_insertion_facade_default2);
}
var middleware_loader_entry_default2 = WRAPPED_ENTRY2;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__2 as __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default2 as default
};
//# sourceMappingURL=functionsWorker-0.00039503359791126513.js.map
