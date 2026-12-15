import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
  CalendarClock,
  Check,
  CheckCheck,
  PiggyBank,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  SkeletonBlock,
} from '../components/ui'
import { extractApiError } from '../services/api'
import {
  acceptFamilyInvitation,
  rejectFamilyInvitation,
} from '../services/familyService'
import {
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService'

const TYPE_META = {
  BUDGET_EXCEEDED: { icon: ShieldAlert, badge: 'error', label: 'Budget Exceeded' },
  BUDGET_APPROACHING: { icon: AlertTriangle, badge: 'warning', label: 'Budget Warning' },
  EMI_UPCOMING: { icon: CalendarClock, badge: 'warning', label: 'EMI Due' },
  BILL_UPCOMING: { icon: CalendarClock, badge: 'sage', label: 'Planned Bill' },
  SAVINGS_MILESTONE: { icon: PiggyBank, badge: 'success', label: 'Savings Milestone' },
  FAMILY_INVITATION: { icon: UserPlus, badge: 'sage', label: 'Family Invitation' },
  FAMILY_INVITATION_ACCEPTED: { icon: Users, badge: 'success', label: 'Invitation Accepted' },
  FAMILY_INVITATION_REJECTED: { icon: Users, badge: 'neutral', label: 'Invitation Declined' },
  FAMILY_INVITATION_JOINED: { icon: Users, badge: 'success', label: 'Member Joined' },
  FAMILY_INVITATION_CANCELLED: { icon: Users, badge: 'neutral', label: 'Invitation Closed' },
  FAMILY_INVITATION_EXPIRED: { icon: Users, badge: 'warning', label: 'Invitation Expired' },
  FAMILY_OWNERSHIP_TRANSFERRED: { icon: Users, badge: 'success', label: 'Ownership Transferred' },
  REMINDER: { icon: Bell, badge: 'neutral', label: 'Reminder' },
}

function formatTimestamp(iso) {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export default function NotificationsPage() {
  const navigate = useNavigate()
  const [data, setData] = useState({ items: [], unreadCount: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionBanner, setActionBanner] = useState({ type: '', message: '' })
  const [busy, setBusy] = useState(false)
  const [handlingInviteId, setHandlingInviteId] = useState(null)

  const loadNotifications = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoading(true)
      setError('')
    }
    try {
      const response = await fetchNotifications()
      setData(response)
      if (!silent) setError('')
    } catch (err) {
      if (!silent) {
        setError(extractApiError(err, 'Unable to load notifications.').message)
      }
    } finally {
      if (!silent) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchNotifications()
      .then((response) => {
        if (!active) return
        setData(response)
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load notifications.').message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    const refreshSilent = () => {
      if (!document.hidden && active) loadNotifications(true)
    }
    const intervalId = window.setInterval(refreshSilent, 8000)
    window.addEventListener('et:notifications-updated', refreshSilent)
    window.addEventListener('focus', refreshSilent)

    return () => {
      active = false
      window.clearInterval(intervalId)
      window.removeEventListener('et:notifications-updated', refreshSilent)
      window.removeEventListener('focus', refreshSilent)
    }
  }, [loadNotifications])

  const unreadItems = useMemo(() => data.items.filter((n) => !n.read), [data.items])
  const readItems = useMemo(() => data.items.filter((n) => n.read), [data.items])

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id)
      await loadNotifications()
      window.dispatchEvent(new Event('et:notifications-updated'))
    } catch (err) {
      setError(extractApiError(err, 'Unable to mark notification as read.').message)
    }
  }

  const handleMarkAllRead = async () => {
    setBusy(true)
    try {
      await markAllNotificationsRead()
      await loadNotifications()
      window.dispatchEvent(new Event('et:notifications-updated'))
    } catch (err) {
      setError(extractApiError(err, 'Unable to mark all notifications as read.').message)
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await deleteNotification(id)
      await loadNotifications(true)
      window.dispatchEvent(new Event('et:notifications-updated'))
    } catch (err) {
      setError(extractApiError(err, 'Unable to delete notification.').message)
    }
  }

  const handleInviteDecision = async (item, decision) => {
    if (!item?.relatedEntityId || handlingInviteId) return
    setHandlingInviteId(item.relatedEntityId)
    setActionBanner({ type: '', message: '' })
    try {
      if (decision === 'accept') {
        const joined = await acceptFamilyInvitation({ invitationId: item.relatedEntityId })
        setActionBanner({
          type: 'success',
          message: `You joined "${joined.familyName}". Family workspace and members list updated.`,
        })
      } else {
        await rejectFamilyInvitation(item.relatedEntityId)
        setActionBanner({
          type: 'success',
          message: 'Family invitation declined.',
        })
      }
      await loadNotifications(true)
      window.dispatchEvent(new Event('et:notifications-updated'))
      window.dispatchEvent(new Event('et:family-updated'))
    } catch (err) {
      setActionBanner({
        type: 'error',
        message: extractApiError(err, 'Unable to process family invitation.').message,
      })
    } finally {
      setHandlingInviteId(null)
    }
  }

  const renderItem = (item) => {
    const meta = TYPE_META[item.notificationType] || TYPE_META.REMINDER
    const Icon = meta.icon
    const isPendingInvite =
      item.notificationType === 'FAMILY_INVITATION' && Boolean(item.relatedEntityId)
    const inviteBusy = handlingInviteId === item.relatedEntityId

    return (
      <Card
        key={item.id}
        className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          !item.read ? 'border-[var(--et-sage)]' : 'opacity-85'
        }`}
      >
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--et-border)] bg-[var(--et-elevated)] text-[var(--et-sage)]">
            <Icon className="h-4 w-4" />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-[var(--et-text)] break-words">{item.title}</p>
              <Badge variant={meta.badge}>{meta.label}</Badge>
              {!item.read && <Badge variant="sage" dot>Unread</Badge>}
            </div>
            <p className="text-xs sm:text-sm text-[var(--et-muted)] leading-relaxed">
              {item.message}
            </p>
            <p className="text-[11px] text-[var(--et-muted)]">
              {formatTimestamp(item.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
          {isPendingInvite && (
            <>
              <Button
                variant="primary"
                size="sm"
                loading={inviteBusy}
                onClick={() => handleInviteDecision(item, 'accept')}
              >
                <Check className="h-3.5 w-3.5" />
                <span>Accept</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={inviteBusy}
                onClick={() => handleInviteDecision(item, 'reject')}
              >
                <X className="h-3.5 w-3.5" />
                <span>Reject</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/family')}
              >
                <span>View Family</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
          {!item.read && !isPendingInvite && (
            <Button variant="secondary" size="sm" onClick={() => handleMarkRead(item.id)}>
              <Check className="h-3.5 w-3.5" />
              <span>Mark read</span>
            </Button>
          )}
          {item.notificationType === 'FAMILY_INVITATION_ACCEPTED' && (
            <Link
              to="/family"
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--et-border)] px-3 py-1.5 text-xs font-semibold text-[var(--et-sage)] hover:border-[var(--et-sage)]"
            >
              <span>Open Family</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => handleDelete(item.id)}
            aria-label={`Delete ${item.title}`}
            className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-error-bg)] hover:text-[var(--et-error)] transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--et-sage)]">
            Alert Center
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium tracking-tight text-[var(--et-text)]">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[var(--et-muted)]">
            Deduplicated alerts for family invitations, budget thresholds, upcoming EMIs, planned bills, and savings milestones.
          </p>
        </div>

        {unreadItems.length > 0 && (
          <Button variant="primary" size="sm" loading={busy} onClick={handleMarkAllRead}>
            <CheckCheck className="h-4 w-4" />
            <span>Mark all as read ({data.unreadCount})</span>
          </Button>
        )}
      </div>

      <AlertBanner type={actionBanner.type || 'success'} message={actionBanner.message} />

      {isLoading ? (
        <div className="space-y-3">
          <SkeletonBlock className="h-20 w-full" />
          <SkeletonBlock className="h-20 w-full" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to load notifications" message={error} onRetry={loadNotifications} />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title="You're all caught up"
          description="No budget warnings, upcoming EMIs, planned bill reminders, or milestone alerts are waiting right now."
        />
      ) : (
        <div className="space-y-6">
          {unreadItems.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--et-sage)]">
                Unread ({unreadItems.length})
              </h2>
              <div className="space-y-2.5">{unreadItems.map(renderItem)}</div>
            </section>
          )}

          {readItems.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                Read History ({readItems.length})
              </h2>
              <div className="space-y-2.5">{readItems.map(renderItem)}</div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
