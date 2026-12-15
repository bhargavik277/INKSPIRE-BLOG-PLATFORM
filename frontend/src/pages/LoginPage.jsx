import { AlertCircle, CheckCircle2, Eye, EyeOff, Feather, Loader2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { useAuth } from '../hooks/useAuth'
import { extractApiErrorMessage } from '../utils/apiErrors'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateLoginForm({ email, password }) {
  const errors = {}
  const trimmedEmail = email.trim()

  if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!password || !password.trim()) {
    errors.password = 'Enter your password.'
  }

  return errors
}

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState(location.state?.registeredEmail || '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const registrationBanner = location.state?.successMessage || ''
  const fromLocation = location.state?.from
  const redirectTarget = fromLocation?.pathname
    ? `${fromLocation.pathname}${fromLocation.search || ''}${fromLocation.hash || ''}`
    : '/my-posts'

  async function handleSubmit(event) {
    event.preventDefault()
    setApiError('')

    const errors = validateLoginForm({ email, password })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      await login({
        email: email.trim().toLowerCase(),
        password,
      })
      setPassword('')
      navigate(redirectTarget, { replace: true })
    } catch (error) {
      setApiError(extractApiErrorMessage(error, 'Invalid email or password.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-20">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-2xl border border-[#E7E2D8] bg-white p-6 sm:p-8 shadow-xs"
      >
        <div className="flex items-center gap-2 text-indigo-700 mb-3">
          <Feather className="w-5 h-5" />
          <span className="text-xs font-semibold uppercase tracking-widest">Inkspire</span>
        </div>

        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D2433] tracking-tight mb-1.5">
          Sign in to your account
        </h1>
        <p className="text-sm text-[#5B6475] mb-6">
          Welcome back. Enter your email and password to continue.
        </p>

        {registrationBanner && !apiError && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{registrationBanner}</span>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#2D3545] mb-1.5">
              Email address
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@example.com"
              disabled={isSubmitting}
              className="w-full rounded-lg border border-[#DCD5C9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1D2433] placeholder-[#8A92A3] focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-60"
            />
            {fieldErrors.email && (
              <p className="mt-1.5 text-xs text-rose-700">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-[#2D3545] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                disabled={isSubmitting}
                className="w-full rounded-lg border border-[#DCD5C9] bg-[#FAF8F5] px-3.5 py-2.5 pr-10 text-sm text-[#1D2433] placeholder-[#8A92A3] focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#6B7280] hover:text-[#1D2433]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1.5 text-xs text-rose-700">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-600 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in…</span>
              </>
            ) : (
              <span>Sign in</span>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#5B6475]">
          New to Inkspire?{' '}
          <Link
            to="/register"
            state={{ from: location.state?.from }}
            className="font-medium text-indigo-700 hover:text-indigo-800"
          >
            Create an account
          </Link>
        </p>
      </motion.section>
    </main>
  )
}
