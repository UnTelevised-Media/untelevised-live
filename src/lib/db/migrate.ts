import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required')
}

// Create migration client
const migrationClient = postgres(process.env.DATABASE_URL, { max: 1 })
const db = drizzle(migrationClient)

async function runMigrations() {
  console.log('Running database migrations...')
  
  try {
    await migrate(db, { migrationsFolder: './src/lib/db/migrations' })
    console.log('✅ Database migrations completed successfully')
  } catch (error) {
    console.error('❌ Migration failed:', error)
    throw error
  } finally {
    await migrationClient.end()
  }
}

// Run migrations if this file is executed directly
if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('Migration process completed')
      process.exit(0)
    })
    .catch((error) => {
      console.error('Migration process failed:', error)
      process.exit(1)
    })
}

export { runMigrations }
