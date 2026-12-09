"use client"
import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import Link from "next/link"

export default function StudentProfilePage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string
  const [student, setStudent] = useState<any>(null)
  const [grades, setGrades] = useState<any[]>([])
  const [attendance, setAttendance] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState("")
  const [selectedTerm, setSelectedTerm] = useState("First Term")

  useEffect(() => {
    fetch(`/api/students/${id}/profile`)
      .then(res => res.json())
      .then(data => {
        if (data.error) setError(data.error)
        else {
          setStudent(data.student)
          setGrades(data.grades || [])
          setAttendance(data.attendance || [])
        }
        setLoading(false)
      })
      .catch(() => { setError("Could not load student"); setLoading(false) })
  }, [id])

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this student?")) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/students/${id}`, { method: "DELETE" })
      if (res.ok) router.push("/dashboard/students")
      else setDeleting(false)
    } catch { setDeleting(false) }
  }

  if (loading) return <div className="p-8 text-gray-400">Loading...</div>
  if (!student) return <div className="p-8 text-red-500">{error || "Student not found"}</div>

  const terms = ["First Term", "Second Term", "Third Term"]
  const termGrades = grades.filter(g => g.term === selectedTerm)
  const avg = termGrades.length > 0
    ? (termGrades.reduce((sum, g) => sum + (g.score || 0), 0) / termGrades.length).toFixed(1)
    : "0"

  return (
    <div className="p-4 md:p-8">
      <Link href="/dashboard/students" className="text-sm text-gray-500 hover:text-blue-600 mb-6 inline-block">Back to Students</Link>

      <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-blue-100 flex items-center justify-center text-2xl font-bold text-blue-600 flex-shrink-0">
              {student.photo ? (
                <img src={student.photo} alt={student.firstName} className="w-full h-full object-cover" />
              ) : (
                <span>{student.firstName?.[0]}{student.lastName?.[0]}</span>
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">{student.firstName} {student.lastName}</h1>
              <p className="text-gray-400 text-sm">Student ID: {student.studentId}</p>
              <p className="text-gray-400 text-sm">Class: {student.className || "No class assigned"}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Link href={`/dashboard/students/${id}/edit`}
              className="bg-yellow-500 text-white font-semibold px-4 py-2 rounded-full hover:bg-yellow-600 transition text-sm">Edit</Link>
            <button onClick={handleDelete} disabled={deleting}
              className="bg-red-500 text-white font-semibold px-4 py-2 rounded-full hover:bg-red-600 transition text-sm disabled:opacity-50">
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-50 rounded-2xl p-4 text-center">
          <p className="text-2xl font-extrabold text-blue-600">{grades.length}</p>
          <p className="text-gray-500 text-xs mt-1">Total Grades</p>
        </div>
        <div className="bg-green-50 rounded-2xl p-4 text-center">
          <p className="text-2xl font-extrabold text-green-600">{attendance.filter(a => a.status === "present").length}</p>
          <p className="text-gray-500 text-xs mt-1">Days Present</p>
        </div>
        <div className="bg-red-50 rounded-2xl p-4 text-center">
          <p className="text-2xl font-extrabold text-red-500">{attendance.filter(a => a.status === "absent").length}</p>
          <p className="text-gray-500 text-xs mt-1">Days Absent</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <h2 className="text-lg font-bold text-gray-800">Grades</h2>
            <div className="flex gap-1 flex-wrap">
              {terms.map(term => (
                <button key={term} onClick={() => setSelectedTerm(term)}
                  className={`text-xs px-3 py-1.5 rounded-full font-semibold transition ${selectedTerm === term ? "bg-yellow-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                  {term.replace(" Term", "")}
                </button>
              ))}
            </div>
          </div>
          {termGrades.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-4">No grades for {selectedTerm}</p>
          ) : (
            <>
              <div className="bg-yellow-50 rounded-xl p-3 mb-3 flex justify-between items-center">
                <span className="text-sm text-gray-600 font-medium">Average</span>
                <span className="font-extrabold text-yellow-600">{avg}%</span>
              </div>
              <div className="flex flex-col gap-2 mb-4">
                {termGrades.map((grade: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50">
                    <div>
                      <p className="font-medium text-gray-800 text-sm">{grade.subject}</p>
                      <p className="text-gray-400 text-xs">{grade.remark || ""}{grade.published ? "" : " (not published)"}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2 py-1 rounded-full bg-gray-100 text-gray-700">{grade.gradeLetter || "-"}</span>
                      <span className="text-sm font-bold text-gray-700">{grade.score != null ? Number(grade.score).toFixed(1) : "-"}%</span>
                    </div>
                  </div>
                ))}
              </div>
              <Link href={`/dashboard/report-card?studentId=${id}&term=${encodeURIComponent(selectedTerm)}`}
                className="inline-block text-xs font-bold px-4 py-2 rounded-full bg-yellow-500 text-white hover:bg-yellow-600 transition">
                View Report Card
              </Link>
            </>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Attendance</h2>
          {attendance.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-4">No attendance recorded yet</p>
          ) : (
            <div className="flex flex-col gap-2">
              {attendance.slice(0, 10).map((record: any, i: number) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50">
                  <p className="text-gray-600 text-sm">{new Date(record.date).toLocaleDateString()}</p>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full capitalize ${
                    record.status === "present" ? "bg-green-50 text-green-600" :
                    record.status === "late" ? "bg-yellow-50 text-yellow-600" : "bg-red-50 text-red-600"}`}>
                    {record.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}