/**
 * Seed script: populates schedule_slots with one week of recurring programming.
 * Each row has a day_of_week (0=Sun … 6=Sat), start_hour, and end_hour.
 * The schedule repeats every week automatically — no date math needed.
 *
 * Run with:  npx tsx scripts/seed-schedule.ts
 */

import { readFileSync } from "fs";
import { join } from "path";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/types";

// ─── Load .env.local ─────────────────────────────────────────────────────────
function loadEnvLocal() {
  try {
    const content = readFileSync(join(process.cwd(), ".env.local"), "utf-8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    console.error("Could not read .env.local — make sure you run from the project root");
    process.exit(1);
  }
}
loadEnvLocal();

// ─── Supabase admin client ────────────────────────────────────────────────────
const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

// ─── Types ────────────────────────────────────────────────────────────────────
type BroadcastType =
  | "live-stream" | "vod-replay" | "documentary" | "news"
  | "radio" | "community-event" | "special-event" | "off-air";

type SlotTemplate = {
  title: string;
  description?: string;
  broadcast_type: BroadcastType;
  start_hour: number;  // 0–23
  end_hour: number;    // 1–24  (24 = midnight / end-of-day)
  tags?: string[];
};

// ─── Weekly schedule templates ────────────────────────────────────────────────
// Keys are day-of-week: 0=Sunday … 6=Saturday
const WEEK_TEMPLATES: Record<number, SlotTemplate[]> = {
  0: [ // Sunday
    { title: "Overnight Radio",        broadcast_type: "radio",           start_hour: 0,  end_hour: 6,  description: "Continuous music and ambient programming" },
    { title: "Morning Briefing",       broadcast_type: "news",            start_hour: 6,  end_hour: 8,  description: "Current events and daily news" },
    { title: "Documentary Marathon",   broadcast_type: "documentary",     start_hour: 8,  end_hour: 13, description: "Feature-length documentary programming" },
    { title: "Community Roundtable",   broadcast_type: "community-event", start_hour: 13, end_hour: 16, description: "Open forum community discussion" },
    { title: "Live: Sunday Stream",    broadcast_type: "live-stream",     start_hour: 16, end_hour: 20, description: "Weekly Sunday live broadcast" },
    { title: "Evening Radio",          broadcast_type: "radio",           start_hour: 20, end_hour: 24 },
  ],
  1: [ // Monday
    { title: "Overnight Radio",        broadcast_type: "radio",           start_hour: 0,  end_hour: 6 },
    { title: "Morning Briefing",       broadcast_type: "news",            start_hour: 6,  end_hour: 8 },
    { title: "Monday Catch-Up",        broadcast_type: "news",            start_hour: 8,  end_hour: 10, description: "Monday news roundup" },
    { title: "VOD: Best of Last Week", broadcast_type: "vod-replay",      start_hour: 10, end_hour: 13 },
    { title: "Midday Radio",           broadcast_type: "radio",           start_hour: 13, end_hour: 15 },
    { title: "Live: Monday Edition",   broadcast_type: "live-stream",     start_hour: 15, end_hour: 19, description: "Kicking off the week live" },
    { title: "Community Q&A",          broadcast_type: "community-event", start_hour: 19, end_hour: 21, description: "Weekly community questions" },
    { title: "Late Night Radio",       broadcast_type: "radio",           start_hour: 21, end_hour: 24 },
  ],
  2: [ // Tuesday
    { title: "Overnight Radio",          broadcast_type: "radio",           start_hour: 0,  end_hour: 6 },
    { title: "Morning Briefing",         broadcast_type: "news",            start_hour: 6,  end_hour: 8 },
    { title: "Deep Dive Documentary",    broadcast_type: "documentary",     start_hour: 8,  end_hour: 11, description: "In-depth documentary programming" },
    { title: "Midday Radio",             broadcast_type: "radio",           start_hour: 11, end_hour: 13 },
    { title: "Live: Tuesday Show",       broadcast_type: "live-stream",     start_hour: 13, end_hour: 17, description: "Tuesday live broadcast" },
    { title: "VOD: Top Clips",           broadcast_type: "vod-replay",      start_hour: 17, end_hour: 19 },
    { title: "Tuesday Community Night",  broadcast_type: "special-event",   start_hour: 19, end_hour: 21, description: "Weekly special community event" },
    { title: "Late Night Radio",         broadcast_type: "radio",           start_hour: 21, end_hour: 24 },
  ],
  3: [ // Wednesday
    { title: "Overnight Radio",        broadcast_type: "radio",           start_hour: 0,  end_hour: 6 },
    { title: "Morning Briefing",       broadcast_type: "news",            start_hour: 6,  end_hour: 8 },
    { title: "Midweek News",           broadcast_type: "news",            start_hour: 8,  end_hour: 10, description: "Midweek news update" },
    { title: "Mid-Week Documentary",   broadcast_type: "documentary",     start_hour: 10, end_hour: 13 },
    { title: "Midday Radio",           broadcast_type: "radio",           start_hour: 13, end_hour: 15 },
    { title: "Live: Hump Day Stream",  broadcast_type: "live-stream",     start_hour: 15, end_hour: 19, description: "Wednesday live broadcast" },
    { title: "Evening Radio",          broadcast_type: "radio",           start_hour: 19, end_hour: 24 },
  ],
  4: [ // Thursday
    { title: "Overnight Radio",            broadcast_type: "radio",           start_hour: 0,  end_hour: 6 },
    { title: "Morning Briefing",           broadcast_type: "news",            start_hour: 6,  end_hour: 8 },
    { title: "VOD Replay Block",           broadcast_type: "vod-replay",      start_hour: 8,  end_hour: 11 },
    { title: "Midday Radio",               broadcast_type: "radio",           start_hour: 11, end_hour: 13 },
    { title: "Live: Thursday Throwdown",   broadcast_type: "live-stream",     start_hour: 13, end_hour: 17, description: "Thursday live broadcast" },
    { title: "Thursday Talks",             broadcast_type: "community-event", start_hour: 17, end_hour: 19, description: "Community panels and discussions" },
    { title: "Weekly Wrap Preview",        broadcast_type: "news",            start_hour: 19, end_hour: 21 },
    { title: "Late Night Radio",           broadcast_type: "radio",           start_hour: 21, end_hour: 24 },
  ],
  5: [ // Friday
    { title: "Overnight Radio",                broadcast_type: "radio",           start_hour: 0,  end_hour: 6 },
    { title: "Morning Briefing",               broadcast_type: "news",            start_hour: 6,  end_hour: 8 },
    { title: "Friday News Roundup",            broadcast_type: "news",            start_hour: 8,  end_hour: 10, description: "End-of-week news summary" },
    { title: "Friday Documentary",             broadcast_type: "documentary",     start_hour: 10, end_hour: 12 },
    { title: "Midday Radio",                   broadcast_type: "radio",           start_hour: 12, end_hour: 14 },
    { title: "Live: Friday Night Livestream",  broadcast_type: "live-stream",     start_hour: 14, end_hour: 20, description: "Extended Friday evening broadcast", tags: ["extended", "featured"] },
    { title: "Friday Night Community",         broadcast_type: "special-event",   start_hour: 20, end_hour: 22, description: "End-of-week community celebration" },
    { title: "Late Night Radio",               broadcast_type: "radio",           start_hour: 22, end_hour: 24 },
  ],
  6: [ // Saturday
    { title: "Overnight Radio",            broadcast_type: "radio",           start_hour: 0,  end_hour: 6 },
    { title: "Morning Briefing",           broadcast_type: "news",            start_hour: 6,  end_hour: 8 },
    { title: "Weekend Documentary Block",  broadcast_type: "documentary",     start_hour: 8,  end_hour: 12 },
    { title: "Saturday Radio",             broadcast_type: "radio",           start_hour: 12, end_hour: 14 },
    { title: "Live: Saturday Edition",     broadcast_type: "live-stream",     start_hour: 14, end_hour: 18, description: "Saturday live broadcast" },
    { title: "Saturday Community Event",   broadcast_type: "community-event", start_hour: 18, end_hour: 20, description: "Weekly community gathering" },
    { title: "Late Night Radio",           broadcast_type: "radio",           start_hour: 20, end_hour: 24 },
  ],
};

// ─── Build insert rows ────────────────────────────────────────────────────────
function buildSlots(): Database["public"]["Tables"]["schedule_slots"]["Insert"][] {
  const rows: Database["public"]["Tables"]["schedule_slots"]["Insert"][] = [];
  for (const [dow, templates] of Object.entries(WEEK_TEMPLATES)) {
    for (const tmpl of templates) {
      rows.push({
        title:          tmpl.title,
        description:    tmpl.description ?? null,
        broadcast_type: tmpl.broadcast_type,
        day_of_week:    parseInt(dow, 10),
        start_hour:     tmpl.start_hour,
        end_hour:       tmpl.end_hour,
        tags:           tmpl.tags ?? null,
        is_active:      true,
      });
    }
  }
  return rows;
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  const slots = buildSlots();
  console.log(`Built ${slots.length} recurring slots (7 days)`);

  // Clear all existing slots before re-seeding
  const { error: deleteError } = await supabase
    .from("schedule_slots")
    .delete()
    .gte("day_of_week", 0); // matches all rows

  if (deleteError) {
    console.error("Failed to clear existing slots:", deleteError.message);
    process.exit(1);
  }

  // Insert in batches of 100
  const BATCH = 100;
  for (let i = 0; i < slots.length; i += BATCH) {
    const batch = slots.slice(i, i + BATCH);
    const { error } = await supabase.from("schedule_slots").insert(batch);
    if (error) {
      console.error(`Batch ${Math.floor(i / BATCH) + 1} failed:`, error.message);
      process.exit(1);
    }
    console.log(`  Inserted slots ${i + 1}–${Math.min(i + BATCH, slots.length)}`);
  }

  console.log(`\nSchedule seeded — ${slots.length} recurring slots ready.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
