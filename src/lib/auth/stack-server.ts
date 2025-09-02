import { StackServerApp } from '@stackframe/stack'

if (!process.env.NEXT_PUBLIC_STACK_PROJECT_ID) {
  throw new Error('NEXT_PUBLIC_STACK_PROJECT_ID environment variable is required')
}

if (!process.env.STACK_SECRET_SERVER_KEY) {
  throw new Error('STACK_SECRET_SERVER_KEY environment variable is required')
}

export const stackServerApp = new StackServerApp({
  projectId: process.env.NEXT_PUBLIC_STACK_PROJECT_ID,
  secretServerKey: process.env.STACK_SECRET_SERVER_KEY,
  baseUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
})

// Export the server app for use in API routes and server components
export default stackServerApp
