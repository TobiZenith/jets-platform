const { Client } = require('pg');
const c = new Client({
  connectionString: 'postgresql://neondb_owner:npg_4XG6qVpIOcEs@ep-autumn-pond-aigfy3z5-pooler.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require'
});

c.connect().then(() => c.query(`
  ALTER TABLE "School"
  ADD COLUMN IF NOT EXISTS logo TEXT,
  ADD COLUMN IF NOT EXISTS "primaryColor" TEXT DEFAULT '#f59e0b',
  ADD COLUMN IF NOT EXISTS "secondaryColor" TEXT DEFAULT '#1e40af',
  ADD COLUMN IF NOT EXISTS "tagline" TEXT,
  ADD COLUMN IF NOT EXISTS "website" TEXT,
  ADD COLUMN IF NOT EXISTS "phone" TEXT,
  ADD COLUMN IF NOT EXISTS "email" TEXT
`)).then(() => { console.log("Done!"); c.end(); })
.catch(e => { console.error(e.message); c.end(); });