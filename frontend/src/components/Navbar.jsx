import { Feather, FileText, LogOut, Menu, PenSquare, User, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'

import { useAuth } from '../hooks/useAuth'

export default function Navbar() {
  const { user, isAuthenticated, isLoading, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    setMobileOpen(false)
    navigate('/login')
  }

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-[#1D2433]' : 'text-[#5B6475] hover:text-[#1D2433]'
    }`

  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E2D8] bg-[#FAF8F5]/95 backdrop-blur">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 text-[#1D2433] font-serif font-semibold tracking-tight"
        >
          <Feather className="w-5 h-5 text-indigo-700" />
          <span className="text-xl">Inkspire</span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden sm:flex items-center gap-6" aria-label="Primary">
          <NavLink to="/" end className={navLinkClass}>
            Stories
          </NavLink>

          {isLoading ? (
            <span className="text-xs text-[#7A8294]">Checking session…</span>
          ) : isAuthenticated ? (
            <>
              <NavLink to="/my-posts" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#5B6475]" />
                  <span>My Posts</span>
                </span>
              </NavLink>
              <Link
                to="/write"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-indigo-600 transition-colors"
              >
                <PenSquare className="w-4 h-4" />
                <span>Write</span>
              </Link>
              <NavLink to="/profile" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-4 h-4 text-indigo-700" />
                  <span>@{user.username}</span>
                </span>
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C9] bg-white px-3 py-1.5 text-sm font-medium text-[#2F3747] hover:bg-[#F3EFE7] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-[#5B6475]" />
                <span>Log out</span>
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navLinkClass}>
                Sign in
              </NavLink>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-700 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-indigo-600 transition-colors"
              >
                Start writing
              </Link>
            </>
          )}
        </nav>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="sm:hidden rounded-lg border border-[#DCD5C9] bg-white p-2 text-[#1D2433] hover:bg-[#F3EFE7]"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile navigation */}
      {mobileOpen && (
        <div className="sm:hidden border-t border-[#E7E2D8] bg-[#FAF8F5] px-4 py-4 space-y-3">
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-medium text-[#2F3747] hover:text-[#1D2433]"
          >
            Stories
          </NavLink>

          {!isLoading && isAuthenticated && (
            <>
              <NavLink
                to="/write"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 text-sm font-medium text-indigo-700"
              >
                <PenSquare className="w-4 h-4" />
                <span>Write a story</span>
              </NavLink>
              <NavLink
                to="/my-posts"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 text-sm font-medium text-[#2F3747]"
              >
                <FileText className="w-4 h-4 text-[#5B6475]" />
                <span>My Posts</span>
              </NavLink>
              <NavLink
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 text-sm font-medium text-[#2F3747]"
              >
                <User className="w-4 h-4 text-indigo-700" />
                <span>@{user.username}</span>
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-[#DCD5C9] bg-white px-3 py-2 text-sm font-medium text-[#2F3747] hover:bg-[#F3EFE7]"
              >
                <LogOut className="w-4 h-4 text-[#5B6475]" />
                <span>Log out</span>
              </button>
            </>
          )}

          {!isLoading && !isAuthenticated && (
            <div className="flex flex-col gap-2 pt-1">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg border border-[#DCD5C9] bg-white px-3 py-2 text-center text-sm font-medium text-[#2F3747] hover:bg-[#F3EFE7]"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-indigo-700 px-3 py-2 text-center text-sm font-medium text-white hover:bg-indigo-600"
              >
                Start writing
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
