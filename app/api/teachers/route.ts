import { NextResponse } from "next/server"
import { Client } from "pg"
import { getServerSession } from "next-auth"
import { authOptions } from "../auth/[...nextauth]/route"
import crypto from "crypto"

function getClient() {
  return new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
}

async function getSchoolId(client: Client): Promise<string | null> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) return null
  const result = await client.query(`SELECT "schoolId" FROM "User" WHERE email = $1`, [session.user.email])
  return result.rows[0]?.schoolId || null
}

export async function GET() {
  const client = getClient()
  try {
    await client.connect()
    const schoolId = await getSchoolId(client)
    if (!schoolId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const result = await client.query(
      `SELECT t.id, t."firstName", t."lastName", t.email, t.subject, t."createdAt",
        (t.password IS NOT NULL) AS "hasPassword",
        (SELECT string_agg(c.name, ', ') FROM "Class" c WHERE c."teacherId" = t.id) AS "className"
       FROM "Teacher" t
       WHERE t."schoolId" = $1
       ORDER BY t."firstName", t."lastName"`,
      [schoolId]
    )
    return NextResponse.json(result.rows)
  } catch (error) {
    if (error instanceof Error) console.error("Teachers GET error:", error.message)
    return NextResponse.json({ error: "Failed to fetch teachers" }, { status: 500 })
  } finally {
    await client.end()
  }
}

export async function POST(req: Request) {
  const client = getClient()
  try {
    const body = await req.json()
    const firstName = (body.firstName || "").trim()
    const lastName = (body.lastName || "").trim()
    const email = (body.email || "").trim().toLowerCase()
    const subject = (body.subject || "").trim()
    if (!firstName || !lastName || !email || !subject) {
      return NextResponse.json({ error: "Please fill in all fields" }, { status: 400 })
    }
    await client.connect()
    const schoolId = await getSchoolId(client)
    if (!schoolId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const id = crypto.randomUUID()
    const result = await client.query(
      `INSERT INTO "Teacher" (id, "firstName", "lastName", email, subject, "schoolId", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, NOW()) RETURNING id, "firstName", "lastName", email, subject`,
      [id, firstName, lastName, email, subject, schoolId]
    )
    return NextResponse.json(result.rows[0], { status: 201 })
  } catch (error: any) {
    if (error?.code === "23505") {
      return NextResponse.json({ error: "A teacher with this email already exists" }, { status: 400 })
    }
    if (error instanceof Error) console.error("Teachers POST error:", error.message)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  } finally {
    await client.end()
  }
}

export async function DELETE(req: Request) {
  const client = getClient()
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get("id")
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 })
    await client.connect()
    const schoolId = await getSchoolId(client)
    if (!schoolId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const owned = await client.query(`SELECT id FROM "Teacher" WHERE id = $1 AND "schoolId" = $2`, [id, schoolId])
    if (owned.rows.length === 0) return NextResponse.json({ error: "Teacher not found" }, { status: 404 })
    await client.query(`UPDATE "Class" SET "teacherId" = NULL WHERE "teacherId" = $1`, [id])
    await client.query(`DELETE FROM "Teacher" WHERE id = $1`, [id])
    return NextResponse.json({ success: true })
  } catch (error: any) {
    if (error?.code === "23503") {
      return NextResponse.json({ error: "This teacher is still used in the timetable. Remove those entries first." }, { status: 400 })
    }
    if (error instanceof Error) console.error("Teachers DELETE error:", error.message)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  } finally {
    await client.end()
  }
}