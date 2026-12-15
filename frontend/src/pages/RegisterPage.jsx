import { AlertCircle, CheckCircle2, Eye, EyeOff, Feather, Loader2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { useAuth } from '../hooks/useAuth'
import { extractApiErrorMessage } from '../utils/apiErrors'

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]+$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateRegistrationForm({ username, email, password }) {
  const errors = {}
  const trimmedUsername = username.trim()
  const trimmedEmail = email.trim()

  if (trimmedUsername.length < 3 || trimmedUsername.length > 50) {
    errors.username = 'Username must be between 3 and 50 characters.'
  } else if (!USERNAME_PATTERN.test(trimmedUsername)) {
    errors.username = 'Use only letters, numbers, dots, hyphens, or underscores.'
  }

  if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.'
  }

  if (password.length < 8 || !password.trim()) {
    errors.password = 'Password must be at least 8 non-space characters.'
  }

  return errors
}

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!successMessage) return undefined
    const timer = window.setTimeout(() => {
      navigate('/login', {
        replace: true,
        state: {
          registeredEmail: email.trim().toLowerCase(),
          successMessage: 'Your account is ready. Please sign in to continue.',
          from: location.state?.from,
        },
      })
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [successMessage, navigate, email, location.state])

  async function handleSubmit(event) {
    event.preventDefault()
    setApiError('')
    setSuccessMessage('')

    const errors = validateRegistrationForm({ username, email, password })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      const created = await register({
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password,
      })
      setPassword('')
      setSuccessMessage(`Account created for @${created.username}. Redirecting to sign in…`)
    } catch (error) {
      setApiError(extractApiErrorMessage(error, 'Unable to create your account.'))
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
          <span className="text-xs font-semibold uppercase tracking-widest">Join Inkspire</span>
        </div>

        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D2433] tracking-tight mb-1.5">
          Create your account
        </h1>
        <p className="text-sm text-[#5B6475] mb-6">
          Start publishing stories and joining conversations.
        </p>

        {apiError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{apiError}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="register-username" className="block text-sm font-medium text-[#2D3545] mb-1.5">
              Username
            </label>
            <input
              id="register-username"
              name="username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="jane_writer"
              disabled={isSubmitting || Boolean(successMessage)}
              className="w-full rounded-lg border border-[#DCD5C9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1D2433] placeholder-[#8A92A3] focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-60"
            />
            {fieldErrors.username && (
              <p className="mt-1.5 text-xs text-rose-700">{fieldErrors.username}</p>
            )}
          </div>

          <div>
            <label htmlFor="register-email" className="block text-sm font-medium text-[#2D3545] mb-1.5">
              Email address
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@example.com"
              disabled={isSubmitting || Boolean(successMessage)}
              className="w-full rounded-lg border border-[#DCD5C9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1D2433] placeholder-[#8A92A3] focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-60"
            />
            {fieldErrors.email && (
              <p className="mt-1.5 text-xs text-rose-700">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="register-password" className="block text-sm font-medium text-[#2D3545] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                disabled={isSubmitting || Boolean(successMessage)}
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
            disabled={isSubmitting || Boolean(successMessage)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-600 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating account…</span>
              </>
            ) : (
              <span>Create account</span>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#5B6475]">
          Already have an account?{' '}
          <Link
            to="/login"
            state={{ from: location.state?.from }}
            className="font-medium text-indigo-700 hover:text-indigo-800"
          >
            Sign in
          </Link>
        </p>
      </motion.section>
    </main>
  )
}
