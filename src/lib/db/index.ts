import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required')
}

// Create the connection
const connectionString = process.env.DATABASE_URL

// For query purposes
const queryClient = postgres(connectionString, {
  max: 1,
  idle_timeout: 20,
  max_lifetime: 60 * 30,
})

// Create the database instance
export const db = drizzle(queryClient, { schema })

// Export schema for use in other files
export * from './schema'

// Database connection health check
export async function checkDatabaseConnection() {
  try {
    await queryClient`SELECT 1`
    return { success: true, message: 'Database connection successful' }
  } catch (error) {
    console.error('Database connection failed:', error)
    return { 
      success: false, 
      message: error instanceof Error ? error.message : 'Unknown database error' 
    }
  }
}

// Close database connection (useful for cleanup)
export async function closeDatabaseConnection() {
  await queryClient.end()
}
