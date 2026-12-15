import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { extractApiError } from '../../services/api'
import BrandLogo from './BrandLogo'

export default function LoginForm() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const redirectTo = location.state?.from?.pathname || '/'

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (formError) setFormError('')
  }

  const validate = () => {
    const errors = {}
    if (!formData.email.trim()) {
      errors.email = 'Email address is required.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address.'
    }
    if (!formData.password) {
      errors.password = 'Password is required.'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return
    setFormError('')
    if (!validate()) return

    setIsSubmitting(true)
    try {
      await login({
        email: formData.email.trim(),
        password: formData.password,
        rememberMe: formData.rememberMe,
      })
      navigate(redirectTo, { replace: true })
    } catch (error) {
      const parsed = extractApiError(error, 'Invalid email or password.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setFieldErrors(parsed.validationErrors)
      }
      setFormError(parsed.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="w-full">
      {/* Centered Burgundy Brand Emblem */}
      <div className="flex justify-center">
        <BrandLogo size="md" color="#681326" />
      </div>

      {/* Heading & Subtitle */}
      <div className="mt-4 text-center">
        <h2 className="font-auth-serif text-[28px] sm:text-[31px] font-bold tracking-tight text-[#32151B]">
          Welcome Back!
        </h2>
        <p className="font-auth-sans mt-1.5 text-[13.5px] text-[#6E4D52]">
          Sign in to continue your financial journey
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-[#8E243B]/35 bg-[#8E243B]/10 px-3.5 py-2.5 text-xs font-medium text-[#6B1325]"
          >
            {formError}
          </div>
        )}

        {/* Email Field */}
        <div className="space-y-1">
          <label htmlFor="login-email" className="sr-only">
            Email Address
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#5D363D]">
              <Mail className="h-[17px] w-[17px]" strokeWidth={1.65} />
            </span>
            <input
              id="login-email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Email Address"
              autoComplete="email"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.email)}
              className={`font-auth-sans h-12 w-full rounded-xl border bg-[#FAF1E8]/85 pl-11 pr-4 text-sm text-[#32151B] placeholder:text-[#8E736D] transition-all focus:outline-none focus:ring-2 disabled:opacity-60 ${
                fieldErrors.email
                  ? 'border-[#8E243B] focus:border-[#8E243B] focus:ring-[#8E243B]/20'
                  : 'border-[#DCC4B1] focus:border-[#713044] focus:ring-[#713044]/20'
              }`}
              required
            />
          </div>
          {fieldErrors.email && (
            <p className="font-auth-sans pl-1 text-xs font-medium text-[#7F1D32]">
              {fieldErrors.email}
            </p>
          )}
        </div>

        {/* Password Field */}
        <div className="space-y-1">
          <label htmlFor="login-password" className="sr-only">
            Password
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#5D363D]">
              <Lock className="h-[17px] w-[17px]" strokeWidth={1.65} />
            </span>
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={formData.password}
              onChange={handleChange}
              placeholder="Password"
              autoComplete="current-password"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.password)}
              className={`font-auth-sans h-12 w-full rounded-xl border bg-[#FAF1E8]/85 pl-11 pr-11 text-sm text-[#32151B] placeholder:text-[#8E736D] transition-all focus:outline-none focus:ring-2 disabled:opacity-60 ${
                fieldErrors.password
                  ? 'border-[#8E243B] focus:border-[#8E243B] focus:ring-[#8E243B]/20'
                  : 'border-[#DCC4B1] focus:border-[#713044] focus:ring-[#713044]/20'
              }`}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-3.5 flex items-center text-[#5D363D] hover:text-[#32151B] transition-colors cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-[17px] w-[17px]" strokeWidth={1.65} />
              ) : (
                <Eye className="h-[17px] w-[17px]" strokeWidth={1.65} />
              )}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="font-auth-sans pl-1 text-xs font-medium text-[#7F1D32]">
              {fieldErrors.password}
            </p>
          )}
        </div>

        {/* Remember Me & Forgot Password */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <label className="inline-flex items-center gap-2 font-auth-sans text-xs sm:text-[13px] text-[#4E3136] cursor-pointer select-none">
            <input
              type="checkbox"
              name="rememberMe"
              checked={formData.rememberMe}
              onChange={handleChange}
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-[#CBB09D] bg-[#FAF1E8] accent-[#4A1021] cursor-pointer"
            />
            <span>Remember me</span>
          </label>
          <Link
            to="/forgot-password"
            className="font-auth-sans text-xs sm:text-[13px] font-semibold text-[#6E162B] hover:text-[#4A1021] hover:underline transition-colors"
          >
            Forgot Password?
          </Link>
        </div>

        {/* Deep Burgundy Sign In Pill Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            background:
              'linear-gradient(90deg, #4A1021 0%, #6B172D 50%, #4A1021 100%)',
          }}
          className="font-auth-sans mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-white shadow-[0_14px_28px_-10px_rgba(49,8,18,0.65)] transition-all hover:brightness-110 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A1021] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3DFCC] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
          {!isSubmitting && <ArrowRight className="h-4 w-4" strokeWidth={1.9} />}
        </button>
      </form>

      {/* Subtle Divider */}
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#DEC6B3]" />
        <span className="font-auth-sans text-xs text-[#8D726B]">or</span>
        <div className="h-px flex-1 bg-[#DEC6B3]" />
      </div>

      {/* Registration Link */}
      <p className="font-auth-sans text-center text-xs sm:text-[13px] text-[#5D4146]">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          className="font-semibold text-[#6E162B] hover:text-[#4A1021] hover:underline transition-colors"
        >
          Create an account
        </Link>
      </p>
    </div>
  )
}
