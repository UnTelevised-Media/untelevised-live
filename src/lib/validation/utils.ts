import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

/**
 * Validates request body against a Zod schema
 * @param request - Next.js request object
 * @param schema - Zod schema to validate against
 * @returns Parsed and validated data or error response
 */
export async function validateRequestBody<T>(
  request: NextRequest,
  schema: z.ZodSchema<T>
): Promise<{ data: T } | { error: NextResponse }> {
  try {
    const body = await request.json();
    const data = schema.parse(body);
    return { data };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        error: NextResponse.json(
          {
            success: false,
            error: "Validation failed",
            details: error.errors.map((err) => ({
              field: err.path.join("."),
              message: err.message,
            })),
            timestamp: new Date().toISOString(),
          },
          { status: 400 }
        ),
      };
    }

    return {
      error: NextResponse.json(
        {
          success: false,
          error: "Invalid JSON in request body",
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      ),
    };
  }
}

/**
 * Validates query parameters against a Zod schema
 * @param request - Next.js request object
 * @param schema - Zod schema to validate against
 * @returns Parsed and validated data or error response
 */
export function validateQueryParams<T>(
  request: NextRequest,
  schema: z.ZodSchema<T>
): { data: T } | { error: NextResponse } {
  try {
    const url = new URL(request.url);
    const params = Object.fromEntries(url.searchParams.entries());
    const data = schema.parse(params);
    return { data };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        error: NextResponse.json(
          {
            success: false,
            error: "Invalid query parameters",
            details: error.errors.map((err) => ({
              field: err.path.join("."),
              message: err.message,
            })),
            timestamp: new Date().toISOString(),
          },
          { status: 400 }
        ),
      };
    }

    return {
      error: NextResponse.json(
        {
          success: false,
          error: "Invalid query parameters",
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      ),
    };
  }
}

/**
 * Validates path parameters against a Zod schema
 * @param params - Path parameters object
 * @param schema - Zod schema to validate against
 * @returns Parsed and validated data or error response
 */
export function validatePathParams<T>(
  params: Record<string, string | string[]>,
  schema: z.ZodSchema<T>
): { data: T } | { error: NextResponse } {
  try {
    const data = schema.parse(params);
    return { data };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        error: NextResponse.json(
          {
            success: false,
            error: "Invalid path parameters",
            details: error.errors.map((err) => ({
              field: err.path.join("."),
              message: err.message,
            })),
            timestamp: new Date().toISOString(),
          },
          { status: 400 }
        ),
      };
    }

    return {
      error: NextResponse.json(
        {
          success: false,
          error: "Invalid path parameters",
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      ),
    };
  }
}

/**
 * Creates a standardized success response
 */
export function createSuccessResponse<T>(
  data: T,
  message?: string,
  status: number = 200
): NextResponse {
  return NextResponse.json(
    {
      success: true,
      data,
      message,
      timestamp: new Date().toISOString(),
    },
    { status }
  );
}

/**
 * Creates a standardized error response
 */
export function createErrorResponse(
  error: string,
  details?: unknown,
  status: number = 500
): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error,
      details,
      timestamp: new Date().toISOString(),
    },
    { status }
  );
}

// Type guards for API responses
export function isApiResponse(data: unknown): data is { success: boolean } {
  return typeof data === "object" && data !== null && "success" in data;
}

export function isSuccessResponse<T>(
  data: unknown
): data is { success: true; data?: T; [key: string]: unknown } {
  return isApiResponse(data) && data.success === true;
}

export function isErrorResponse(
  data: unknown
): data is { success: false; error: string; details?: string } {
  return isApiResponse(data) && data.success === false && "error" in data;
}

/**
 * Type-safe response validation for API clients
 */
export function validateApiResponse<T>(
  data: unknown,
  schema: z.ZodSchema<T>
): T {
  return schema.parse(data);
}
