import { NextResponse } from "next/server"
import { Client } from "pg"
import { getServerSession } from "next-auth"
import { authOptions } from "../../../auth/[...nextauth]/route"

function getClient() {
  return new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const client = getClient()
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    await client.connect()
    const userResult = await client.query(`SELECT "schoolId" FROM "User" WHERE email = $1`, [session.user.email])
    const schoolId = userResult.rows[0]?.schoolId
    if (!schoolId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const studentResult = await client.query(
      `SELECT s.*, c.name AS "className" FROM "Student" s
       LEFT JOIN "Class" c ON c.id = s."classId"
       WHERE s.id = $1 AND s."schoolId" = $2`,
      [id, schoolId]
    )
    if (studentResult.rows.length === 0) return NextResponse.json({ error: "Student not found" }, { status: 404 })

    const gradesResult = await client.query(`SELECT * FROM "Grade" WHERE "studentId" = $1 ORDER BY term, subject`, [id])
    const attendanceResult = await client.query(`SELECT * FROM "Attendance" WHERE "studentId" = $1 ORDER BY "date" DESC`, [id])

    return NextResponse.json({
      student: studentResult.rows[0],
      grades: gradesResult.rows,
      attendance: attendanceResult.rows
    })
  } catch (error) {
    if (error instanceof Error) console.error("Student profile error:", error.message)
    return NextResponse.json({ error: "Failed to load student" }, { status: 500 })
  } finally {
    await client.end()
  }
}