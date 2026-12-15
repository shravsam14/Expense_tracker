import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import BrandLogo from '../components/auth/BrandLogo'
import { useAuth } from '../hooks/useAuth'
import { extractApiError } from '../services/api'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (formError) setFormError('')
  }

  const validate = () => {
    const errors = {}
    if (!formData.fullName.trim()) {
      errors.fullName = 'Full name is required.'
    } else if (formData.fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.'
    }

    if (!formData.email.trim()) {
      errors.email = 'Email address is required.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address.'
    }

    if (!formData.password) {
      errors.password = 'Password is required.'
    } else if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.'
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.'
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.'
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
      await register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
      })
      navigate('/', { replace: true })
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to create account. Please try again.')
      if (Object.keys(parsed.validationErrors).length > 0) {
        setFieldErrors(parsed.validationErrors)
      }
      setFormError(parsed.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputBaseClass = (hasError) =>
    `font-auth-sans h-11.5 w-full rounded-xl border bg-[#FAF1E8]/85 pl-11 text-sm text-[#32151B] placeholder:text-[#8E736D] transition-all focus:outline-none focus:ring-2 disabled:opacity-60 ${
      hasError
        ? 'border-[#8E243B] focus:border-[#8E243B] focus:ring-[#8E243B]/20'
        : 'border-[#DCC4B1] focus:border-[#713044] focus:ring-[#713044]/20'
    }`

  return (
    <AuthLayout>
      <div className="w-full">
        {/* Centered Burgundy Brand Emblem */}
        <div className="flex justify-center">
          <BrandLogo size="md" color="#681326" />
        </div>

        {/* Heading & Subtitle */}
        <div className="mt-3.5 text-center">
          <h2 className="font-auth-serif text-[26px] sm:text-[29px] font-bold tracking-tight text-[#32151B]">
            Create Account
          </h2>
          <p className="font-auth-sans mt-1 text-[13px] text-[#6E4D52]">
            Begin your personal financial journey
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#8E243B]/35 bg-[#8E243B]/10 px-3.5 py-2.5 text-xs font-medium text-[#6B1325]"
            >
              {formError}
            </div>
          )}

          {/* Full Name */}
          <div className="space-y-1">
            <label htmlFor="register-full-name" className="sr-only">
              Full Name
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#5D363D]">
                <User className="h-[17px] w-[17px]" strokeWidth={1.65} />
              </span>
              <input
                id="register-full-name"
                name="fullName"
                type="text"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Full Name"
                autoComplete="name"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.fullName)}
                className={`${inputBaseClass(fieldErrors.fullName)} pr-4`}
                required
              />
            </div>
            {fieldErrors.fullName && (
              <p className="font-auth-sans pl-1 text-xs font-medium text-[#7F1D32]">
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-1">
            <label htmlFor="register-email" className="sr-only">
              Email Address
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#5D363D]">
                <Mail className="h-[17px] w-[17px]" strokeWidth={1.65} />
              </span>
              <input
                id="register-email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Email Address"
                autoComplete="email"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.email)}
                className={`${inputBaseClass(fieldErrors.email)} pr-4`}
                required
              />
            </div>
            {fieldErrors.email && (
              <p className="font-auth-sans pl-1 text-xs font-medium text-[#7F1D32]">
                {fieldErrors.email}
              </p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label htmlFor="register-password" className="sr-only">
              Password
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#5D363D]">
                <Lock className="h-[17px] w-[17px]" strokeWidth={1.65} />
              </span>
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={handleChange}
                placeholder="Password (min. 8 characters)"
                autoComplete="new-password"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.password)}
                className={`${inputBaseClass(fieldErrors.password)} pr-11`}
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

          {/* Confirm Password */}
          <div className="space-y-1">
            <label htmlFor="register-confirm-password" className="sr-only">
              Confirm Password
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#5D363D]">
                <Lock className="h-[17px] w-[17px]" strokeWidth={1.65} />
              </span>
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm Password"
                autoComplete="new-password"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                className={`${inputBaseClass(fieldErrors.confirmPassword)} pr-11`}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute inset-y-0 right-3.5 flex items-center text-[#5D363D] hover:text-[#32151B] transition-colors cursor-pointer"
              >
                {showConfirm ? (
                  <EyeOff className="h-[17px] w-[17px]" strokeWidth={1.65} />
                ) : (
                  <Eye className="h-[17px] w-[17px]" strokeWidth={1.65} />
                )}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p className="font-auth-sans pl-1 text-xs font-medium text-[#7F1D32]">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          {/* Deep Burgundy Create Account Pill Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              background:
                'linear-gradient(90deg, #4A1021 0%, #6B172D 50%, #4A1021 100%)',
            }}
            className="font-auth-sans mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-white shadow-[0_14px_28px_-10px_rgba(49,8,18,0.65)] transition-all hover:brightness-110 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A1021] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3DFCC] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
            {!isSubmitting && <ArrowRight className="h-4 w-4" strokeWidth={1.9} />}
          </button>
        </form>

        {/* Subtle Divider */}
        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#DEC6B3]" />
          <span className="font-auth-sans text-xs text-[#8D726B]">or</span>
          <div className="h-px flex-1 bg-[#DEC6B3]" />
        </div>

        {/* Sign In Link */}
        <p className="font-auth-sans text-center text-xs sm:text-[13px] text-[#5D4146]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#6E162B] hover:text-[#4A1021] hover:underline transition-colors"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
