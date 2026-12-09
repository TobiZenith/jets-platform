import { NextResponse } from "next/server"
import { Client } from "pg"
import jwt from "jsonwebtoken"

function getClient() {
  return new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
}

const DEFAULT_BOUNDARIES = [
  { grade: "A", min: 70, max: 100, remark: "Excellent" },
  { grade: "B", min: 60, max: 69, remark: "Very Good" },
  { grade: "C", min: 50, max: 59, remark: "Good" },
  { grade: "D", min: 45, max: 49, remark: "Pass" },
  { grade: "E", min: 40, max: 44, remark: "Poor" },
  { grade: "F", min: 0, max: 39, remark: "Fail" }
]

export async function GET(req: Request) {
  const client = getClient()
  try {
    const authHeader = req.headers.get("authorization")
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    let teacherId: string | undefined
    try {
      const decoded = jwt.verify(
        authHeader.replace("Bearer ", ""),
        process.env.NEXTAUTH_SECRET || "jets-super-secret-key-2026"
      ) as any
      teacherId = decoded.teacherId
    } catch {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (!teacherId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    await client.connect()

    const teacherResult = await client.query(
      `SELECT t.id, t."firstName", t."lastName", t.email, t.subject, t."schoolId",
              s.name AS "schoolName", s.logo, s."primaryColor", s."secondaryColor", s.tagline
       FROM "Teacher" t
       LEFT JOIN "School" s ON s.id = t."schoolId"
       WHERE t.id = $1`,
      [teacherId]
    )
    if (teacherResult.rows.length === 0) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    const t = teacherResult.rows[0]

    const classResult = await client.query(
      `SELECT c.*,
        COALESCE(
          json_agg(
            json_build_object(
              'id', st.id,
              'firstName', st."firstName",
              'lastName', st."lastName",
              'studentId', st."studentId",
              'photo', st.photo
            ) ORDER BY st."firstName", st."lastName"
          ) FILTER (WHERE st.id IS NOT NULL),
          '[]'
        ) AS students
       FROM "Class" c
       LEFT JOIN "Student" st ON st."classId" = c.id
       WHERE c."teacherId" = $1
       GROUP BY c.id
       ORDER BY c.name`,
      [teacherId]
    )

    const classId = classResult.rows[0]?.id
    let subjects: any[] = []
    if (classId) {
      const subjectResult = await client.query(
        `SELECT id, name FROM "Subject" WHERE "classId" = $1 ORDER BY name`,
        [classId]
      )
      subjects = subjectResult.rows
    }

    const settingsResult = await client.query(
      `SELECT "caWeight", "examWeight", boundaries FROM "GradingSettings" WHERE "schoolId" = $1`,
      [t.schoolId]
    )
    const grading = settingsResult.rows[0] || { caWeight: 40, examWeight: 60, boundaries: DEFAULT_BOUNDARIES }

    return NextResponse.json({
      teacher: {
        id: t.id,
        firstName: t.firstName,
        lastName: t.lastName,
        email: t.email,
        subject: t.subject,
        schoolId: t.schoolId,
        schoolName: t.schoolName,
        classes: classResult.rows,
        branding: { logo: t.logo, primaryColor: t.primaryColor, secondaryColor: t.secondaryColor, tagline: t.tagline }
      },
      subjects,
      grading
    })
  } catch (error) {
    if (error instanceof Error) console.error("Teacher me error:", error.message)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  } finally {
    await client.end()
  }
}