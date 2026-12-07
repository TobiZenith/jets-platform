import { NextResponse } from "next/server"
import { Client } from "pg"

function getClient() {
  return new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
}

export async function GET(req: Request) {
  const client = getClient()
  try {
    const { searchParams } = new URL(req.url)
    const schoolId = searchParams.get("schoolId")
    const schoolCode = searchParams.get("schoolCode")
    if (!schoolId && !schoolCode) return NextResponse.json({ error: "schoolId or schoolCode required" }, { status: 400 })
    await client.connect()
    const result = schoolId
      ? await client.query(`SELECT name, logo, "primaryColor", "secondaryColor", tagline, address FROM "School" WHERE id = $1`, [schoolId])
      : await client.query(`SELECT name, logo, "primaryColor", "secondaryColor", tagline, address FROM "School" WHERE code = $1`, [schoolCode])
    return NextResponse.json(result.rows[0] || {})
  } catch (error) {
    if (error instanceof Error) console.error("School branding error:", error.message)
    return NextResponse.json({ error: "Failed to fetch branding" }, { status: 500 })
  } finally {
    await client.end()
  }
}