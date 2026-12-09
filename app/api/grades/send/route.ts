import { NextResponse } from "next/server"
import { Client } from "pg"
import { getServerSession } from "next-auth"
import { authOptions } from "../../auth/[...nextauth]/route"
import nodemailer from "nodemailer"

function getClient() {
  return new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
}

function esc(v: any) {
  return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

export async function POST(req: Request) {
  const client = getClient()
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const { classId, term } = await req.json()
    if (!classId || !term) return NextResponse.json({ error: "classId and term are required" }, { status: 400 })

    await client.connect()
    const userResult = await client.query(`SELECT "schoolId" FROM "User" WHERE email = $1`, [session.user.email])
    const schoolId = userResult.rows[0]?.schoolId
    if (!schoolId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const classResult = await client.query(`SELECT * FROM "Class" WHERE id = $1 AND "schoolId" = $2`, [classId, schoolId])
    if (classResult.rows.length === 0) return NextResponse.json({ error: "Class not found" }, { status: 404 })
    const cls = classResult.rows[0]

    const schoolResult = await client.query(
      `SELECT name, logo, "primaryColor", "secondaryColor", tagline, address, phone, email FROM "School" WHERE id = $1`,
      [schoolId]
    )
    const school = schoolResult.rows[0] || {}
    const primary = school.primaryColor || "#f59e0b"
    const secondary = school.secondaryColor || "#1e40af"

    const studentsResult = await client.query(
      `SELECT DISTINCT s.* FROM "Student" s
       JOIN "Grade" g ON g."studentId" = s.id
       WHERE s."classId" = $1 AND g.term = $2 AND g.published = TRUE`,
      [classId, term]
    )
    const students = studentsResult.rows
    if (students.length === 0) return NextResponse.json({ error: "No published results found for this class and term" }, { status: 400 })

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    })

    const header = `
      <div style="background:${secondary};padding:20px;text-align:center;border-radius:12px 12px 0 0;">
        ${school.logo ? `<img src="${esc(school.logo)}" alt="" style="height:64px;max-width:200px;object-fit:contain;background:#ffffff;border-radius:10px;padding:4px;margin-bottom:8px;" /><br/>` : ""}
        <span style="color:#ffffff;font-size:20px;font-weight:bold;">${esc(school.name)}</span>
        ${school.tagline ? `<br/><span style="color:#ffffff;opacity:0.8;font-size:12px;">${esc(school.tagline)}</span>` : ""}
      </div>`

    const footerBits = [school.address, school.phone, school.email].filter(Boolean).map(esc).join(" | ")

    let sent = 0
    for (const student of students) {
      const gradesResult = await client.query(
        `SELECT * FROM "Grade" WHERE "studentId" = $1 AND term = $2 AND published = TRUE ORDER BY subject`,
        [student.id, term]
      )
      const grades = gradesResult.rows
      if (grades.length === 0) continue

      const parentsResult = await client.query(
        `SELECT p.* FROM "Parent" p JOIN "ParentStudent" ps ON ps."parentId" = p.id WHERE ps."studentId" = $1`,
        [student.id]
      )
      const parents = parentsResult.rows
      if (parents.length === 0) continue

      const avg = (grades.reduce((sum, g) => sum + (g.score || 0), 0) / grades.length).toFixed(1)
      const rows = grades.map(g => `<tr>
        <td style="padding:8px 12px;border-bottom:1px solid #f3f4f6;">${esc(g.subject)}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f3f4f6;">${esc(g.caScore ?? "-")}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f3f4f6;">${esc(g.examScore ?? "-")}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f3f4f6;font-weight:bold;">${g.score != null ? Number(g.score).toFixed(1) : "-"}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f3f4f6;font-weight:bold;color:${primary};">${esc(g.gradeLetter ?? "-")}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f3f4f6;">${esc(g.remark ?? "-")}</td>
      </tr>`).join("")

      const th = `padding:10px 12px;text-align:left;font-size:12px;color:#6b7280;text-transform:uppercase;`
      const html = `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #eee;border-radius:12px;">
          ${header}
          <div style="padding:20px;">
            <p>Dear Parent/Guardian,</p>
            <p>Here are the <strong>${esc(term)}</strong> results for <strong>${esc(student.firstName)} ${esc(student.lastName)}</strong> in <strong>${esc(cls.name)}</strong>:</p>
            <table style="width:100%;border-collapse:collapse;margin:16px 0;">
              <thead><tr style="background:#f9fafb;">
                <th style="${th}">Subject</th><th style="${th}">CA</th><th style="${th}">Exam</th>
                <th style="${th}">Total</th><th style="${th}">Grade</th><th style="${th}">Remark</th>
              </tr></thead>
              <tbody>${rows}</tbody>
            </table>
            <p style="font-weight:bold;color:${primary};">Average: ${avg}%</p>
            <p style="color:#6b7280;font-size:13px;">If you have any questions, please contact the school directly.</p>
            <hr style="border:none;border-top:1px solid #eee;margin:20px 0;" />
            <p style="color:#999;font-size:12px;text-align:center;">${footerBits}</p>
            <p style="color:#bbb;font-size:11px;text-align:center;">Powered by JETS School Management Platform</p>
          </div>
        </div>`

      for (const parent of parents) {
        await transporter.sendMail({
          from: `"${String(school.name || "School").replace(/"/g, "")}" <${process.env.EMAIL_USER}>`,
          replyTo: school.email || undefined,
          to: parent.email,
          subject: `${term} Result for ${student.firstName} ${student.lastName} - ${cls.name}`,
          html
        })
        sent++
      }
    }
    return NextResponse.json({ success: true, sent })
  } catch (error) {
    if (error instanceof Error) console.error("Send grades error:", error.message)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  } finally {
    await client.end()
  }
}