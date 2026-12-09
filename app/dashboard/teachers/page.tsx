"use client"
import { useState, useEffect } from "react"
import Link from "next/link"

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const load = () => {
    setLoading(true)
    fetch("/api/teachers")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) { setTeachers(data); setError("") }
        else setError(data.error || "Could not load teachers")
        setLoading(false)
      })
      .catch(() => { setError("Could not load teachers"); setLoading(false) })
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete ${name}? This cannot be undone.`)) return
    setDeletingId(id)
    setError("")
    try {
      const res = await fetch(`/api/teachers?id=${id}`, { method: "DELETE" })
      const data = await res.json()
      if (res.ok) setTeachers(prev => prev.filter(t => t.id !== id))
      else setError(data.error || "Could not delete teacher")
    } catch { setError("Could not delete teacher") }
    finally { setDeletingId(null) }
  }

  return (
    <div className="p-4 md:p-8">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-gray-800">Teachers</h1>
          <p className="text-gray-400 text-sm mt-1">Manage your school's teaching staff</p>
        </div>
        <Link href="/dashboard/teachers/new"
          className="bg-yellow-500 text-white font-bold px-5 py-2.5 rounded-full hover:bg-yellow-600 transition text-sm">
          + Add Teacher
        </Link>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl px-4 py-3 text-sm mb-4">{error}</div>}

      <div className="bg-white rounded-2xl shadow-sm p-6">
        {loading ? (
          <p className="text-gray-400 text-sm text-center py-8">Loading...</p>
        ) : teachers.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-8">No teachers added yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="text-left text-xs text-gray-400 uppercase border-b border-gray-100">
                  <th className="pb-3 font-semibold">Name</th>
                  <th className="pb-3 font-semibold">Email</th>
                  <th className="pb-3 font-semibold">Subject</th>
                  <th className="pb-3 font-semibold">Class</th>
                  <th className="pb-3 font-semibold">Login</th>
                  <th className="pb-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((t: any) => (
                  <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                    <td className="py-3 text-sm font-medium text-gray-800">{t.firstName} {t.lastName}</td>
                    <td className="py-3 text-sm text-gray-600">{t.email}</td>
                    <td className="py-3 text-sm text-gray-600">{t.subject}</td>
                    <td className="py-3 text-sm text-gray-600">{t.className || "Not assigned"}</td>
                    <td className="py-3">
                      <span className={`text-xs font-bold px-2 py-1 rounded-full ${t.hasPassword ? "bg-green-50 text-green-600" : "bg-gray-100 text-gray-500"}`}>
                        {t.hasPassword ? "Can login" : "No password"}
                      </span>
                    </td>
                    <td className="py-3">
                      <button onClick={() => handleDelete(t.id, `${t.firstName} ${t.lastName}`)}
                        disabled={deletingId === t.id}
                        className="text-red-400 hover:text-red-600 text-xs font-semibold disabled:opacity-50">
                        {deletingId === t.id ? "Deleting..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}