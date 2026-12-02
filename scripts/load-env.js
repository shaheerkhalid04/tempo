import { existsSync } from 'node:fs'

// Node can read .env files itself, so no extra package is needed.
if (existsSync('.env')) process.loadEnvFile('.env')
