"use client"
import { useState, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"

function ReportCardContent() {
  const searchParams = useSearchParams()
  const studentId = searchParams.get("studentId")
  const term = searchParams.get("term")
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!studentId || !term) { setError("Missing student or term"); setLoading(false); return }
    fetch(`/api/grades/report-card?studentId=${studentId}&term=${encodeURIComponent(term)}`)
      .then(r => r.json())
      .then(d => { if (d.error) setError(d.error); else setData(d); setLoading(false) })
      .catch(() => { setError("Something went wrong"); setLoading(false) })
  }, [studentId, term])

  if (loading) return <div className="p-8 text-center text-gray-400">Loading report card...</div>
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>
  if (!data) return null

  const { student, grades, settings, totalStudents, avg } = data
  const primary = student.primaryColor || "#f59e0b"
  const hasDraft = grades.some((g: any) => !g.published)
  const keep = { WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" } as React.CSSProperties

  return (
    <div className="bg-gray-100 p-4 md:p-8">
      <style>{`@media print { nav, aside, .fixed { display: none !important; } body { background: white !important; } }`}</style>
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-4 print:hidden">
          <Link href="/dashboard/grades" className="text-sm text-gray-500 hover:text-blue-600">Back to Grades</Link>
          <button onClick={() => window.print()}
            className="text-white font-bold px-6 py-2.5 rounded-full text-sm"
            style={{ backgroundColor: primary }}>
            Print / Save PDF
          </button>
        </div>

        {hasDraft && (
          <div className="print:hidden bg-yellow-50 border border-yellow-200 text-yellow-700 rounded-xl px-4 py-3 text-sm mb-4">
            Some of these results are not published yet. Parents cannot see them until you publish them from the Results tab.
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm p-8 print:shadow-none print:rounded-none">
          <div className="text-center pb-6 mb-6" style={{ borderBottom: `2px solid ${primary}` }}>
            {student.schoolLogo && (
              <img src={student.schoolLogo} alt={student.schoolName} className="h-20 w-auto mx-auto mb-3 object-contain" />
            )}
            <h1 className="text-2xl font-extrabold text-gray-900">{student.schoolName}</h1>
            {student.schoolTagline && <p className="text-gray-400 text-xs italic">{student.schoolTagline}</p>}
            <p className="text-gray-500 text-sm">{student.schoolAddress}</p>
            {(student.schoolPhone || student.schoolEmail) && (
              <p className="text-gray-400 text-xs mt-1">{[student.schoolPhone, student.schoolEmail].filter(Boolean).join(" | ")}</p>
            )}
            <div className="mt-3 inline-block rounded-full px-6 py-1.5" style={{ backgroundColor: primary + "20", ...keep }}>
              <p className="font-bold text-sm" style={{ color: primary }}>Student Report Card - {data.term}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6 bg-gray-50 rounded-xl p-4" style={keep}>
            <div><p className="text-xs text-gray-400 uppercase font-semibold">Student Name</p><p className="font-bold text-gray-800">{student.firstName} {student.lastName}</p></div>
            <div><p className="text-xs text-gray-400 uppercase font-semibold">Student ID</p><p className="font-bold text-gray-800">{student.studentId}</p></div>
            <div><p className="text-xs text-gray-400 uppercase font-semibold">Class</p><p className="font-bold text-gray-800">{student.className || "-"}</p></div>
            <div><p className="text-xs text-gray-400 uppercase font-semibold">Term</p><p className="font-bold text-gray-800">{data.term}</p></div>
            <div><p className="text-xs text-gray-400 uppercase font-semibold">Average</p><p className="font-bold text-gray-800">{avg}%</p></div>
            <div><p className="text-xs text-gray-400 uppercase font-semibold">No. in Class</p><p className="font-bold text-gray-800">{totalStudents}</p></div>
          </div>

          {grades.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8">No results entered for this term yet</p>
          ) : (
            <table className="w-full mb-6">
              <thead>
                <tr className="text-white" style={{ backgroundColor: primary, ...keep }}>
                  <th className="text-left px-4 py-3 text-sm font-bold">Subject</th>
                  <th className="text-center px-4 py-3 text-sm font-bold">CA ({settings.caWeight})</th>
                  <th className="text-center px-4 py-3 text-sm font-bold">Exam ({settings.examWeight})</th>
                  <th className="text-center px-4 py-3 text-sm font-bold">Total</th>
                  <th className="text-center px-4 py-3 text-sm font-bold">Grade</th>
                  <th className="text-left px-4 py-3 text-sm font-bold">Remark</th>
                </tr>
              </thead>
              <tbody>
                {grades.map((g: any, i: number) => (
                  <tr key={i} className={i % 2 === 0 ? "bg-gray-50" : "bg-white"} style={keep}>
                    <td className="px-4 py-3 text-sm font-medium text-gray-800">{g.subject}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-600">{g.caScore ?? "-"}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-600">{g.examScore ?? "-"}</td>
                    <td className="px-4 py-3 text-sm text-center font-bold text-gray-800">{g.score != null ? Number(g.score).toFixed(1) : "-"}</td>
                    <td className="px-4 py-3 text-sm text-center font-extrabold text-gray-800">{g.gradeLetter ?? "-"}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{g.remark ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ backgroundColor: primary + "15", ...keep }}>
                  <td className="px-4 py-3 text-sm font-bold text-gray-800" colSpan={3}>Overall Average</td>
                  <td className="px-4 py-3 text-sm font-extrabold text-center" style={{ color: primary }}>{avg}%</td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          )}

          {settings.boundaries?.length > 0 && (
            <div className="bg-gray-50 rounded-xl p-4 mb-6" style={keep}>
              <p className="text-xs font-bold text-gray-500 uppercase mb-2">Grade Key</p>
              <div className="flex flex-wrap gap-2">
                {settings.boundaries.map((b: any, i: number) => (
                  <span key={i} className="text-xs bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-gray-700">
                    <strong>{b.grade}</strong>: {b.min}-{b.max} ({b.remark})
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-8 mt-8 pt-6 border-t border-gray-100">
            <div className="text-center"><div className="border-b border-gray-300 mb-2 h-10"></div><p className="text-xs text-gray-400">Class Teacher's Signature</p></div>
            <div className="text-center"><div className="border-b border-gray-300 mb-2 h-10"></div><p className="text-xs text-gray-400">Principal's Signature</p></div>
          </div>
          <p className="text-center mt-6 text-xs text-gray-300">Powered by JETS School Management Platform</p>
        </div>
      </div>
    </div>
  )
}

export default function ReportCardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-400">Loading...</div>}>
      <ReportCardContent />
    </Suspense>
  )
}