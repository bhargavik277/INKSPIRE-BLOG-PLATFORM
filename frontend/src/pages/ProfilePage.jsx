import { Calendar, FileText, LogOut, Mail, PenSquare, User } from 'lucide-react'
import { motion } from 'motion/react'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../hooks/useAuth'
import { formatEditorialDate } from '../utils/postFormatters'

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-2xl border border-[#E7E2D8] bg-white p-6 sm:p-8 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E7E2D8] pb-6 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700">
              <User className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-700">
                Author Profile
              </p>
              <h1 className="font-serif text-2xl font-semibold text-[#1D2433] tracking-tight">
                @{user?.username}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/write"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-600 transition-colors"
            >
              <PenSquare className="w-4 h-4" />
              <span>Write</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#DCD5C9] bg-[#FAF8F5] px-3.5 py-2 text-sm font-medium text-[#2D3545] hover:bg-[#F1ECE2] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-[#5B6475]" />
              <span>Log out</span>
            </button>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-[#5B6475] mb-1">
              <Mail className="w-4 h-4 text-indigo-700" />
              <span>Email</span>
            </dt>
            <dd className="text-[#1D2433] font-medium break-all">{user?.email}</dd>
          </div>

          <div className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-[#5B6475] mb-1">
              <Calendar className="w-4 h-4 text-indigo-700" />
              <span>Member since</span>
            </dt>
            <dd className="text-[#1D2433] font-medium">
              {formatEditorialDate(user?.created_at) || 'Recently joined'}
            </dd>
          </div>
        </dl>

        <div className="mt-4 rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4 text-sm">
          <p className="text-[#5B6475] mb-1">Bio</p>
          <p className="text-[#2D3545] leading-relaxed">
            {user?.bio ? user.bio : 'No bio added yet.'}
          </p>
        </div>

        <div className="mt-6 pt-5 border-t border-[#E7E2D8]">
          <Link
            to="/my-posts"
            className="inline-flex items-center gap-2 text-sm font-medium text-indigo-700 hover:text-indigo-800"
          >
            <FileText className="w-4 h-4" />
            <span>Manage your published stories and drafts →</span>
          </Link>
        </div>
      </motion.section>
    </main>
  )
}
