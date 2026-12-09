"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import PasswordInput from "../../components/PasswordInput"

export default function ParentRegisterPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "", password: "", confirmPassword: "", schoolCode: ""
  })
  const [studentIds, setStudentIds] = useState([""])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleStudentIdChange = (index: number, value: string) => {
    const updated = [...studentIds]
    updated[index] = value
    setStudentIds(updated)
  }

  const addStudentId = () => {
    if (studentIds.length < 5) setStudentIds([...studentIds, ""])
  }

  const removeStudentId = (index: number) => {
    if (studentIds.length === 1) return
    setStudentIds(studentIds.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    setError("")
    const filledIds = studentIds.filter(id => id.trim() !== "")
    if (!form.firstName || !form.lastName || !form.email || !form.password || !form.schoolCode || filledIds.length === 0) {
      setError("Please fill in all fields and add at least one student ID"); return
    }
    if (form.password !== form.confirmPassword) { setError("Passwords do not match"); return }
    if (form.password.length < 6) { setError("Password must be at least 6 characters"); return }
    setLoading(true)
    try {
      const res = await fetch("/api/parent/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, studentIds: filledIds })
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || "Something went wrong") }
      else {
        setSuccess("Account created successfully! Redirecting to login...")
        setTimeout(() => router.push("/parent/login"), 2000)
      }
    } catch { setError("Something went wrong. Please try again.") }
    finally { setLoading(false) }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-pink-50 to-yellow-50 flex items-center justify-center px-4 py-8">
      <div className="bg-white rounded-3xl shadow-lg p-10 w-full max-w-md">
        <div className="text-center mb-8">
          <a href="/" className="inline-block hover:opacity-80 transition mb-2">
            <img src="/images/logo.jpeg" alt="JETS" className="h-14 w-auto mx-auto" />
          </a>
          <h2 className="text-xl font-bold text-gray-800">Parent Registration</h2>
          <p className="text-gray-400 text-sm mt-1">Create an account to monitor your child's progress</p>
        </div>
        {error && <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl px-4 py-3 text-sm mb-4">{error}</div>}
        {success && <div className="bg-green-50 border border-green-200 text-green-600 rounded-xl px-4 py-3 text-sm mb-4">{success}</div>}
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">First Name</label>
              <input name="firstName" value={form.firstName} onChange={handleChange} type="text" placeholder="John"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none focus:border-blue-400 transition" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Last Name</label>
              <input name="lastName" value={form.lastName} onChange={handleChange} type="text" placeholder="Doe"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none focus:border-blue-400 transition" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Email Address</label>
            <input name="email" value={form.email} onChange={handleChange} type="email" placeholder="parent@email.com"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none focus:border-blue-400 transition" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Phone Number</label>
            <input name="phone" value={form.phone} onChange={handleChange} type="text" placeholder="08012345678"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none focus:border-blue-400 transition" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">School Code</label>
            <input name="schoolCode" value={form.schoolCode} onChange={handleChange} type="text" placeholder="JETS-XXX000"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none focus:border-blue-400 transition" />
            <p className="text-xs text-gray-400 mt-1">Get this code from your school admin</p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Student ID(s)</label>
            {studentIds.map((sid, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input value={sid} onChange={e => handleStudentIdChange(index, e.target.value)} type="text" placeholder="Student ID"
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none focus:border-blue-400 transition" />
                {studentIds.length > 1 && (
                  <button onClick={() => removeStudentId(index)} className="text-red-400 hover:text-red-600 px-2 text-sm">Remove</button>
                )}
              </div>
            ))}
            {studentIds.length < 5 && (
              <button onClick={addStudentId} className="text-blue-600 text-sm font-semibold hover:underline">+ Add another child</button>
            )}
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Password</label>
            <PasswordInput name="password" value={form.password} onChange={handleChange}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none focus:border-blue-400 transition" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Confirm Password</label>
            <PasswordInput name="confirmPassword" value={form.confirmPassword} onChange={handleChange}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none focus:border-blue-400 transition" />
          </div>
          <button onClick={handleSubmit} disabled={loading}
            className="bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition mt-2 disabled:opacity-50">
            {loading ? "Creating Account..." : "Create Parent Account"}
          </button>
        </div>
        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{" "}
          <a href="/parent/login" className="text-blue-600 font-semibold hover:underline">Log in here</a>
        </p>
      </div>
    </main>
  )
}