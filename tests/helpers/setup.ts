import { config } from 'dotenv'
import path from 'node:path'

// Load test environment variables before integration tests run.
// Falls back to .env if .env.test does not exist.
config({ path: path.resolve(process.cwd(), '.env.test') })
config({ path: path.resolve(process.cwd(), '.env'), override: false })
