/**
 * Cloudflare Pages Function for Chat Filters API
 * Handles GET /api/chat/filters, POST /api/chat/filters, PUT /api/chat/filters/:id, DELETE /api/chat/filters/:id
 */

import {
  createSuccessResponse,
  createErrorResponse,
} from "../../lib/response-helpers";
import { authenticate, requirePermission } from "../../lib/auth-middleware";

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface ChatFilter {
  id: string;
  type: "word" | "regex" | "link" | "spam";
  pattern: string;
  action: "delete" | "timeout" | "warn" | "flag";
  severity: "low" | "medium" | "high";
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  duration?: number;
  reason?: string;
}

interface CreateFilterRequest {
  type: "word" | "regex" | "link" | "spam";
  pattern: string;
  action: "delete" | "timeout" | "warn" | "flag";
  severity: "low" | "medium" | "high";
  isActive?: boolean;
}

interface UpdateFilterRequest {
  pattern?: string;
  action?: "delete" | "timeout" | "warn" | "flag";
  severity?: "low" | "medium" | "high";
  isActive?: boolean;
  duration?: number;
  reason?: string;
}

// Helper functions
async function generateFilterId(): Promise<string> {
  return `filter_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

async function getAllFilters(cache: KVNamespace): Promise<ChatFilter[]> {
  const filtersData = await cache.get("chat:filters");
  return filtersData ? JSON.parse(filtersData) : [];
}

async function saveFilters(
  cache: KVNamespace,
  filters: ChatFilter[]
): Promise<void> {
  await cache.put("chat:filters", JSON.stringify(filters));
}

async function getFilterById(
  cache: KVNamespace,
  filterId: string
): Promise<ChatFilter | null> {
  const filters = await getAllFilters(cache);
  return filters.find((f) => f.id === filterId) ?? null;
}

function validatePattern(
  type: string,
  pattern: string
): { valid: boolean; error?: string } {
  if (!pattern || pattern.trim().length === 0) {
    return { valid: false, error: "Pattern cannot be empty" };
  }

  switch (type) {
    case "regex":
      try {
        new RegExp(pattern);
        return { valid: true };
      } catch (error) {
        return { valid: false, error: "Invalid regex pattern" };
      }

    case "word":
      if (pattern.length < 2) {
        return {
          valid: false,
          error: "Word pattern must be at least 2 characters",
        };
      }
      return { valid: true };

    case "link":
      // For link filters, pattern could be a domain or URL pattern
      return { valid: true };

    case "spam":
      // Spam patterns are usually regex or keyword based
      return { valid: true };

    default:
      return { valid: false, error: "Invalid filter type" };
  }
}

// GET /api/chat/filters - Get all chat filters
export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    // Authenticate and check permissions
    const authResult = await requirePermission("chat.filter.manage")(
      context.request,
      context.env
    );

    if (!authResult.success) {
      return authResult.response;
    }

    const filters = await getAllFilters(context.env.CACHE);

    return createSuccessResponse({
      filters,
      count: filters.length,
      activeCount: filters.filter((f) => f.isActive).length,
    });
  } catch (error) {
    console.error("Error fetching chat filters:", error);
    return createErrorResponse("Failed to fetch chat filters");
  }
}

// POST /api/chat/filters - Create a new chat filter
export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    // Authenticate and check permissions
    const authResult = await requirePermission("chat.filter.manage")(
      context.request,
      context.env
    );

    if (!authResult.success) {
      return authResult.response;
    }

    const { user } = authResult.auth;
    const body = (await context.request.json()) as CreateFilterRequest;

    // Validate request
    if (!body.type || !body.pattern || !body.action || !body.severity) {
      return createErrorResponse(
        "Missing required fields: type, pattern, action, severity",
        null,
        400
      );
    }

    // Validate pattern
    const patternValidation = validatePattern(body.type, body.pattern);
    if (!patternValidation.valid) {
      return createErrorResponse(
        patternValidation.error ?? "Invalid pattern",
        null,
        400
      );
    }

    // Check for duplicate patterns
    const existingFilters = await getAllFilters(context.env.CACHE);
    const duplicateFilter = existingFilters.find(
      (f) =>
        f.pattern.toLowerCase() === body.pattern.toLowerCase() &&
        f.type === body.type
    );

    if (duplicateFilter) {
      return createErrorResponse(
        "A filter with this pattern already exists",
        { existingFilterId: duplicateFilter.id },
        409
      );
    }

    // Create new filter
    const newFilter: ChatFilter = {
      id: await generateFilterId(),
      type: body.type,
      pattern: body.pattern.trim(),
      action: body.action,
      severity: body.severity,
      isActive: body.isActive ?? true,
      createdBy: user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Save filter
    existingFilters.push(newFilter);
    await saveFilters(context.env.CACHE, existingFilters);

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["chat_filter_created", body.type, body.action],
        doubles: [Date.now()],
        indexes: ["moderation", "filters"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(newFilter, "Chat filter created successfully");
  } catch (error) {
    console.error("Error creating chat filter:", error);
    return createErrorResponse("Failed to create chat filter");
  }
}

// PUT /api/chat/filters/:id - Update a chat filter
export async function onRequestPut(context: {
  request: Request;
  env: Env;
  params: { id: string };
}): Promise<Response> {
  try {
    // Authenticate and check permissions
    const authResult = await requirePermission("chat.filter.manage")(
      context.request,
      context.env
    );

    if (!authResult.success) {
      return authResult.response;
    }

    const filterId = context.params.id;
    const body = (await context.request.json()) as UpdateFilterRequest;

    // Get existing filters
    const filters = await getAllFilters(context.env.CACHE);
    const filterIndex = filters.findIndex((f) => f.id === filterId);

    if (filterIndex === -1) {
      return createErrorResponse("Filter not found", null, 404);
    }

    const existingFilter = filters[filterIndex];
    if (!existingFilter) {
      return createErrorResponse("Filter not found", {}, 404);
    }

    // Validate pattern if provided
    if (body.pattern) {
      const patternValidation = validatePattern(
        existingFilter.type,
        body.pattern
      );
      if (!patternValidation.valid) {
        return createErrorResponse(
          patternValidation.error ?? "Invalid pattern",
          null,
          400
        );
      }

      // Check for duplicate patterns (excluding current filter)
      const duplicateFilter = filters.find(
        (f) =>
          f.id !== filterId &&
          f.pattern.toLowerCase() === body.pattern!.toLowerCase() &&
          f.type === existingFilter.type
      );

      if (duplicateFilter) {
        return createErrorResponse(
          "A filter with this pattern already exists",
          { existingFilterId: duplicateFilter.id },
          409
        );
      }
    }

    // Update filter
    const updatedFilter: ChatFilter = {
      id: existingFilter.id,
      type: existingFilter.type,
      pattern: body.pattern?.trim() ?? existingFilter.pattern,
      action: body.action ?? existingFilter.action,
      severity: body.severity ?? existingFilter.severity,
      isActive: body.isActive ?? existingFilter.isActive,
      createdBy: existingFilter.createdBy,
      createdAt: existingFilter.createdAt,
      updatedAt: new Date().toISOString(),
      duration: body.duration ?? (existingFilter as any).duration,
      reason: body.reason ?? (existingFilter as any).reason ?? "",
    };

    filters[filterIndex] = updatedFilter;
    await saveFilters(context.env.CACHE, filters);

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: [
          "chat_filter_updated",
          updatedFilter.type,
          updatedFilter.action,
        ],
        doubles: [Date.now()],
        indexes: ["moderation", "filters"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(
      updatedFilter,
      "Chat filter updated successfully"
    );
  } catch (error) {
    console.error("Error updating chat filter:", error);
    return createErrorResponse("Failed to update chat filter");
  }
}

// DELETE /api/chat/filters/:id - Delete a chat filter
export async function onRequestDelete(context: {
  request: Request;
  env: Env;
  params: { id: string };
}): Promise<Response> {
  try {
    // Authenticate and check permissions
    const authResult = await requirePermission("chat.filter.manage")(
      context.request,
      context.env
    );

    if (!authResult.success) {
      return authResult.response;
    }

    const filterId = context.params.id;

    // Get existing filters
    const filters = await getAllFilters(context.env.CACHE);
    const filterIndex = filters.findIndex((f) => f.id === filterId);

    if (filterIndex === -1) {
      return createErrorResponse("Filter not found", null, 404);
    }

    const deletedFilter = filters[filterIndex];
    if (!deletedFilter) {
      return createErrorResponse("Filter not found", {}, 404);
    }

    filters.splice(filterIndex, 1);
    await saveFilters(context.env.CACHE, filters);

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: [
          "chat_filter_deleted",
          deletedFilter.type,
          deletedFilter.action,
        ],
        doubles: [Date.now()],
        indexes: ["moderation", "filters"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(
      { id: filterId },
      "Chat filter deleted successfully"
    );
  } catch (error) {
    console.error("Error deleting chat filter:", error);
    return createErrorResponse("Failed to delete chat filter");
  }
}
