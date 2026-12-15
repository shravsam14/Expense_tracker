import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  ChevronDown,
  LayoutGrid,
  Loader2,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ALL_NAV_ITEMS,
  MOBILE_PRIMARY_PATHS,
  SIDEBAR_NAV_GROUPS,
  SIDEBAR_NAV_ITEMS,
} from '../config/navigation'
import { useAuth } from '../hooks/useAuth'
import { extractApiError } from '../services/api'
import {
  acceptFamilyInvitation,
  fetchMyInvitations,
  rejectFamilyInvitation,
} from '../services/familyService'
import {
  fetchNotifications,
  fetchUnreadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService'
import BrandLogo from './auth/BrandLogo'
import { ConfirmDialog } from './ui'

function formatNotifDate(iso) {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export default function AppShell({ children }) {
  const { user, avatarUrl, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarDrawerOpen, setSidebarDrawerOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [notificationMenuOpen, setNotificationMenuOpen] = useState(false)
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [recentNotifications, setRecentNotifications] = useState([])
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [pendingInvitesCount, setPendingInvitesCount] = useState(0)
  const [handlingInviteId, setHandlingInviteId] = useState(null)
  const [notifFeedback, setNotifFeedback] = useState('')

  const profileMenuRef = useRef(null)
  const profileTriggerRef = useRef(null)
  const notificationMenuRef = useRef(null)
  const notificationTriggerRef = useRef(null)
  const notificationMenuOpenRef = useRef(false)
  const menuItemRefs = useRef([])
  const mainScrollRef = useRef(null)

  useEffect(() => {
    notificationMenuOpenRef.current = notificationMenuOpen
  }, [notificationMenuOpen])

  const refreshLiveStatus = useCallback(async () => {
    if (document.hidden) return
    try {
      const [unreadRes, invitesRes] = await Promise.all([
        fetchUnreadNotifications(),
        fetchMyInvitations(),
      ])
      setUnreadCount(Number(unreadRes?.unreadCount || 0))
      setPendingInvitesCount(Array.isArray(invitesRes) ? invitesRes.length : 0)
      if (notificationMenuOpenRef.current) {
        const fullRes = await fetchNotifications()
        setRecentNotifications(fullRes?.items || [])
      }
    } catch {
      // Keep previous counts cleanly on transient network failures
    }
  }, [])

  useEffect(() => {
    const initialTimer = window.setTimeout(refreshLiveStatus, 0)
    const intervalId = window.setInterval(refreshLiveStatus, 8000)
    const handleVisibility = () => {
      if (!document.hidden) refreshLiveStatus()
    }
    window.addEventListener('et:notifications-updated', refreshLiveStatus)
    window.addEventListener('et:family-updated', refreshLiveStatus)
    window.addEventListener('focus', refreshLiveStatus)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.clearTimeout(initialTimer)
      window.clearInterval(intervalId)
      window.removeEventListener('et:notifications-updated', refreshLiveStatus)
      window.removeEventListener('et:family-updated', refreshLiveStatus)
      window.removeEventListener('focus', refreshLiveStatus)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [location.pathname, refreshLiveStatus])

  useEffect(() => {
    if (!location.hash && mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'auto' })
    }
  }, [location.pathname, location.hash])

  useEffect(() => {
    if (!profileMenuOpen && !notificationMenuOpen) return undefined
    const handleOutsideClick = (event) => {
      if (
        profileMenuOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setProfileMenuOpen(false)
      }
      if (
        notificationMenuOpen &&
        notificationMenuRef.current &&
        !notificationMenuRef.current.contains(event.target)
      ) {
        setNotificationMenuOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (profileMenuOpen) {
          setProfileMenuOpen(false)
          profileTriggerRef.current?.focus()
        }
        if (notificationMenuOpen) {
          setNotificationMenuOpen(false)
          notificationTriggerRef.current?.focus()
        }
      }
    }
    window.addEventListener('mousedown', handleOutsideClick)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [profileMenuOpen, notificationMenuOpen])

  const loadNotificationPopover = useCallback(async () => {
    setNotificationsLoading(true)
    try {
      const res = await fetchNotifications()
      setRecentNotifications(res?.items || [])
      setUnreadCount(Number(res?.unreadCount || 0))
    } catch {
      // Keep previous list cleanly
    } finally {
      setNotificationsLoading(false)
    }
  }, [])

  const handleToggleNotificationMenu = () => {
    const nextOpen = !notificationMenuOpen
    setProfileMenuOpen(false)
    setNotificationMenuOpen(nextOpen)
    if (nextOpen) {
      loadNotificationPopover()
    }
  }

  const handleMarkSingleRead = async (id) => {
    try {
      await markNotificationRead(id)
      await loadNotificationPopover()
      window.dispatchEvent(new Event('et:notifications-updated'))
    } catch {
      // Ignore transient mark-read failure
    }
  }

  const handleMarkAllReadInPopover = async () => {
    try {
      await markAllNotificationsRead()
      await loadNotificationPopover()
      window.dispatchEvent(new Event('et:notifications-updated'))
    } catch {
      // Ignore transient mark-all failure
    }
  }

  const handleInviteDecisionFromPopover = async (notif, decision) => {
    if (!notif?.relatedEntityId || handlingInviteId) return
    setHandlingInviteId(notif.relatedEntityId)
    setNotifFeedback('')
    try {
      if (decision === 'accept') {
        const joined = await acceptFamilyInvitation({ invitationId: notif.relatedEntityId })
        setNotifFeedback(`Joined "${joined.familyName}".`)
      } else {
        await rejectFamilyInvitation(notif.relatedEntityId)
        setNotifFeedback('Invitation declined.')
      }
      await Promise.all([loadNotificationPopover(), refreshLiveStatus()])
      window.dispatchEvent(new Event('et:notifications-updated'))
      window.dispatchEvent(new Event('et:family-updated'))
    } catch (err) {
      setNotifFeedback(extractApiError(err, 'Unable to process invitation.').message)
    } finally {
      setHandlingInviteId(null)
    }
  }

  const currentNav =
    ALL_NAV_ITEMS.find((item) => item.path === location.pathname) || ALL_NAV_ITEMS[0]

  const mobilePrimaryItems = SIDEBAR_NAV_ITEMS.filter((item) =>
    MOBILE_PRIMARY_PATHS.includes(item.path),
  )

  const displayName = user?.fullName || user?.email || 'Account'
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')

  const handleConfirmLogout = () => {
    setLogoutDialogOpen(false)
    setMobileMenuOpen(false)
    setSidebarDrawerOpen(false)
    setProfileMenuOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  const handleProfileMenuKeyDown = (event, index) => {
    const items = menuItemRefs.current.filter(Boolean)
    if (items.length === 0) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      items[(index + 1) % items.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      items[(index - 1 + items.length) % items.length]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      items[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      items[items.length - 1]?.focus()
    }
  }

  const navigateFromProfile = (targetPath) => {
    setProfileMenuOpen(false)
    navigate(targetPath)
  }

  const renderSidebarContent = (onNavigate) => (
    <div className="flex h-full flex-col justify-between px-4 py-6">
      <div>
        {/* Stacked Burgundy Brand Emblem & Serif Wordmark */}
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex flex-col items-center text-center pt-1 pb-6 focus:outline-none group"
        >
          <BrandLogo size="lg" color="#F3DFCC" />
          <span className="font-display mt-2.5 text-[21px] font-medium tracking-tight text-[#F8EBDD] group-hover:text-[#D8B58A] transition-colors">
            ExpenseTracker
          </span>
        </NavLink>

        {/* Main 9-Item Vertical Sidebar Navigation (Notifications & Settings in Header) */}
        <nav aria-label="Main navigation" className="space-y-1">
          {SIDEBAR_NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path

            return (
              <NavLink
                key={item.id}
                to={item.path}
                onClick={onNavigate}
                className={`group relative flex items-center gap-3 rounded-full px-4 py-2.5 text-[13.5px] transition-all duration-150 ${
                  isActive
                    ? 'font-semibold text-[#32151B] shadow-[0_8px_20px_-8px_rgba(14,2,5,0.6)]'
                    : 'font-medium text-[#EBD9CE]/85 hover:bg-[#4A1021]/65 hover:text-[#F8EBDD]'
                }`}
                style={
                  isActive
                    ? {
                        background:
                          'linear-gradient(90deg, #FBF3EA 0%, #F3DFCC 100%)',
                      }
                    : undefined
                }
              >
                <Icon
                  className={`h-[17px] w-[17px] shrink-0 ${
                    isActive
                      ? 'text-[#4A1021]'
                      : 'text-[#D8B58A]/85 group-hover:text-[#F3DFCC]'
                  }`}
                  strokeWidth={1.8}
                />
                <span className="truncate flex-1">{item.label}</span>
                {item.id === 'family' && pendingInvitesCount > 0 && (
                  <span
                    title={`${pendingInvitesCount} pending family invitation${pendingInvitesCount > 1 ? 's' : ''}`}
                    className={`relative flex h-2.5 w-2.5 shrink-0 items-center justify-center rounded-full ${
                      isActive ? 'bg-[#A82B44]' : 'bg-[#D94662] ring-2 ring-[#D8B58A]/65'
                    }`}
                  >
                    <span className="sr-only">
                      {pendingInvitesCount} pending family invitation
                    </span>
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>
      </div>

      {/* Bottom Decorative Brand Tagline */}
      <div className="relative pt-6 mt-4">
        <svg
          aria-hidden="true"
          viewBox="0 0 200 44"
          fill="none"
          className="pointer-events-none w-full h-9 opacity-45"
        >
          <path
            d="M -10 38 C 46 6, 130 6, 188 32"
            stroke="#B99768"
            strokeWidth="0.9"
          />
        </svg>
        <div className="px-2 space-y-1.5">
          <p className="font-display italic text-[13.5px] leading-snug text-[#D6BFB5]">
            Better Decisions.
            <br />
            A Wealthier You.
          </p>
          <span aria-hidden="true" className="inline-block text-xs text-[#D8B58A]/80">
            ✦
          </span>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen lg:h-screen w-full lg:overflow-hidden overflow-x-hidden flex bg-[var(--et-bg)] text-[var(--et-text)]">
      {/* Desktop Fixed Left Burgundy Sidebar */}
      <aside
        aria-label="Workspace sidebar"
        className="hidden lg:flex lg:flex-col w-[234px] shrink-0 h-full overflow-y-auto no-scrollbar border-r border-[#713044]/40"
        style={{ background: 'var(--et-sidebar-bg)' }}
      >
        {renderSidebarContent(undefined)}
      </aside>

      {/* Right Column: Fixed Header + Independently Vertically Scrollable Content */}
      <div
        className="relative flex-1 min-w-0 flex flex-col lg:h-full lg:overflow-hidden overflow-x-hidden"
        style={{ background: 'var(--et-app-canvas-bg)' }}
      >
        {/* Subtle Architectural Arch Ambient Curve in Upper-Right Backdrop */}
        <svg
          aria-hidden="true"
          viewBox="0 0 700 420"
          fill="none"
          className="pointer-events-none select-none hidden md:block absolute top-0 right-0 w-[620px] h-[360px] opacity-35"
        >
          <path
            d="M 120 420 C 120 140, 310 -10, 680 -10"
            stroke="#D8B58A"
            strokeOpacity="0.28"
            strokeWidth="1.5"
          />
          <path
            d="M 190 420 C 190 175, 360 28, 700 28 L 700 420 Z"
            fill="url(#topArchGlow)"
          />
          <defs>
            <radialGradient id="topArchGlow" cx="35%" cy="28%" r="70%">
              <stop offset="0%" stopColor="#D8B58A" stopOpacity="0.22" />
              <stop offset="65%" stopColor="#713044" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#310812" stopOpacity="0" />
            </radialGradient>
          </defs>
        </svg>

        {/* Top Utility Command Bar */}
        <header className="relative z-30 shrink-0 w-full px-4 sm:px-6 lg:px-10 pt-4 pb-2 flex items-center justify-between gap-3">
          {/* Tablet & Mobile Brand + Drawer Trigger */}
          <div className="flex items-center gap-3 lg:hidden min-w-0">
            <button
              type="button"
              onClick={() => setSidebarDrawerOpen(true)}
              aria-label="Open navigation sidebar"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--et-border)] bg-[var(--et-surface)]/90 text-[var(--et-text)] hover:border-[var(--et-sage)] transition-colors cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <NavLink to="/" className="flex items-center gap-2.5 min-w-0">
              <BrandLogo size="sm" color="#F3DFCC" />
              <span className="font-display text-lg font-medium text-[var(--et-text)] truncate">
                ExpenseTracker
              </span>
            </NavLink>
          </div>

          {/* Desktop subtle location pill on non-Dashboard pages */}
          <div className="hidden lg:flex items-center gap-2 min-w-0">
            {location.pathname !== '/' && (
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--et-border)] bg-[var(--et-surface)]/75 px-3.5 py-1.5 text-xs font-medium text-[var(--et-muted)]">
                <span>{currentNav.groupLabel}</span>
                <span className="text-[var(--et-border-strong)]">/</span>
                <span className="font-semibold text-[var(--et-text)]">{currentNav.label}</span>
              </span>
            )}
          </div>

          {/* Top-Right Controls: Notification Bell Dropdown, Profile Dropdown */}
          <div className="flex items-center gap-2.5 sm:gap-3 ml-auto shrink-0">
            {/* Notification Bell Dropdown */}
            <div ref={notificationMenuRef} className="relative">
              <button
                ref={notificationTriggerRef}
                type="button"
                onClick={handleToggleNotificationMenu}
                aria-expanded={notificationMenuOpen}
                aria-haspopup="true"
                aria-controls="notifications-dropdown-panel"
                aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
                className={`relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--et-sage)] cursor-pointer ${
                  notificationMenuOpen || location.pathname === '/notifications'
                    ? 'border-[var(--et-sage)] bg-[var(--et-sage-soft)] text-[var(--et-sage)]'
                    : 'border-[var(--et-border)] bg-[var(--et-surface)]/80 text-[var(--et-text)] hover:border-[var(--et-sage)]'
                }`}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#A82B44] px-1 text-[10px] font-bold text-[#F8EBDD] ring-2 ring-[var(--et-bg)]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notificationMenuOpen && (
                  <motion.div
                    id="notifications-dropdown-panel"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    role="region"
                    aria-label="Recent notifications"
                    className="absolute right-0 mt-2 w-[330px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--et-border)] bg-[var(--et-surface)] shadow-[var(--et-shadow-float)] z-50 overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--et-border)]">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[var(--et-text)]">
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <span className="rounded-full bg-[#A82B44] px-2 py-0.5 text-[10px] font-bold text-[#F8EBDD]">
                            {unreadCount} new
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllReadInPopover}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--et-sage)] hover:underline cursor-pointer"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          <span>Mark all read</span>
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-[var(--et-border)]">
                      {notifFeedback && (
                        <div className="bg-[var(--et-sage-soft)] px-4 py-2 text-[11px] font-semibold text-[var(--et-sage)]">
                          {notifFeedback}
                        </div>
                      )}
                      {notificationsLoading ? (
                        <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--et-muted)]">
                          <Loader2 className="h-4 w-4 animate-spin text-[var(--et-sage)]" />
                          <span>Loading alerts...</span>
                        </div>
                      ) : recentNotifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                          <BellOff className="h-6 w-6 text-[var(--et-muted)] mb-2" />
                          <p className="text-xs font-semibold text-[var(--et-text)]">
                            You&apos;re all caught up
                          </p>
                          <p className="mt-1 text-[11px] text-[var(--et-muted)]">
                            Budget warnings, upcoming EMIs, and family invitations appear here.
                          </p>
                        </div>
                      ) : (
                        recentNotifications.slice(0, 6).map((notif) => {
                          const isPendingInvite =
                            notif.notificationType === 'FAMILY_INVITATION' &&
                            Boolean(notif.relatedEntityId)
                          const inviteBusy = handlingInviteId === notif.relatedEntityId

                          return (
                            <div
                              key={notif.id}
                              className={`px-4 py-3 transition-colors ${
                                notif.read
                                  ? 'bg-transparent opacity-75'
                                  : 'bg-[var(--et-sage-soft)]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    {!notif.read && (
                                      <span
                                        aria-hidden="true"
                                        className="h-2 w-2 rounded-full bg-[var(--et-sage)] shrink-0"
                                      />
                                    )}
                                    <p className="text-xs font-semibold text-[var(--et-text)] truncate">
                                      {notif.title}
                                    </p>
                                  </div>
                                  <p className="mt-1 text-[11px] text-[var(--et-muted)] line-clamp-2 leading-relaxed">
                                    {notif.message}
                                  </p>
                                  <p className="mt-1 text-[10px] text-[var(--et-muted)]">
                                    {formatNotifDate(notif.createdAt)}
                                  </p>

                                  {isPendingInvite && (
                                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        disabled={inviteBusy}
                                        onClick={() => handleInviteDecisionFromPopover(notif, 'accept')}
                                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--et-btn-primary-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--et-btn-primary-text)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
                                      >
                                        <Check className="h-3 w-3" />
                                        <span>Accept</span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={inviteBusy}
                                        onClick={() => handleInviteDecisionFromPopover(notif, 'reject')}
                                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--et-border)] bg-[var(--et-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--et-error)] hover:bg-[var(--et-error-bg)] disabled:opacity-50 cursor-pointer"
                                      >
                                        <X className="h-3 w-3" />
                                        <span>Decline</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setNotificationMenuOpen(false)
                                          navigate('/family')
                                        }}
                                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--et-sage)] hover:underline cursor-pointer"
                                      >
                                        <span>View</span>
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {!notif.read && !isPendingInvite && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkSingleRead(notif.id)}
                                    title="Mark as read"
                                    aria-label={`Mark "${notif.title}" as read`}
                                    className="rounded-lg border border-[var(--et-border)] bg-[var(--et-surface)] p-1.5 text-[var(--et-sage)] hover:border-[var(--et-sage)] transition-colors shrink-0 cursor-pointer"
                                  >
                                    <Check className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setNotificationMenuOpen(false)
                        navigate('/notifications')
                      }}
                      className="w-full flex items-center justify-center gap-1.5 border-t border-[var(--et-border)] bg-[var(--et-subtle)] px-4 py-2.5 text-xs font-semibold text-[var(--et-sage)] hover:bg-[var(--et-elevated)] transition-colors cursor-pointer"
                    >
                      <span>View All Notifications</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Profile Pill Dropdown */}
            <div ref={profileMenuRef} className="relative">
              <button
                ref={profileTriggerRef}
                type="button"
                onClick={() => {
                  setNotificationMenuOpen(false)
                  setProfileMenuOpen((prev) => !prev)
                }}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                aria-controls="profile-dropdown-menu"
                aria-label="Open profile and account menu"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--et-border)] bg-[var(--et-surface)]/80 pl-1.5 pr-3 py-1 hover:border-[var(--et-sage)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--et-sage)] transition-colors cursor-pointer"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={`${displayName} avatar`}
                    className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-[#D8B58A]/40"
                  />
                ) : (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#713044] text-xs font-bold text-[#F8EBDD]">
                    {initials}
                  </span>
                )}
                <span className="hidden sm:inline max-w-[130px] truncate text-xs font-semibold text-[var(--et-text)]">
                  {displayName}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[var(--et-muted)] transition-transform duration-150 ${
                    profileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    id="profile-dropdown-menu"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    role="menu"
                    aria-label="Account and settings menu"
                    className="absolute right-0 mt-2 w-60 rounded-2xl border border-[var(--et-border)] bg-[var(--et-surface)] p-2 shadow-[var(--et-shadow-float)] z-50"
                  >
                    <div className="px-3 py-2 border-b border-[var(--et-border)] mb-1">
                      <p className="text-xs font-bold text-[var(--et-text)] truncate">
                        {displayName}
                      </p>
                      <p className="text-[11px] text-[var(--et-muted)] truncate">
                        {user?.email}
                      </p>
                    </div>

                    <button
                      ref={(el) => {
                        menuItemRefs.current[0] = el
                      }}
                      type="button"
                      role="menuitem"
                      onClick={() => navigateFromProfile('/settings')}
                      onKeyDown={(e) => handleProfileMenuKeyDown(e, 0)}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--et-text)] hover:bg-[var(--et-elevated)] focus:bg-[var(--et-elevated)] focus:outline-none transition-colors cursor-pointer"
                    >
                      <Settings className="h-3.5 w-3.5 text-[var(--et-sage)] shrink-0" />
                      <span>Profile &amp; Settings</span>
                    </button>

                    <div className="my-1 h-px bg-[var(--et-border)]" />

                    <button
                      ref={(el) => {
                        menuItemRefs.current[1] = el
                      }}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false)
                        setLogoutDialogOpen(true)
                      }}
                      onKeyDown={(e) => handleProfileMenuKeyDown(e, 1)}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--et-error)] hover:bg-[var(--et-error-bg)] focus:bg-[var(--et-error-bg)] focus:outline-none transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5 shrink-0" />
                      <span>Sign Out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Dedicated Independently Scrollable Main Content Workspace */}
        <main
          ref={mainScrollRef}
          className="relative z-10 flex-1 min-w-0 lg:overflow-y-auto overflow-x-hidden lg:[scrollbar-gutter:stable] pb-24 md:pb-12"
        >
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="mx-auto w-full max-w-[1280px] min-w-0 px-4 sm:px-6 lg:px-10 py-4 sm:py-6"
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Tablet/Mobile Slide-Over Burgundy Sidebar Drawer */}
      <AnimatePresence>
        {sidebarDrawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarDrawerOpen(false)}
              className="fixed inset-0 backdrop-blur-xs"
              style={{ backgroundColor: 'var(--et-backdrop)' }}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="relative z-10 w-[260px] max-w-[82vw] h-full overflow-y-auto border-r border-[#713044]/50 shadow-[var(--et-shadow-float)]"
              style={{ background: 'var(--et-sidebar-bg)' }}
            >
              <button
                type="button"
                onClick={() => setSidebarDrawerOpen(false)}
                aria-label="Close sidebar"
                className="absolute top-4 right-3 rounded-xl p-2 text-[#D4BCB1] hover:bg-[#4A1021] hover:text-[#F8EBDD] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              {renderSidebarContent(() => setSidebarDrawerOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Dock */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--et-border)] bg-[var(--et-surface)]/95 backdrop-blur-md px-2 py-1.5"
      >
        <div className="grid grid-cols-5 gap-1">
          {mobilePrimaryItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <NavLink
                key={item.id}
                to={item.path}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--et-sage-soft)] text-[var(--et-sage)] font-semibold'
                    : 'text-[var(--et-muted)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate max-w-[64px]">{item.label}</span>
              </NavLink>
            )
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
              !MOBILE_PRIMARY_PATHS.includes(location.pathname)
                ? 'bg-[var(--et-sage-soft)] text-[var(--et-sage)] font-semibold'
                : 'text-[var(--et-muted)]'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>Modules</span>
            {pendingInvitesCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-3 h-2 w-2 rounded-full bg-[#D94662]"
              />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile All-Modules Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 backdrop-blur-xs"
              style={{ backgroundColor: 'var(--et-backdrop)' }}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 max-h-[82vh] overflow-y-auto rounded-t-3xl border-t border-[var(--et-border)] bg-[var(--et-surface)] px-5 pt-4 pb-8 shadow-[var(--et-shadow-float)]"
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--et-border-strong)]" />
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-[var(--et-text)]">All Modules</h2>
                  <p className="text-xs text-[var(--et-muted)]">
                    Signed in as {displayName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close modules menu"
                  className="rounded-xl p-2 text-[var(--et-muted)] hover:bg-[var(--et-elevated)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-5">
                {SIDEBAR_NAV_GROUPS.map((group) => (
                  <div key={group.id}>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                      {group.label}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {group.items.map((item) => {
                        const Icon = item.icon
                        const isActive = location.pathname === item.path
                        return (
                          <NavLink
                            key={item.id}
                            to={item.path}
                            onClick={() => setMobileMenuOpen(false)}
                            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                              isActive
                                ? 'border-[var(--et-sage)] bg-[var(--et-sage-soft)] text-[var(--et-sage)]'
                                : 'border-[var(--et-border)] bg-[var(--et-elevated)] text-[var(--et-text)]'
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate flex-1">{item.label}</span>
                            {item.id === 'family' && pendingInvitesCount > 0 && (
                              <span
                                aria-label={`${pendingInvitesCount} pending family invitation`}
                                className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#D94662]"
                              />
                            )}
                          </NavLink>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sign Out Confirmation */}
      <ConfirmDialog
        isOpen={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Sign out of ExpenseTracker?"
        description="Your current JWT session on this device will be cleared."
        confirmLabel="Sign out"
        variant="danger"
      />
    </div>
  )
}
