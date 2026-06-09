/**
 * Cloudflare Pages catch-all function — RSC segment handler.
 *
 * Next.js static export generates RSC payload files with .txt extensions
 * (e.g. dist/schedule/__next.schedule.txt) but the client requests them
 * without the extension (GET /schedule/__next.schedule).
 *
 * The fixed segments (_tree, _head, _index, _full) are handled as static
 * files by the fix-rsc-segments.js post-build script. This function handles
 * the route-specific segments (__next.[route], __next.[route].__PAGE__) which
 * can't be created as extension-less static files due to same-named directories.
 *
 * Non-RSC requests fall through to ASSETS (static file serving).
 *
 * Invoked only for paths matched by _routes.json include patterns.
 */

interface Env {
  ASSETS: Fetcher;
}

export async function onRequest({
  request,
  env,
}: {
  request: Request;
  env: Env;
  params: Record<string, string | string[]>;
}) {
  const url = new URL(request.url);
  const segments = url.pathname.split("/");
  const last = segments[segments.length - 1] ?? "";

  if (last.startsWith("__next.")) {
    const afterNext = last.slice("__next.".length); // e.g. "schedule" or "schedule.__PAGE__"
    const dotIdx = afterNext.indexOf(".");

    let txtPath: string;
    if (dotIdx === -1) {
      // Simple segment: __next.schedule → __next.schedule.txt
      txtPath = url.pathname + ".txt";
    } else {
      // Nested segment: __next.schedule.__PAGE__ → __next.schedule/__PAGE__.txt
      const seg  = afterNext.slice(0, dotIdx);      // "schedule"
      const rest = afterNext.slice(dotIdx + 1);     // "__PAGE__"
      const dir  = segments.slice(0, -1).join("/"); // "/schedule"
      txtPath = `${dir}/__next.${seg}/${rest}.txt`;
    }

    const txtUrl = new URL(txtPath, url.origin);
    try {
      const res = await env.ASSETS.fetch(new Request(txtUrl.toString()));
      if (res.ok) {
        const headers = new Headers(res.headers);
        headers.set("Content-Type", "text/x-component");
        headers.set("Cache-Control", "no-store, must-revalidate");
        headers.delete("Content-Disposition");
        return new Response(res.body, { status: 200, headers });
      }
    } catch {
      // fall through to 404
    }

    return new Response(null, { status: 404 });
  }

  // Not an RSC request — serve from static assets
  return env.ASSETS.fetch(request);
}
