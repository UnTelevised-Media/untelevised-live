/**
 * Scheduled Cloudflare Worker — Chat Message Cleanup
 * Runs nightly at midnight CST (06:00 UTC) via cron trigger.
 * Prunes any chat messages older than 7 days from every room stored in KV.
 */

interface Env {
  CACHE: KVNamespace;
}

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

interface ChatMessage {
  id: string;
  timestamp: string;
  [key: string]: unknown;
}

async function pruneRoom(kv: KVNamespace, key: string): Promise<number> {
  const raw = await kv.get(key);
  if (!raw) return 0;

  const messages: ChatMessage[] = JSON.parse(raw);
  const cutoff = Date.now() - ONE_WEEK_MS;
  const kept = messages.filter((m) => new Date(m.timestamp).getTime() > cutoff);
  const pruned = messages.length - kept.length;

  if (pruned > 0) {
    await kv.put(key, JSON.stringify(kept));
  }

  return pruned;
}

export default {
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(
      (async () => {
        let cursor: string | undefined;
        let totalPruned = 0;
        let roomsProcessed = 0;

        do {
          const result = await env.CACHE.list({
            prefix: "chat:",
            cursor,
            limit: 100,
          });

          for (const key of result.keys) {
            // Only process message lists, not session or other keys
            if (!key.name.endsWith(":messages")) continue;

            const pruned = await pruneRoom(env.CACHE, key.name);
            totalPruned += pruned;
            roomsProcessed++;
          }

          cursor = result.list_complete ? undefined : result.cursor;
        } while (cursor);

        console.log(
          `Chat cleanup complete: ${totalPruned} messages pruned across ${roomsProcessed} rooms.`
        );
      })()
    );
  },
};
