import { NextResponse } from "next/server"
import { Client } from "pg"
import jwt from "jsonwebtoken"

function getClient() {
  return new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const client = getClient()
  try {
    const { id } = await params

    const authHeader = req.headers.get("authorization")
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    let parentId: string | undefined
    try {
      const decoded = jwt.verify(
        authHeader.replace("Bearer ", ""),
        process.env.NEXTAUTH_SECRET || "jets-super-secret-key-2026"
      ) as any
      parentId = decoded.parentId
    } catch {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (!parentId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    await client.connect()

    const link = await client.query(
      `SELECT 1 FROM "ParentStudent" WHERE "parentId" = $1 AND "studentId" = $2`,
      [parentId, id]
    )
    if (link.rows.length === 0) {
      return NextResponse.json({ error: "You do not have access to this student" }, { status: 403 })
    }

    const studentResult = await client.query(
      `SELECT s.*, c.name AS "className", sc.name AS "schoolName"
       FROM "Student" s
       LEFT JOIN "Class" c ON c.id = s."classId"
       JOIN "School" sc ON sc.id = s."schoolId"
       WHERE s.id = $1`,
      [id]
    )
    const student = studentResult.rows[0]
    if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 })

    const gradesResult = await client.query(
      `SELECT * FROM "Grade" WHERE "studentId" = $1 AND published = TRUE ORDER BY term, subject`,
      [id]
    )
    const attendanceResult = await client.query(
      `SELECT * FROM "Attendance" WHERE "studentId" = $1 ORDER BY "date" DESC`,
      [id]
    )
    const announcementsResult = await client.query(
      `SELECT * FROM "Announcement" WHERE "schoolId" = $1 ORDER BY "createdAt" DESC LIMIT 5`,
      [student.schoolId]
    )

    return NextResponse.json({
      student,
      grades: gradesResult.rows,
      attendance: attendanceResult.rows,
      announcements: announcementsResult.rows
    })
  } catch (error) {
    if (error instanceof Error) console.error("Parent student error:", error.message)
    return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 })
  } finally {
    await client.end()
  }
}