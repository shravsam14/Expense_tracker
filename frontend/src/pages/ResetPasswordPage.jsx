import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import BrandLogo from '../components/auth/BrandLogo'
import { extractApiError } from '../services/api'
import { confirmPasswordReset, validateResetToken } from '../services/authService'

function classifyTokenFailure(message = '') {
  const lower = message.toLowerCase()
  if (lower.includes('expired')) return 'expired'
  if (lower.includes('already been used')) return 'used'
  return 'invalid'
}

function ResetPasswordContent({ token }) {
  const [viewState, setViewState] = useState(token ? 'checking' : 'invalid')
  const [statusMessage, setStatusMessage] = useState(
    token ? '' : 'This password reset link is missing a token. Please request a new reset link.',
  )
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!token) return undefined
    let cancelled = false

    validateResetToken(token)
      .then((res) => {
        if (cancelled) return
        if (res?.valid) {
          setViewState('ready')
        } else {
          setViewState('invalid')
          setStatusMessage(res?.message || 'This password reset link is invalid.')
        }
      })
      .catch((error) => {
        if (cancelled) return
        const status = error?.response?.status
        const parsed = extractApiError(
          error,
          'This password reset link is invalid or has expired.',
        )
        if (status === 429) {
          setViewState('rate_limited')
        } else {
          setViewState(classifyTokenFailure(parsed.message))
        }
        setStatusMessage(parsed.message)
      })

    return () => {
      cancelled = true
    }
  }, [token])

  const validateForm = () => {
    const errors = {}
    if (!newPassword) {
      errors.newPassword = 'New password is required.'
    } else if (newPassword.length < 8 || newPassword.length > 72) {
      errors.newPassword = 'New password must be between 8 and 72 characters.'
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your new password.'
    } else if (newPassword && confirmPassword !== newPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return

    setFormError('')
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      const response = await confirmPasswordReset({
        token,
        newPassword,
        confirmPassword,
      })
      setStatusMessage(
        response?.message ||
          'Your password has been reset successfully. You can now sign in with your new password.',
      )
      setViewState('success')
    } catch (error) {
      const status = error?.response?.status
      const parsed = extractApiError(error, 'Unable to reset your password. Please try again.')
      const hasFieldErrors = Object.keys(parsed.validationErrors || {}).length > 0

      if (hasFieldErrors) {
        setFieldErrors(parsed.validationErrors)
      }

      if (status === 400 && !hasFieldErrors) {
        const failureType = classifyTokenFailure(parsed.message)
        setStatusMessage(parsed.message)
        setViewState(failureType)
      } else {
        setFormError(parsed.message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const tokenErrorHeading = {
    expired: 'Reset Link Expired',
    used: 'Reset Link Already Used',
    rate_limited: 'Too Many Attempts',
    invalid: 'Invalid Reset Link',
  }[viewState]

  return (
    <div className="w-full">
      <div className="flex justify-center">
        <BrandLogo size="md" color="#681326" />
      </div>

      <div className="mt-4 text-center">
        <h2 className="font-auth-serif text-[27px] sm:text-[30px] font-bold tracking-tight text-[#32151B]">
          {viewState === 'success'
            ? 'Password Updated'
            : viewState === 'ready'
              ? 'Set New Password'
              : tokenErrorHeading || 'Verify Reset Link'}
        </h2>
        <p className="font-auth-sans mt-1.5 text-[13.5px] leading-relaxed text-[#6E4D52]">
          {viewState === 'checking' && 'Validating your secure password reset token...'}
          {viewState === 'ready' && 'Choose a strong password between 8 and 72 characters.'}
          {viewState === 'success' && 'Your account credentials have been updated securely.'}
          {['invalid', 'expired', 'used', 'rate_limited'].includes(viewState) &&
            'We could not continue with this password reset link.'}
        </p>
      </div>

      {viewState === 'checking' && (
        <div className="mt-8 flex flex-col items-center justify-center gap-3 py-6">
          <Loader2 className="h-7 w-7 animate-spin text-[#681326]" strokeWidth={1.8} />
          <p className="font-auth-sans text-xs font-medium text-[#5D4146]">
            Checking reset token validity...
          </p>
        </div>
      )}

      {viewState === 'success' && (
        <div className="mt-7 space-y-5">
          <div
            role="status"
            className="rounded-2xl border border-[#B99768]/45 bg-[#FAF1E8]/90 px-4 py-4 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-[#4A1021]"
                strokeWidth={1.9}
              />
              <p className="font-auth-sans text-xs leading-relaxed text-[#32151B]">
                {statusMessage}
              </p>
            </div>
          </div>

          <Link
            to="/login"
            style={{
              background: 'linear-gradient(135deg, #5A1124 0%, #4A1021 55%, #3B0A18 100%)',
            }}
            className="font-auth-sans flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-white shadow-[0_14px_28px_-10px_rgba(49,8,18,0.65)] transition-all hover:brightness-110 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A1021] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3DFCC]"
          >
            <span>Sign In Now</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
          </Link>
        </div>
      )}

      {['invalid', 'expired', 'used', 'rate_limited'].includes(viewState) && (
        <div className="mt-7 space-y-5">
          <div
            role="alert"
            className="rounded-2xl border border-[#8E243B]/35 bg-[#8E243B]/10 px-4 py-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-[#6B1325]"
                strokeWidth={1.85}
              />
              <p className="font-auth-sans text-xs font-medium leading-relaxed text-[#6B1325]">
                {statusMessage}
              </p>
            </div>
          </div>

          <Link
            to="/forgot-password"
            style={{
              background: 'linear-gradient(135deg, #5A1124 0%, #4A1021 55%, #3B0A18 100%)',
            }}
            className="font-auth-sans flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-white shadow-[0_14px_28px_-10px_rgba(49,8,18,0.65)] transition-all hover:brightness-110 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A1021] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3DFCC]"
          >
            <span>Request a New Reset Link</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
          </Link>
        </div>
      )}

      {viewState === 'ready' && (
        <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#8E243B]/35 bg-[#8E243B]/10 px-3.5 py-2.5 text-xs font-medium text-[#6B1325]"
            >
              {formError}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="reset-new-password" className="sr-only">
              New Password
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#5D363D]">
                <Lock className="h-[17px] w-[17px]" strokeWidth={1.65} />
              </span>
              <input
                id="reset-new-password"
                name="newPassword"
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value)
                  if (fieldErrors.newPassword) {
                    setFieldErrors((prev) => ({ ...prev, newPassword: '' }))
                  }
                  if (formError) setFormError('')
                }}
                placeholder="New Password"
                autoComplete="new-password"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.newPassword)}
                className={`font-auth-sans h-12 w-full rounded-xl border bg-[#FAF1E8]/85 pl-11 pr-11 text-sm text-[#32151B] placeholder:text-[#8E736D] transition-all focus:outline-none focus:ring-2 disabled:opacity-60 ${
                  fieldErrors.newPassword
                    ? 'border-[#8E243B] focus:border-[#8E243B] focus:ring-[#8E243B]/20'
                    : 'border-[#DCC4B1] focus:border-[#713044] focus:ring-[#713044]/20'
                }`}
                required
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                className="absolute inset-y-0 right-3.5 flex items-center text-[#5D363D] hover:text-[#32151B] transition-colors cursor-pointer"
              >
                {showNewPassword ? (
                  <EyeOff className="h-[17px] w-[17px]" strokeWidth={1.65} />
                ) : (
                  <Eye className="h-[17px] w-[17px]" strokeWidth={1.65} />
                )}
              </button>
            </div>
            {fieldErrors.newPassword && (
              <p className="font-auth-sans pl-1 text-xs font-medium text-[#7F1D32]">
                {fieldErrors.newPassword}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="reset-confirm-password" className="sr-only">
              Confirm New Password
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#5D363D]">
                <Lock className="h-[17px] w-[17px]" strokeWidth={1.65} />
              </span>
              <input
                id="reset-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }))
                  }
                  if (formError) setFormError('')
                }}
                placeholder="Confirm New Password"
                autoComplete="new-password"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                className={`font-auth-sans h-12 w-full rounded-xl border bg-[#FAF1E8]/85 pl-11 pr-11 text-sm text-[#32151B] placeholder:text-[#8E736D] transition-all focus:outline-none focus:ring-2 disabled:opacity-60 ${
                  fieldErrors.confirmPassword
                    ? 'border-[#8E243B] focus:border-[#8E243B] focus:ring-[#8E243B]/20'
                    : 'border-[#DCC4B1] focus:border-[#713044] focus:ring-[#713044]/20'
                }`}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute inset-y-0 right-3.5 flex items-center text-[#5D363D] hover:text-[#32151B] transition-colors cursor-pointer"
              >
                {showConfirmPassword ? (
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

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              background: 'linear-gradient(135deg, #5A1124 0%, #4A1021 55%, #3B0A18 100%)',
            }}
            className="font-auth-sans mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-white shadow-[0_14px_28px_-10px_rgba(49,8,18,0.65)] transition-all hover:brightness-110 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A1021] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3DFCC] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>{isSubmitting ? 'Updating Password...' : 'Reset Password'}</span>
            {!isSubmitting && <ArrowRight className="h-4 w-4" strokeWidth={1.9} />}
          </button>
        </form>
      )}

      {viewState !== 'success' && (
        <>
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#DEC6B3]" />
            <span className="font-auth-sans text-xs text-[#8D726B]">or</span>
            <div className="h-px flex-1 bg-[#DEC6B3]" />
          </div>

          <p className="font-auth-sans text-center text-xs sm:text-[13px] text-[#5D4146]">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 font-semibold text-[#6E162B] hover:text-[#4A1021] hover:underline transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Back to Sign In</span>
            </Link>
          </p>
        </>
      )}
    </div>
  )
}

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = (searchParams.get('token') || '').trim()

  return (
    <AuthLayout>
      <ResetPasswordContent key={token || 'missing'} token={token} />
    </AuthLayout>
  )
}
