"use client"
import { useState, useEffect } from "react"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"

const NAV_ITEMS = [
  { icon: "🏠", label: "Dashboard", href: "/dashboard" },
  { icon: "🎓", label: "Students", href: "/dashboard/students" },
  { icon: "👩‍🏫", label: "Teachers", href: "/dashboard/teachers" },
  { icon: "📚", label: "Classes", href: "/dashboard/classes" },
  { icon: "📊", label: "Grades", href: "/dashboard/grades" },
  { icon: "📅", label: "Attendance", href: "/dashboard/attendance" },
  { icon: "📢", label: "Announcements", href: "/dashboard/announcements" },
  { icon: "💰", label: "Fees", href: "/dashboard/fees" },
  { icon: "🪪", label: "ID Cards", href: "/dashboard/id-cards" },
  { icon: "⚙️", label: "Settings", href: "/dashboard/settings" },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [branding, setBranding] = useState<any>({ name: "", logo: "", primaryColor: "#f59e0b", secondaryColor: "#1e40af", tagline: "" })

  useEffect(() => {
    fetch("/api/settings")
      .then(res => res.json())
      .then(data => {
        if (data.name) setBranding({
          name: data.name,
          logo: data.logo || "",
          primaryColor: data.primaryColor || "#f59e0b",
          secondaryColor: data.secondaryColor || "#1e40af",
          tagline: data.tagline || ""
        })
      })
      .catch(() => {})
  }, [])

  const primary = branding.primaryColor
  const secondary = branding.secondaryColor

  const NavLinks = () => (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item, i) => {
        const isActive = pathname === item.href
        return (
          <a key={i} href={item.href}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition"
            style={isActive ? { backgroundColor: primary + "20", color: primary } : { color: "#6b7280" }}
            onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.color = primary }}
            onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.color = "#6b7280" }}>
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </a>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navbar */}
      <nav className="text-white px-4 md:px-6 py-3 flex items-center justify-between sticky top-0 z-50 shadow-sm"
        style={{ backgroundColor: secondary }}>
        <div className="flex items-center gap-3">
          <button className="md:hidden text-white text-xl" onClick={() => setSidebarOpen(!sidebarOpen)}>☰</button>
          <div className="flex items-center gap-3">
            {branding.logo ? (
              <img src={branding.logo} alt={branding.name} className="h-9 w-9 rounded-lg object-contain bg-white p-0.5" />
            ) : (
              <div className="h-9 w-9 rounded-lg bg-white bg-opacity-20 flex items-center justify-center text-lg">🏫</div>
            )}
            <div className="hidden md:block">
              <p className="font-bold text-sm leading-tight">{branding.name || "School Dashboard"}</p>
              {branding.tagline && <p className="text-xs opacity-75">{branding.tagline}</p>}
            </div>
          </div>
        </div>
        <button onClick={() => signOut({ callbackUrl: "/login" })}
          className="text-sm bg-white bg-opacity-20 hover:bg-opacity-30 px-4 py-2 rounded-full transition font-semibold">
          Sign Out
        </button>
      </nav>

      <div className="flex">
        {/* Desktop Sidebar */}
        <aside className="w-56 min-h-screen bg-white shadow-sm px-3 py-6 hidden md:block sticky top-14 self-start">
          <p className="text-xs font-bold uppercase mb-3 px-3" style={{ color: primary }}>Main Menu</p>
          <NavLinks />
        </aside>

        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <div className="absolute inset-0 bg-black bg-opacity-50" onClick={() => setSidebarOpen(false)} />
            <aside className="absolute left-0 top-0 h-full w-64 bg-white shadow-xl px-4 py-6 z-50">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                {branding.logo ? (
                  <img src={branding.logo} alt={branding.name} className="h-10 w-10 rounded-lg object-contain border border-gray-100" />
                ) : (
                  <div className="h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center text-xl">🏫</div>
                )}
                <div>
                  <p className="font-bold text-gray-800 text-sm">{branding.name || "School Dashboard"}</p>
                  {branding.tagline && <p className="text-xs text-gray-400">{branding.tagline}</p>}
                </div>
              </div>
              <NavLinks />
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 pb-20 md:pb-0">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 flex md:hidden z-30 shadow-lg">
        {[
          { icon: "🏠", label: "Home", href: "/dashboard" },
          { icon: "🎓", label: "Students", href: "/dashboard/students" },
          { icon: "📅", label: "Attendance", href: "/dashboard/attendance" },
          { icon: "💰", label: "Fees", href: "/dashboard/fees" },
          { icon: "⚙️", label: "Settings", href: "/dashboard/settings" },
        ].map((item, i) => {
          const isActive = pathname === item.href
          return (
            <a key={i} href={item.href}
              className="flex-1 flex flex-col items-center py-2 text-xs font-medium transition"
              style={{ color: isActive ? primary : "#9ca3af" }}>
              <span className="text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </a>
          )
        })}
      </div>
    </div>
  )
}