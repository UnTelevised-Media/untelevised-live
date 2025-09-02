#!/usr/bin/env node

const { Client } = require('pg');
const fs = require('fs');

// Read environment variables from .env.local
function loadEnvFile() {
  try {
    const envContent = fs.readFileSync('.env.local', 'utf8');
    const lines = envContent.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=');
        if (key && valueParts.length > 0) {
          const value = valueParts.join('=').replace(/^['"]|['"]$/g, '');
          process.env[key] = value;
        }
      }
    }
  } catch (error) {
    console.error('❌ Could not read .env.local file:', error.message);
    process.exit(1);
  }
}

async function createChatTable() {
  loadEnvFile();
  
  if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL not found in .env.local');
    process.exit(1);
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('🔄 Connecting to database...');
    await client.connect();
    
    console.log('🔄 Creating chat_messages table...');
    
    // Read and execute the SQL file
    const sql = fs.readFileSync('create-chat-table.sql', 'utf8');
    await client.query(sql);
    
    console.log('✅ Chat table created successfully!');
    
  } catch (error) {
    console.error('❌ Failed to create chat table:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

createChatTable();
