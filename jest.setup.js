import '@testing-library/jest-dom'

// Mock environment variables for tests
process.env.CLOUDFLARE_ACCOUNT_ID = 'test-account-id'
process.env.R2_ACCESS_KEY_ID = 'test-access-key'
process.env.R2_SECRET_ACCESS_KEY = 'test-secret-key'
process.env.R2_BUCKET_NAME = 'test-bucket'
process.env.R2_ENDPOINT = 'https://test-account-id.r2.cloudflarestorage.com'

// Mock global KV for tests
global.__mockKV = new Map()

// Mock fetch for tests
global.fetch = jest.fn()

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}

// Mock WebSocket for tests
global.WebSocket = jest.fn(() => ({
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  send: jest.fn(),
  close: jest.fn(),
  readyState: 1,
}))

// Mock performance API
global.performance = {
  ...performance,
  now: jest.fn(() => Date.now()),
}

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks()
  global.__mockKV.clear()
})
