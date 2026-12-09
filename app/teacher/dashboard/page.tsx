"use client"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const TERMS = ["First Term", "Second Term", "Third Term"]

export default function TeacherDashboard() {
  const router = useRouter()
  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`

  const [teacher, setTeacher] = useState<any>(null)
  const [loadError, setLoadError] = useState("")
  const [activeTab, setActiveTab] = useState("students")
  const [students, setStudents] = useState<any[]>([])
  const [subjects, setSubjects] = useState<any[]>([])
  const [grading, setGrading] = useState<any>({ caWeight: 40, examWeight: 60, boundaries: [] })

  const [showAddStudent, setShowAddStudent] = useState(false)
  const [addError, setAddError] = useState("")
  const [addSuccess, setAddSuccess] = useState("")
  const [adding, setAdding] = useState(false)
  const [studentForm, setStudentForm] = useState({ firstName: "", lastName: "", studentId: "" })

  const [currentMonth, setCurrentMonth] = useState(today.getMonth())
  const [currentYear, setCurrentYear] = useState(today.getFullYear())
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [attendance, setAttendance] = useState<Record<string, string>>({})
  const [markedDates, setMarkedDates] = useState<string[]>([])
  const [loadingAttendance, setLoadingAttendance] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [isPastDate, setIsPastDate] = useState(false)

  const [selectedTerm, setSelectedTerm] = useState("")
  const [selectedStudent, setSelectedStudent] = useState("")
  const [grades, setGrades] = useState<any[]>([])
  const [scores, setScores] = useState<Record<string, { ca: string; exam: string }>>({})
  const [savingGrades, setSavingGrades] = useState(false)
  const [gradeMsg, setGradeMsg] = useState("")

  const classId = teacher?.classes?.[0]?.id
  const caMax = grading.caWeight || 40
  const examMax = grading.examWeight || 60
  const primary = teacher?.branding?.primaryColor || "#22c55e"
  const secondary = teacher?.branding?.secondaryColor || "#1e40af"

  const authHeaders = (): Record<string, string> => ({
    Authorization: `Bearer ${localStorage.getItem("teacherToken")}`
  })

  const loadTeacher = async () => {
    const token = localStorage.getItem("teacherToken")
    if (!token) { router.push("/teacher/login"); return }
    try {
      const res = await fetch("/api/teacher/me", { headers: authHeaders() })
      if (res.status === 401) {
        localStorage.removeItem("teacherToken")
        localStorage.removeItem("teacherData")
        router.push("/teacher/login")
        return
      }
      const data = await res.json()
      if (!res.ok) { setLoadError(data.error || "Could not load your class"); return }
      setTeacher(data.teacher)
      setStudents(data.teacher.classes?.[0]?.students || [])
      setSubjects(data.subjects || [])
      if (data.grading) setGrading(data.grading)
      localStorage.setItem("teacherData", JSON.stringify(data.teacher))
    } catch {
      const cached = localStorage.getItem("teacherData")
      if (cached) {
        const parsed = JSON.parse(cached)
        setTeacher(parsed)
        setStudents(parsed.classes?.[0]?.students || [])
      } else {
        setLoadError("Could not connect. Check your internet and refresh the page.")
      }
    }
  }

  useEffect(() => { loadTeacher() }, [])

  useEffect(() => {
    if (!teacher || !classId) return
    const month = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`
    fetch(`/api/attendance/marked-dates?month=${month}`, { headers: authHeaders() })
      .then(res => res.json())
      .then(data => setMarkedDates(Array.isArray(data) ? data : []))
      .catch(() => {})
  }, [currentMonth, currentYear, teacher])

  useEffect(() => {
    if (!teacher || !selectedDate || !classId) return
    setLoadingAttendance(true)
    fetch(`/api/attendance/by-date?date=${selectedDate}&classId=${classId}`)
      .then(res => res.json())
      .then(data => {
        const existing: Record<string, string> = {}
        if (Array.isArray(data)) data.forEach((s: any) => { if (s.status) existing[s.id] = s.status })
        setAttendance(existing)
        setLoadingAttendance(false)
      })
      .catch(() => setLoadingAttendance(false))
  }, [selectedDate, teacher])

  const fetchGrades = () => {
    if (!classId || !selectedTerm) { setGrades([]); return }
    fetch(`/api/grades?classId=${classId}&term=${encodeURIComponent(selectedTerm)}`, { headers: authHeaders() })
      .then(res => res.json())
      .then(data => setGrades(Array.isArray(data) ? data : []))
      .catch(() => {})
  }

  useEffect(() => {
    if (teacher && activeTab === "grades") fetchGrades()
  }, [teacher, activeTab, selectedTerm])

  useEffect(() => {
    if (!selectedStudent || !selectedTerm) { setScores({}); return }
    const mine = grades.filter(g => g.studentId === selectedStudent)
    const next: Record<string, { ca: string; exam: string }> = {}
    subjects.forEach(s => {
      const ex = mine.find(g => g.subject === s.name)
      next[s.id] = {
        ca: ex?.caScore != null ? String(ex.caScore) : "",
        exam: ex?.examScore != null ? String(ex.examScore) : ""
      }
    })
    setScores(next)
  }, [selectedStudent, selectedTerm, grades, subjects])

  const gradeFor = (total: number) => {
    const sorted = [...(grading.boundaries || [])].sort((a: any, b: any) => b.min - a.min)
    return sorted.find((b: any) => total >= b.min) || null
  }

  const handleLogout = () => {
    localStorage.removeItem("teacherToken")
    localStorage.removeItem("teacherData")
    router.push("/teacher/login")
  }

  const handleAddStudent = async () => {
    setAddError("")
    if (!studentForm.firstName || !studentForm.lastName || !studentForm.studentId) {
      setAddError("Please fill in all fields"); return
    }
    if (!classId) { setAddError("You have no class assigned yet"); return }
    setAdding(true)
    try {
      const res = await fetch("/api/teacher/students", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ ...studentForm, classId, schoolId: teacher.schoolId })
      })
      const data = await res.json()
      if (!res.ok) { setAddError(data.error || "Something went wrong") }
      else {
        setStudentForm({ firstName: "", lastName: "", studentId: "" })
        setShowAddStudent(false)
        setAddSuccess("Student added successfully!")
        setTimeout(() => setAddSuccess(""), 3000)
        await loadTeacher()
      }
    } catch { setAddError("Something went wrong") }
    finally { setAdding(false) }
  }

  const handleDateClick = (day: number) => {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    setSelectedDate(dateStr)
    setIsPastDate(new Date(dateStr) < new Date(todayStr))
    setAttendance({})
    setSaved(false)
  }

  const markAll = (status: string) => {
    const next: Record<string, string> = {}
    students.forEach(s => { next[s.id] = status })
    setAttendance(next)
  }

  const saveAttendance = async () => {
    if (!selectedDate) return
    setSaving(true)
    try {
      const records = students.map(s => ({ studentId: s.id, status: attendance[s.id] || "absent" }))
      const res = await fetch("/api/attendance/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ records, date: selectedDate })
      })
      if (res.ok) {
        setSaved(true)
        if (!markedDates.includes(selectedDate)) setMarkedDates(prev => [...prev, selectedDate])
        setTimeout(() => setSaved(false), 3000)
      }
    } catch {} finally { setSaving(false) }
  }

  const handleSaveGrades = async () => {
    setGradeMsg("")
    if (!selectedTerm || !selectedStudent) { setGradeMsg("Please select a term and a student"); return }
    const toSave = subjects.filter(s => scores[s.id] && (scores[s.id].ca !== "" || scores[s.id].exam !== ""))
    if (toSave.length === 0) { setGradeMsg("Enter at least one score"); return }
    for (const s of toSave) {
      const ca = parseFloat(scores[s.id].ca || "0")
      const exam = parseFloat(scores[s.id].exam || "0")
      if (isNaN(ca) || isNaN(exam) || ca < 0 || exam < 0) { setGradeMsg(`${s.name}: enter valid numbers`); return }
      if (ca > caMax) { setGradeMsg(`${s.name}: CA cannot be more than ${caMax}`); return }
      if (exam > examMax) { setGradeMsg(`${s.name}: Exam cannot be more than ${examMax}`); return }
    }
    setSavingGrades(true)
    try {
      for (const s of toSave) {
        const res = await fetch("/api/grades", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({
            studentId: selectedStudent,
            subject: s.name,
            caScore: parseFloat(scores[s.id].ca || "0"),
            examScore: parseFloat(scores[s.id].exam || "0"),
            term: selectedTerm
          })
        })
        if (!res.ok) {
          const d = await res.json()
          setGradeMsg(d.error || `Could not save ${s.name}`)
          setSavingGrades(false)
          return
        }
      }
      setGradeMsg("Scores saved successfully!")
      fetchGrades()
      setTimeout(() => setGradeMsg(""), 3000)
    } catch { setGradeMsg("Something went wrong") }
    finally { setSavingGrades(false) }
  }

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
  const firstDay = new Date(currentYear, currentMonth, 1).getDay()

  if (loadError) return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center">
        <p className="text-red-500 mb-4">{loadError}</p>
        <button onClick={handleLogout} className="text-sm text-blue-600 hover:underline">Back to login</button>
      </div>
    </div>
  )
  if (!teacher) return <div className="min-h-screen flex items-center justify-center"><div className="text-gray-400">Loading...</div></div>

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="text-white px-6 py-4 flex items-center justify-between sticky top-0 z-50 shadow-sm" style={{ backgroundColor: secondary }}>
        <div className="flex items-center gap-3">
          {teacher.branding?.logo ? (
            <img src={teacher.branding.logo} alt={teacher.schoolName} className="h-9 w-9 rounded-lg object-contain bg-white p-0.5" />
          ) : (
            <div className="h-9 w-9 rounded-lg bg-white bg-opacity-20 flex items-center justify-center">&#127979;</div>
          )}
          <p className="font-bold text-sm">{teacher.schoolName}</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm hidden md:block">Welcome, {teacher.firstName}!</span>
          <button onClick={handleLogout} className="text-sm bg-white bg-opacity-20 hover:bg-opacity-30 px-4 py-2 rounded-full font-semibold">Logout</button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto p-4 md:p-8">
        <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
          <h1 className="text-xl font-bold text-gray-800">{teacher.firstName} {teacher.lastName}</h1>
          <p className="text-gray-500 text-sm">{teacher.subject} Teacher</p>
          <p className="text-gray-400 text-sm">Class: {teacher.classes?.[0]?.name || "No class assigned yet"}</p>
          <div className="grid grid-cols-3 gap-4 mt-4">
            <div className="bg-green-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-green-600">{students.length}</p>
              <p className="text-xs text-gray-500 mt-1">Students</p>
            </div>
            <div className="bg-blue-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-blue-600">{subjects.length}</p>
              <p className="text-xs text-gray-500 mt-1">Subjects</p>
            </div>
            <div className="bg-purple-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-purple-600">{selectedTerm ? grades.length : "-"}</p>
              <p className="text-xs text-gray-500 mt-1">Grades (selected term)</p>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mb-6 bg-white rounded-2xl shadow-sm p-2">
          {["students", "attendance", "grades"].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold capitalize transition ${activeTab === tab ? "text-white" : "text-gray-500 hover:bg-gray-50"}`}
              style={activeTab === tab ? { backgroundColor: primary } : undefined}>
              {tab}
            </button>
          ))}
        </div>

        {!classId && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 rounded-xl px-4 py-3 text-sm mb-6">
            You have not been assigned to a class yet. Ask your school admin to assign you one.
          </div>
        )}

        {activeTab === "students" && (
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <h2 className="font-bold text-gray-800">Students ({students.length})</h2>
              <div className="flex gap-2">
                <button onClick={loadTeacher} className="text-sm bg-gray-100 text-gray-600 font-semibold px-4 py-2 rounded-full hover:bg-gray-200 transition">Refresh</button>
                <button onClick={() => setShowAddStudent(!showAddStudent)}
                  className="text-white text-sm font-semibold px-4 py-2 rounded-full transition" style={{ backgroundColor: primary }}>
                  {showAddStudent ? "Cancel" : "+ Add Student"}
                </button>
              </div>
            </div>
            {addSuccess && <div className="bg-green-50 border border-green-200 text-green-600 rounded-xl px-4 py-3 text-sm mb-4">{addSuccess}</div>}
            {showAddStudent && (
              <div className="bg-gray-50 rounded-xl p-4 mb-4">
                {addError && <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl px-4 py-3 text-sm mb-3">{addError}</div>}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input placeholder="First Name" value={studentForm.firstName} onChange={e => setStudentForm({ ...studentForm, firstName: e.target.value })}
                    className="border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none" />
                  <input placeholder="Last Name" value={studentForm.lastName} onChange={e => setStudentForm({ ...studentForm, lastName: e.target.value })}
                    className="border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none" />
                  <input placeholder="Student ID" value={studentForm.studentId} onChange={e => setStudentForm({ ...studentForm, studentId: e.target.value })}
                    className="border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none" />
                </div>
                <button onClick={handleAddStudent} disabled={adding}
                  className="mt-3 text-white font-bold py-2.5 px-6 rounded-xl transition disabled:opacity-50 text-sm" style={{ backgroundColor: primary }}>
                  {adding ? "Adding..." : "Add Student"}
                </button>
              </div>
            )}
            {students.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-8">No students in this class yet</p>
            ) : (
              <div className="flex flex-col gap-2">
                {students.map((s: any) => (
                  <div key={s.id} className="flex items-center gap-3 py-3 border-b border-gray-50">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-sm font-bold text-green-600">
                      {s.firstName?.[0]}{s.lastName?.[0]}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800 text-sm">{s.firstName} {s.lastName}</p>
                      <p className="text-xs text-gray-400">{s.studentId}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "attendance" && (
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-800">Attendance</h2>
              <div className="flex items-center gap-2">
                <button onClick={() => { if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(y => y - 1) } else setCurrentMonth(m => m - 1) }}
                  className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600">&#8249;</button>
                <span className="text-sm font-semibold text-gray-700">{MONTHS[currentMonth]} {currentYear}</span>
                <button onClick={() => { if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(y => y + 1) } else setCurrentMonth(m => m + 1) }}
                  className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600">&#8250;</button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 mb-2">
              {DAYS.map(d => <div key={d} className="text-center text-xs font-bold text-gray-400 py-1">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1 mb-6">
              {Array.from({ length: firstDay }).map((_, i) => <div key={i} />)}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1
                const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
                const isToday = dateStr === todayStr
                const isMarked = markedDates.includes(dateStr)
                const isSelected = selectedDate === dateStr
                return (
                  <button key={day} onClick={() => handleDateClick(day)}
                    className={`relative aspect-square rounded-xl text-sm font-medium flex items-center justify-center transition ${isSelected ? "text-white" : isToday ? "border-2 text-gray-700" : "hover:bg-gray-100 text-gray-700"}`}
                    style={isSelected ? { backgroundColor: primary } : isToday ? { borderColor: primary } : undefined}>
                    {day}
                    {isMarked && !isSelected && <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-green-400 rounded-full" />}
                  </button>
                )
              })}
            </div>
            {selectedDate && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-800 text-sm">{selectedDate}</h3>
                  {!isPastDate && (
                    <div className="flex gap-2">
                      <button onClick={() => markAll("present")} className="text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-full font-semibold">All Present</button>
                      <button onClick={() => markAll("absent")} className="text-xs bg-red-100 text-red-700 px-3 py-1.5 rounded-full font-semibold">All Absent</button>
                    </div>
                  )}
                </div>
                {loadingAttendance ? <p className="text-gray-400 text-sm">Loading...</p> : (
                  <div className="flex flex-col gap-2">
                    {students.map((s: any) => (
                      <div key={s.id} className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                        <span className="text-sm font-medium text-gray-800">{s.firstName} {s.lastName}</span>
                        {isPastDate ? (
                          <span className={`text-xs font-bold px-3 py-1 rounded-full ${attendance[s.id] === "present" ? "bg-green-100 text-green-700" : attendance[s.id] === "late" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>
                            {attendance[s.id] || "absent"}
                          </span>
                        ) : (
                          <div className="flex gap-1">
                            {["present", "absent", "late"].map(status => (
                              <button key={status} onClick={() => setAttendance(prev => ({ ...prev, [s.id]: status }))}
                                className={`text-xs px-2 py-1 rounded-full font-semibold capitalize transition ${attendance[s.id] === status ? (status === "present" ? "bg-green-500 text-white" : status === "late" ? "bg-yellow-500 text-white" : "bg-red-500 text-white") : "bg-gray-200 text-gray-600 hover:bg-gray-300"}`}>
                                {status}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {!isPastDate && (
                  <button onClick={saveAttendance} disabled={saving}
                    className="mt-4 w-full text-white font-bold py-3 rounded-xl transition disabled:opacity-50" style={{ backgroundColor: primary }}>
                    {saving ? "Saving..." : saved ? "Saved!" : "Save Attendance"}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "grades" && (
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <h2 className="font-bold text-gray-800">Enter Grades</h2>
              <span className="text-xs text-gray-400 bg-gray-50 px-3 py-1.5 rounded-full">CA: out of {caMax} | Exam: out of {examMax} | Total: 100</span>
            </div>
            <div className="flex flex-wrap gap-3 mb-4">
              <select value={selectedTerm} onChange={e => setSelectedTerm(e.target.value)}
                className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none">
                <option value="">Select Term</option>
                {TERMS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)}
                className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none">
                <option value="">Select Student</option>
                {students.map((s: any) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}
              </select>
            </div>

            {subjects.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-8">No subjects have been added for this class yet. Ask your school admin to add them.</p>
            ) : !selectedTerm || !selectedStudent ? (
              <p className="text-gray-400 text-sm text-center py-8">Select a term and a student to enter scores</p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px]">
                    <thead>
                      <tr className="text-left text-xs text-gray-400 uppercase border-b border-gray-100">
                        <th className="pb-3 font-semibold">Subject</th>
                        <th className="pb-3 font-semibold">CA (out of {caMax})</th>
                        <th className="pb-3 font-semibold">Exam (out of {examMax})</th>
                        <th className="pb-3 font-semibold">Total</th>
                        <th className="pb-3 font-semibold">Grade</th>
                        <th className="pb-3 font-semibold">Remark</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subjects.map((s: any) => {
                        const sc = scores[s.id] || { ca: "", exam: "" }
                        const has = sc.ca !== "" || sc.exam !== ""
                        const total = (parseFloat(sc.ca) || 0) + (parseFloat(sc.exam) || 0)
                        const info = has ? gradeFor(total) : null
                        return (
                          <tr key={s.id} className="border-b border-gray-50">
                            <td className="py-3 text-sm font-medium text-gray-800">{s.name}</td>
                            <td className="py-3">
                              <input type="number" min="0" max={caMax} value={sc.ca}
                                onChange={e => setScores(prev => ({ ...prev, [s.id]: { ...(prev[s.id] || { ca: "", exam: "" }), ca: e.target.value } }))}
                                className="w-20 border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-gray-800 focus:outline-none" />
                            </td>
                            <td className="py-3">
                              <input type="number" min="0" max={examMax} value={sc.exam}
                                onChange={e => setScores(prev => ({ ...prev, [s.id]: { ...(prev[s.id] || { ca: "", exam: "" }), exam: e.target.value } }))}
                                className="w-20 border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-gray-800 focus:outline-none" />
                            </td>
                            <td className="py-3 text-sm font-bold text-gray-800">{has ? total.toFixed(1) : "-"}</td>
                            <td className="py-3 text-sm font-bold text-gray-800">{info?.grade || "-"}</td>
                            <td className="py-3 text-sm text-gray-500">{info?.remark || "-"}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                {gradeMsg && <p className={`text-sm mt-3 ${gradeMsg.includes("successfully") ? "text-green-600" : "text-red-600"}`}>{gradeMsg}</p>}
                <button onClick={handleSaveGrades} disabled={savingGrades}
                  className="mt-4 text-white font-bold px-6 py-3 rounded-xl transition disabled:opacity-50" style={{ backgroundColor: primary }}>
                  {savingGrades ? "Saving..." : "Save Scores"}
                </button>
                <p className="text-xs text-gray-400 mt-3">Parents see these results only after your school admin publishes them.</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}