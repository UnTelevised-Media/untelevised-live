#!/usr/bin/env node

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

// Load environment variables from .env.local
require("dotenv").config({ path: ".env.local" });

if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL environment variable is required");
  console.error("Make sure .env.local file exists with DATABASE_URL");
  process.exit(1);
}

console.log("🔄 Running database migrations...");
console.log(
  "📍 Database URL:",
  process.env.DATABASE_URL.substring(0, 50) + "..."
);

try {
  // Run Drizzle migrations with environment variables
  execSync("npx drizzle-kit push", {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: process.env.DATABASE_URL,
    },
  });

  console.log("✅ Database migrations completed successfully!");
} catch (error) {
  console.error("❌ Migration failed:", error.message);
  process.exit(1);
}
