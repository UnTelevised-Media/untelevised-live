#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up UnTelevised Live Database...\n');

// Check if .env.local exists
const envPath = path.join(process.cwd(), '.env.local');
if (!fs.existsSync(envPath)) {
  console.error('❌ .env.local file not found!');
  console.log('Please create .env.local with the required environment variables.');
  process.exit(1);
}

// Load environment variables
require('dotenv').config({ path: envPath });

// Check required environment variables
const requiredEnvVars = [
  'DATABASE_URL',
  'NEXT_PUBLIC_STACK_PROJECT_ID',
  'STACK_SECRET_SERVER_KEY',
  'NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY'
];

const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
if (missingVars.length > 0) {
  console.error('❌ Missing required environment variables:');
  missingVars.forEach(varName => console.log(`   - ${varName}`));
  process.exit(1);
}

console.log('✅ Environment variables validated');

try {
  // Generate migrations
  console.log('📝 Generating database migrations...');
  execSync('pnpm drizzle-kit generate', { stdio: 'inherit' });
  console.log('✅ Migrations generated');

  // Run migrations
  console.log('🔄 Running database migrations...');
  execSync('node src/lib/db/migrate.js', { stdio: 'inherit' });
  console.log('✅ Database migrations completed');

  console.log('\n🎉 Database setup completed successfully!');
  console.log('\nNext steps:');
  console.log('1. Start the development server: pnpm dev');
  console.log('2. Start the WebSocket server for chat (if needed)');
  console.log('3. Visit http://localhost:3000 to test the application');
  
} catch (error) {
  console.error('❌ Setup failed:', error.message);
  console.log('\nTroubleshooting:');
  console.log('1. Ensure your DATABASE_URL is correct and accessible');
  console.log('2. Check that all environment variables are properly set');
  console.log('3. Verify your Stack Auth credentials are valid');
  process.exit(1);
}
