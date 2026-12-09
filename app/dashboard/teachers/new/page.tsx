"use client"
import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"

export default function AddTeacherPage() {
  const router = useRouter()
  const firstNameRef = useRef<HTMLInputElement>(null)
  const lastNameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const subjectRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const inputClass = "w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none focus:border-yellow-400 transition bg-white"

  const handleSubmit = async () => {
    setError("")
    const firstName = firstNameRef.current?.value.trim() || ""
    const lastName = lastNameRef.current?.value.trim() || ""
    const email = emailRef.current?.value.trim() || ""
    const subject = subjectRef.current?.value.trim() || ""
    if (!firstName || !lastName || !email || !subject) {
      setError("Please fill in all fields")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/teachers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, email, subject })
      })
      const data = await res.json()
      if (!res.ok) setError(data.error || "Something went wrong")
      else router.push("/dashboard/teachers")
    } catch { setError("Something went wrong. Please try again.") }
    finally { setLoading(false) }
  }

  return (
    <div className="p-4 md:p-8">
      <Link href="/dashboard/teachers" className="text-sm text-gray-500 hover:text-blue-600 mb-6 inline-block">
        Back to Teachers
      </Link>
      <div className="mb-6">
        <h1 className="text-xl md:text-2xl font-bold text-gray-800">Add New Teacher</h1>
        <p className="text-gray-400 text-sm mt-1">Fill in the details to add a new teacher</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-6 max-w-lg">
        {error && <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl px-4 py-3 text-sm mb-4">{error}</div>}
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">First Name *</label>
              <input ref={firstNameRef} type="text" placeholder="John" className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Last Name *</label>
              <input ref={lastNameRef} type="text" placeholder="Doe" className={inputClass} />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Email Address *</label>
            <input ref={emailRef} type="email" placeholder="teacher@school.com" className={inputClass} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Subject *</label>
            <input ref={subjectRef} type="text" placeholder="e.g. English" className={inputClass} />
          </div>
          <button onClick={handleSubmit} disabled={loading}
            className="bg-yellow-500 text-white font-bold py-3 rounded-xl hover:bg-yellow-600 transition mt-2 disabled:opacity-50">
            {loading ? "Adding..." : "Add Teacher"}
          </button>
        </div>
        <p className="text-gray-400 text-xs mt-4">
          After adding, go to Classes, open a class and use Assign Teacher to give the teacher a class and a login password.
        </p>
      </div>
    </div>
  )
}