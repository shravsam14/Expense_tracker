import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Mail } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import BrandLogo from '../components/auth/BrandLogo'
import { extractApiError } from '../services/api'
import { requestPasswordReset } from '../services/authService'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [formError, setFormError] = useState('')
  const [isUnconfigured, setIsUnconfigured] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validateEmail = (value) => {
    const trimmed = value.trim()
    if (!trimmed) {
      return 'Email address is required.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return 'Please enter a valid email address.'
    }
    return ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return

    setFormError('')
    setIsUnconfigured(false)

    const validationError = validateEmail(email)
    if (validationError) {
      setFieldError(validationError)
      return
    }

    setIsSubmitting(true)
    try {
      const response = await requestPasswordReset(email.trim())
      setSuccessMessage(
        response?.message ||
          'If an account exists for that email address, a password reset link has been sent.',
      )
    } catch (error) {
      const status = error?.response?.status
      const parsed = extractApiError(
        error,
        'Unable to process your password reset request right now.',
      )
      if (parsed.validationErrors?.email) {
        setFieldError(parsed.validationErrors.email)
      }
      setIsUnconfigured(status === 503)
      setFormError(parsed.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <div className="w-full">
        <div className="flex justify-center">
          <BrandLogo size="md" color="#681326" />
        </div>

        <div className="mt-4 text-center">
          <h2 className="font-auth-serif text-[27px] sm:text-[30px] font-bold tracking-tight text-[#32151B]">
            Forgot Password?
          </h2>
          <p className="font-auth-sans mt-1.5 text-[13.5px] leading-relaxed text-[#6E4D52]">
            {successMessage
              ? 'Check your inbox for further instructions'
              : 'Enter your registered email address to receive a single-use reset link.'}
          </p>
        </div>

        {successMessage ? (
          <div className="mt-7 space-y-5">
            <div
              role="status"
              className="rounded-2xl border border-[#B99768]/45 bg-[#FAF1E8]/90 px-4 py-4 text-left shadow-sm"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#4A1021]"
                  strokeWidth={1.9}
                />
                <div className="space-y-1.5">
                  <p className="font-auth-sans text-[13.5px] font-semibold text-[#32151B]">
                    Reset Request Received
                  </p>
                  <p className="font-auth-sans text-xs leading-relaxed text-[#5D4146]">
                    {successMessage}
                  </p>
                  <p className="font-auth-sans text-[11.5px] leading-relaxed text-[#7C5D62]">
                    For your security, reset links expire after 15 minutes and can only be used once.
                  </p>
                </div>
              </div>
            </div>

            <Link
              to="/login"
              style={{
                background: 'linear-gradient(135deg, #5A1124 0%, #4A1021 55%, #3B0A18 100%)',
              }}
              className="font-auth-sans flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-white shadow-[0_14px_28px_-10px_rgba(49,8,18,0.65)] transition-all hover:brightness-110 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A1021] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3DFCC]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.9} />
              <span>Back to Sign In</span>
            </Link>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setSuccessMessage('')
                  setFormError('')
                  setIsUnconfigured(false)
                }}
                className="font-auth-sans text-xs font-semibold text-[#6E162B] hover:text-[#4A1021] hover:underline transition-colors cursor-pointer"
              >
                Use a different email address
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            {formError && (
              <div
                role="alert"
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium leading-relaxed ${
                  isUnconfigured
                    ? 'border-[#B99768]/60 bg-[#B99768]/15 text-[#4A1021]'
                    : 'border-[#8E243B]/35 bg-[#8E243B]/10 text-[#6B1325]'
                }`}
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <div>
                    {isUnconfigured && (
                      <p className="font-semibold">Email delivery is not configured yet</p>
                    )}
                    <p>{formError}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="forgot-email" className="sr-only">
                Email Address
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#5D363D]">
                  <Mail className="h-[17px] w-[17px]" strokeWidth={1.65} />
                </span>
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (fieldError) setFieldError('')
                    if (formError) {
                      setFormError('')
                      setIsUnconfigured(false)
                    }
                  }}
                  placeholder="Email Address"
                  autoComplete="email"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldError)}
                  className={`font-auth-sans h-12 w-full rounded-xl border bg-[#FAF1E8]/85 pl-11 pr-4 text-sm text-[#32151B] placeholder:text-[#8E736D] transition-all focus:outline-none focus:ring-2 disabled:opacity-60 ${
                    fieldError
                      ? 'border-[#8E243B] focus:border-[#8E243B] focus:ring-[#8E243B]/20'
                      : 'border-[#DCC4B1] focus:border-[#713044] focus:ring-[#713044]/20'
                  }`}
                  required
                />
              </div>
              {fieldError && (
                <p className="font-auth-sans pl-1 text-xs font-medium text-[#7F1D32]">
                  {fieldError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                background: 'linear-gradient(135deg, #5A1124 0%, #4A1021 55%, #3B0A18 100%)',
              }}
              className="font-auth-sans mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-white shadow-[0_14px_28px_-10px_rgba(49,8,18,0.65)] transition-all hover:brightness-110 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A1021] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3DFCC] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>{isSubmitting ? 'Sending Reset Link...' : 'Send Reset Link'}</span>
              {!isSubmitting && <ArrowRight className="h-4 w-4" strokeWidth={1.9} />}
            </button>
          </form>
        )}

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#DEC6B3]" />
          <span className="font-auth-sans text-xs text-[#8D726B]">or</span>
          <div className="h-px flex-1 bg-[#DEC6B3]" />
        </div>

        <p className="font-auth-sans text-center text-xs sm:text-[13px] text-[#5D4146]">
          Remembered your password?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#6E162B] hover:text-[#4A1021] hover:underline transition-colors"
          >
            Back to Sign In
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
