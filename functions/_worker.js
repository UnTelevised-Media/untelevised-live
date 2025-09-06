// Cloudflare Pages Functions Worker
// This handles dynamic routes and API endpoints for the Next.js app

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    
    // Handle API routes
    if (url.pathname.startsWith('/api/')) {
      // For now, return a simple response
      // In a full implementation, you'd route to your Next.js API handlers
      return new Response(JSON.stringify({ 
        message: 'API endpoint not yet implemented',
        path: url.pathname 
      }), {
        headers: { 'Content-Type': 'application/json' },
        status: 501
      });
    }
    
    // For all other routes, serve static files
    // This will be handled by Cloudflare Pages automatically
    return env.ASSETS.fetch(request);
  }
};
