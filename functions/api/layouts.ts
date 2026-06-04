/**
 * Cloudflare Pages Function for Layouts API
 * Handles GET /api/layouts, POST /api/layouts, DELETE /api/layouts
 */

interface Env {
  DB: D1Database;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface GridCell {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  streamId?: string;
  isActive: boolean;
  overlayPosition: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}

interface GridLayout {
  id: string;
  name: string;
  rows: number;
  cols: number;
  cells: GridCell[];
  createdAt?: string;
  updatedAt?: string;
}

interface DbGridLayout {
  id: string;
  name: string;
  rows: number;
  cols: number;
  cells: string; // JSON
  created_at: string;
  updated_at: string;
}

// Helper functions
function createSuccessResponse(data: any, message?: string) {
  return new Response(JSON.stringify({
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  }), {
    headers: { "Content-Type": "application/json" },
  });
}

function createErrorResponse(message: string, details?: any, status = 500) {
  return new Response(JSON.stringify({
    success: false,
    error: message,
    details,
    timestamp: new Date().toISOString(),
  }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function rowToLayout(row: DbGridLayout): GridLayout {
  return {
    id: row.id,
    name: row.name,
    rows: row.rows,
    cols: row.cols,
    cells: JSON.parse(row.cells),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getDefaultLayouts(): GridLayout[] {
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
          streamId: undefined,
          isActive: false,
          overlayPosition: "bottom-right",
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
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
          streamId: undefined,
          isActive: false,
          overlayPosition: "bottom-right",
        },
        {
          id: "cell-1-0",
          x: 1,
          y: 0,
          width: 1,
          height: 1,
          streamId: undefined,
          isActive: false,
          overlayPosition: "bottom-right",
        },
        {
          id: "cell-0-1",
          x: 0,
          y: 1,
          width: 1,
          height: 1,
          streamId: undefined,
          isActive: false,
          overlayPosition: "bottom-right",
        },
        {
          id: "cell-1-1",
          x: 1,
          y: 1,
          width: 1,
          height: 1,
          streamId: undefined,
          isActive: false,
          overlayPosition: "bottom-right",
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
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
        streamId: undefined,
        isActive: false,
        overlayPosition: "bottom-right" as const,
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

function generateLayoutId(): string {
  return `layout-${Date.now()}-${Math.random().toString(36).substring(2)}`;
}

// GET /api/layouts - Get all layouts
export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    const url = new URL(context.request.url);
    const includeDefault = url.searchParams.get("includeDefault") !== "false";

    const result = await context.env.DB
      .prepare("SELECT * FROM grid_layouts ORDER BY created_at ASC")
      .all<DbGridLayout>();

    const customLayouts = (result.results ?? []).map(rowToLayout);
    const allLayouts = includeDefault
      ? [...getDefaultLayouts(), ...customLayouts]
      : customLayouts;

    return createSuccessResponse(allLayouts);
  } catch (error) {
    console.error("Error fetching layouts:", error);
    return createErrorResponse("Failed to fetch layouts");
  }
}

// POST /api/layouts - Create a new layout
export async function onRequestPost(context: { request: Request; env: Env }) {
  try {
    const body = await context.request.json() as {
      name: string;
      rows: number;
      cols: number;
      cells?: GridCell[];
    };

    if (!body.name || !body.rows || !body.cols) {
      return createErrorResponse(
        "Name, rows, and cols are required",
        null,
        400
      );
    }

    // Validate dimensions
    if (body.rows < 1 || body.rows > 10 || body.cols < 1 || body.cols > 10) {
      return createErrorResponse(
        "Rows and columns must be between 1 and 10",
        null,
        400
      );
    }

    // Generate cells if not provided
    let layoutCells: GridCell[];
    if (body.cells && Array.isArray(body.cells)) {
      layoutCells = body.cells.map((cell) => ({
        ...cell,
        isActive: cell.isActive ?? false,
        overlayPosition: cell.overlayPosition ?? "bottom-right",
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
            streamId: undefined,
            isActive: false,
            overlayPosition: "bottom-right",
          });
        }
      }
    }

    const now = new Date().toISOString();
    const layout: GridLayout = {
      id: generateLayoutId(),
      name: body.name,
      rows: body.rows,
      cols: body.cols,
      cells: layoutCells,
      createdAt: now,
      updatedAt: now,
    };

    await context.env.DB.prepare(`
      INSERT INTO grid_layouts (id, name, rows, cols, cells, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).bind(
      layout.id,
      layout.name,
      layout.rows,
      layout.cols,
      JSON.stringify(layout.cells),
      layout.createdAt,
      layout.updatedAt
    ).run();

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["layout_created", layout.id, layout.name],
        doubles: [Date.now(), body.rows, body.cols],
        indexes: ["layouts"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(layout, "Layout created successfully");
  } catch (error) {
    console.error("Error creating layout:", error);
    return createErrorResponse(
      "Failed to create layout",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// DELETE /api/layouts - Delete all custom layouts
export async function onRequestDelete(context: { env: Env }) {
  try {
    const countResult = await context.env.DB
      .prepare("SELECT COUNT(*) as total FROM grid_layouts")
      .first<{ total: number }>();

    const deletedCount = countResult?.total ?? 0;

    await context.env.DB.prepare("DELETE FROM grid_layouts").run();

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["layouts_bulk_deleted"],
        doubles: [Date.now(), deletedCount],
        indexes: ["layouts"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(
      { deletedCount },
      `Deleted ${deletedCount} custom layouts`
    );
  } catch (error) {
    console.error("Error deleting layouts:", error);
    return createErrorResponse("Failed to delete layouts");
  }
}
