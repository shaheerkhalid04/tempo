// Local development server. On Vercel, api/index.js is used directly instead.
import './load-env.js'
import app from '../api/index.js'
import { getDb } from '../api/_lib/db.js'

const port = Number(process.env.API_PORT) || 3001

await getDb() // create local.db and its tables at startup
app.listen(port, (err) => {
  if (err) throw err
  console.log(`API ready on http://localhost:${port}`)
})
