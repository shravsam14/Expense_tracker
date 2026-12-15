import { Mail } from 'lucide-react'
import { useState } from 'react'
import { AlertBanner, Button, Dialog, Input } from './ui'

export default function ForgotPasswordModal({ isOpen, onClose, initialEmail = '' }) {
  const [email, setEmail] = useState(initialEmail)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.')
      return
    }
    setError('')
    setSubmitted(true)
  }

  const handleClose = () => {
    setSubmitted(false)
    setError('')
    onClose()
  }

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleClose}
      title="Reset your password"
      description="Enter your registered email address for account recovery assistance."
    >
      {submitted ? (
        <div className="space-y-4">
          <AlertBanner
            type="info"
            message={`Password reset email delivery is not configured yet in this environment. Please contact your administrator or register a new account if needed for ${email.trim()}.`}
          />
          <Button variant="primary" fullWidth onClick={handleClose}>
            Back to Sign In
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            id="forgot-email"
            name="forgotEmail"
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            icon={Mail}
            error={error}
            required
          />
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <Button variant="outline" size="sm" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Request Reset
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
