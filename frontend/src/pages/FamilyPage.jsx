import {
  AlertTriangle,
  Check,
  Copy,
  Edit3,
  Eye,
  Lock,
  LogOut,
  Mail,
  Plus,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  Select,
  SkeletonBlock,
} from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { extractApiError } from '../services/api'
import {
  acceptFamilyInvitation,
  createFamily,
  deleteFamily,
  fetchFamilies,
  fetchFamilyDetail,
  fetchFamilyMemberPhotoBlobUrl,
  fetchMyInvitations,
  inviteFamilyMember,
  leaveFamily,
  rejectFamilyInvitation,
  removeFamilyMember,
  transferFamilyOwnership,
  updateFamily,
  updateFamilyMemberRole,
} from '../services/familyService'
import { formatCurrency, formatDisplayDate } from '../utils/ledger'

function MemberAvatar({ familyId, member }) {
  const [loaded, setLoaded] = useState({ key: '', url: '' })
  const photoKey =
    member?.avatarUrl && familyId && member?.memberId
      ? `${familyId}:${member.memberId}:${member.avatarUrl}`
      : ''

  useEffect(() => {
    let active = true
    let createdUrl = ''
    if (!photoKey) {
      return undefined
    }
    fetchFamilyMemberPhotoBlobUrl(familyId, member.memberId)
      .then((blobUrl) => {
        if (!active) {
          URL.revokeObjectURL(blobUrl)
          return
        }
        createdUrl = blobUrl
        setLoaded({ key: photoKey, url: blobUrl })
      })
      .catch(() => {
        if (active) setLoaded({ key: photoKey, url: '' })
      })
    return () => {
      active = false
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl)
      }
    }
  }, [photoKey, familyId, member?.memberId])

  const src = photoKey && loaded.key === photoKey ? loaded.url : ''

  const initials = (member?.displayName || member?.fullName || member?.email || 'M')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')

  return src ? (
    <img
      src={src}
      alt={`${member.fullName} profile`}
      className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-[#D8B58A]/45"
    />
  ) : (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#4A1021] text-xs font-bold text-[#F8EBDD] ring-1 ring-[#D8B58A]/35">
      {initials}
    </span>
  )
}

export default function FamilyPage() {
  const { user } = useAuth()
  const [families, setFamilies] = useState([])
  const [selectedFamilyId, setSelectedFamilyId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [myInvitations, setMyInvitations] = useState([])

  const [viewMode, setViewMode] = useState('family') // 'family' | 'personal'
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [banner, setBanner] = useState({ type: '', message: '' })

  // Create Family Dialog
  const [createOpen, setCreateOpen] = useState(false)
  const [familyName, setFamilyName] = useState('')
  const [createLoading, setCreateLoading] = useState(false)
  const [createError, setCreateError] = useState('')

  // Rename Family Dialog
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [renameLoading, setRenameLoading] = useState(false)
  const [renameError, setRenameError] = useState('')

  // Invite Member Dialog
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('MEMBER')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [inviteError, setInviteError] = useState('')
  const [issuedInvite, setIssuedInvite] = useState(null)
  const [copiedToken, setCopiedToken] = useState(false)

  // Accept by Token Dialog
  const [tokenDialogOpen, setTokenDialogOpen] = useState(false)
  const [tokenInput, setTokenInput] = useState('')
  const [tokenError, setTokenError] = useState('')
  const [acceptLoading, setAcceptLoading] = useState(false)

  // Remove Member Confirm
  const [removingMember, setRemovingMember] = useState(null)
  const [removeLoading, setRemoveLoading] = useState(false)

  // Reject Invitation Busy State
  const [rejectingInviteId, setRejectingInviteId] = useState(null)

  // Leave Family & Owner Transfer/Delete States
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false)
  const [leaveLoading, setLeaveLoading] = useState(false)
  const [ownerActionOpen, setOwnerActionOpen] = useState(false)
  const [transferTargetId, setTransferTargetId] = useState('')
  const [ownerActionError, setOwnerActionError] = useState('')
  const [ownerActionLoading, setOwnerActionLoading] = useState(false)
  const [confirmDeleteFamilyOpen, setConfirmDeleteFamilyOpen] = useState(false)

  const selectedFamilyIdRef = useRef(null)
  useEffect(() => {
    selectedFamilyIdRef.current = selectedFamilyId
  }, [selectedFamilyId])

  const loadWorkspace = useCallback(async (preferredFamilyId = null, silent = false) => {
    if (!silent) {
      setIsLoading(true)
      setError('')
    }
    try {
      const [familyList, pendingList] = await Promise.all([
        fetchFamilies(),
        fetchMyInvitations(),
      ])
      setFamilies(familyList)
      setMyInvitations(pendingList)

      const targetId =
        preferredFamilyId && familyList.some((f) => f.id === preferredFamilyId)
          ? preferredFamilyId
          : selectedFamilyIdRef.current && familyList.some((f) => f.id === selectedFamilyIdRef.current)
            ? selectedFamilyIdRef.current
            : familyList[0]?.id || null
      setSelectedFamilyId(targetId)

      if (targetId) {
        const familyDetail = await fetchFamilyDetail(targetId)
        setDetail(familyDetail)
      } else {
        setDetail(null)
      }
      if (!silent) setError('')
    } catch (err) {
      if (!silent) {
        setError(extractApiError(err, 'Unable to load family workspace.').message)
      }
    } finally {
      if (!silent) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([fetchFamilies(), fetchMyInvitations()])
      .then(async ([familyList, pendingList]) => {
        if (!active) return
        setFamilies(familyList)
        setMyInvitations(pendingList)
        const firstId = familyList[0]?.id || null
        setSelectedFamilyId(firstId)
        if (firstId) {
          const familyDetail = await fetchFamilyDetail(firstId)
          if (active) setDetail(familyDetail)
        }
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load family workspace.').message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    const refreshSilent = () => {
      if (!document.hidden && active) {
        loadWorkspace(selectedFamilyIdRef.current, true)
      }
    }
    const intervalId = window.setInterval(refreshSilent, 6000)
    window.addEventListener('et:family-updated', refreshSilent)
    window.addEventListener('focus', refreshSilent)

    return () => {
      active = false
      window.clearInterval(intervalId)
      window.removeEventListener('et:family-updated', refreshSilent)
      window.removeEventListener('focus', refreshSilent)
    }
  }, [loadWorkspace])

  const handleSelectFamily = async (familyId) => {
    setSelectedFamilyId(familyId)
    try {
      const familyDetail = await fetchFamilyDetail(familyId)
      setDetail(familyDetail)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load family details.').message)
    }
  }

  const handleCreateFamily = async (e) => {
    e.preventDefault()
    if (!familyName.trim() || familyName.trim().length < 2) {
      setCreateError('Family name must be at least 2 characters.')
      return
    }
    setCreateLoading(true)
    setCreateError('')
    try {
      const created = await createFamily({ familyName: familyName.trim() })
      setFamilyName('')
      setCreateOpen(false)
      setBanner({ type: 'success', message: `Created "${created.familyName}".` })
      await loadWorkspace(created.id)
    } catch (err) {
      setCreateError(extractApiError(err, 'Unable to create family group.').message)
    } finally {
      setCreateLoading(false)
    }
  }

  const handleRenameFamily = async (e) => {
    e.preventDefault()
    if (!selectedFamilyId) return
    if (!renameValue.trim() || renameValue.trim().length < 2) {
      setRenameError('Family name must be at least 2 characters.')
      return
    }
    setRenameLoading(true)
    setRenameError('')
    try {
      const updated = await updateFamily(selectedFamilyId, { familyName: renameValue.trim() })
      setRenameOpen(false)
      setBanner({ type: 'success', message: `Renamed family group to "${updated.familyName}".` })
      await loadWorkspace(selectedFamilyId)
    } catch (err) {
      setRenameError(extractApiError(err, 'Unable to rename family group.').message)
    } finally {
      setRenameLoading(false)
    }
  }

  const handleInviteMember = async (e) => {
    e.preventDefault()
    if (!selectedFamilyId) return
    if (!inviteEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail.trim())) {
      setInviteError('Enter a valid email address.')
      return
    }
    setInviteLoading(true)
    setInviteError('')
    try {
      const res = await inviteFamilyMember(selectedFamilyId, {
        invitedEmail: inviteEmail.trim(),
        role: inviteRole,
      })
      setIssuedInvite(res)
      setInviteEmail('')
      await loadWorkspace(selectedFamilyId, true)
      window.dispatchEvent(new Event('et:family-updated'))
    } catch (err) {
      setInviteError(extractApiError(err, 'Unable to send invitation.').message)
    } finally {
      setInviteLoading(false)
    }
  }

  const handleAcceptById = async (invitationId) => {
    setAcceptLoading(true)
    try {
      const joined = await acceptFamilyInvitation({ invitationId })
      setBanner({ type: 'success', message: `Joined "${joined.familyName}".` })
      await loadWorkspace(joined.id, true)
      window.dispatchEvent(new Event('et:notifications-updated'))
      window.dispatchEvent(new Event('et:family-updated'))
    } catch (err) {
      setBanner({ type: 'error', message: extractApiError(err, 'Unable to accept invitation.').message })
    } finally {
      setAcceptLoading(false)
    }
  }

  const handleRejectById = async (invitationId) => {
    if (rejectingInviteId) return
    setRejectingInviteId(invitationId)
    try {
      await rejectFamilyInvitation(invitationId)
      setBanner({ type: 'success', message: 'Family invitation declined.' })
      await loadWorkspace(selectedFamilyId, true)
      window.dispatchEvent(new Event('et:notifications-updated'))
      window.dispatchEvent(new Event('et:family-updated'))
    } catch (err) {
      setBanner({ type: 'error', message: extractApiError(err, 'Unable to decline invitation.').message })
    } finally {
      setRejectingInviteId(null)
    }
  }

  const handleAcceptByToken = async (e) => {
    e.preventDefault()
    if (!tokenInput.trim()) {
      setTokenError('Paste an invitation token.')
      return
    }
    setAcceptLoading(true)
    setTokenError('')
    try {
      const joined = await acceptFamilyInvitation({ token: tokenInput.trim() })
      setTokenInput('')
      setTokenDialogOpen(false)
      setBanner({ type: 'success', message: `Joined "${joined.familyName}".` })
      await loadWorkspace(joined.id, true)
      window.dispatchEvent(new Event('et:notifications-updated'))
      window.dispatchEvent(new Event('et:family-updated'))
    } catch (err) {
      setTokenError(extractApiError(err, 'Invalid or expired invitation token.').message)
    } finally {
      setAcceptLoading(false)
    }
  }

  const handleRoleChange = async (memberId, newRole) => {
    if (!selectedFamilyId) return
    try {
      await updateFamilyMemberRole(selectedFamilyId, memberId, newRole)
      setBanner({ type: 'success', message: 'Member role updated.' })
      await loadWorkspace(selectedFamilyId, true)
      window.dispatchEvent(new Event('et:family-updated'))
    } catch (err) {
      setBanner({ type: 'error', message: extractApiError(err, 'Unable to update role.').message })
    }
  }

  const handleRemoveMember = async () => {
    if (!removingMember || !selectedFamilyId || removeLoading) return
    setRemoveLoading(true)
    try {
      await removeFamilyMember(selectedFamilyId, removingMember.memberId)
      setRemovingMember(null)
      setBanner({ type: 'success', message: 'Member removed from family group.' })
      await loadWorkspace(selectedFamilyId, true)
      window.dispatchEvent(new Event('et:family-updated'))
    } catch (err) {
      setBanner({ type: 'error', message: extractApiError(err, 'Unable to remove member.').message })
      setRemovingMember(null)
    } finally {
      setRemoveLoading(false)
    }
  }

  const otherActiveMembers = (detail?.members || []).filter((m) => m.userId !== user?.id)

  const handleOpenLeave = () => {
    if (!detail) return
    if (detail.myRole === 'OWNER') {
      setTransferTargetId(otherActiveMembers[0] ? String(otherActiveMembers[0].memberId) : '')
      setOwnerActionError('')
      setOwnerActionOpen(true)
    } else {
      setLeaveDialogOpen(true)
    }
  }

  const handleConfirmLeave = async () => {
    if (!selectedFamilyId || leaveLoading) return
    setLeaveLoading(true)
    try {
      const leftName = detail?.familyName || 'family group'
      await leaveFamily(selectedFamilyId)
      setLeaveDialogOpen(false)
      setBanner({
        type: 'success',
        message: `You have left "${leftName}". Your personal account and financial records remain intact.`,
      })
      await loadWorkspace(null, true)
      window.dispatchEvent(new Event('et:family-updated'))
    } catch (err) {
      setBanner({ type: 'error', message: extractApiError(err, 'Unable to leave family group.').message })
      setLeaveDialogOpen(false)
    } finally {
      setLeaveLoading(false)
    }
  }

  const handleTransferOwnership = async (leaveAfterTransfer = false) => {
    if (!selectedFamilyId || !transferTargetId || ownerActionLoading) return
    setOwnerActionLoading(true)
    setOwnerActionError('')
    try {
      const targetId = Number(transferTargetId)
      await transferFamilyOwnership(selectedFamilyId, targetId)
      if (leaveAfterTransfer) {
        const leftName = detail?.familyName || 'family group'
        await leaveFamily(selectedFamilyId)
        setOwnerActionOpen(false)
        setBanner({
          type: 'success',
          message: `Ownership transferred and you have left "${leftName}". Personal records remain intact.`,
        })
        await loadWorkspace(null, true)
      } else {
        setOwnerActionOpen(false)
        setBanner({
          type: 'success',
          message: 'Ownership transferred. Your role is now Admin.',
        })
        await loadWorkspace(selectedFamilyId, true)
      }
      window.dispatchEvent(new Event('et:notifications-updated'))
      window.dispatchEvent(new Event('et:family-updated'))
    } catch (err) {
      setOwnerActionError(extractApiError(err, 'Unable to transfer ownership.').message)
    } finally {
      setOwnerActionLoading(false)
    }
  }

  const handleConfirmDeleteFamily = async () => {
    if (!selectedFamilyId || ownerActionLoading) return
    setOwnerActionLoading(true)
    setOwnerActionError('')
    try {
      const closedName = detail?.familyName || 'family group'
      await deleteFamily(selectedFamilyId)
      setConfirmDeleteFamilyOpen(false)
      setOwnerActionOpen(false)
      setBanner({
        type: 'success',
        message: `Deleted "${closedName}". Your personal account and private transactions remain untouched.`,
      })
      await loadWorkspace(null, true)
      window.dispatchEvent(new Event('et:notifications-updated'))
      window.dispatchEvent(new Event('et:family-updated'))
    } catch (err) {
      setOwnerActionError(extractApiError(err, 'Unable to delete family group.').message)
      setConfirmDeleteFamilyOpen(false)
    } finally {
      setOwnerActionLoading(false)
    }
  }

  const canManageMembers = detail?.myRole === 'OWNER' || detail?.myRole === 'ADMIN'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--et-sage)]">
            Shared Household
          </p>
          <h1 className="font-display mt-1 text-3xl font-medium tracking-tight text-[var(--et-text)]">
            Family Workspace
          </h1>
          <p className="mt-1 text-sm text-[var(--et-muted)]">
            Private personal finances stay isolated unless you explicitly mark expenses or budgets as shared.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setTokenDialogOpen(true)}>
            <Mail className="h-3.5 w-3.5" />
            <span>Join via Token</span>
          </Button>
          <Button variant="primary" size="md" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Create Family</span>
          </Button>
        </div>
      </div>

      <AlertBanner type={banner.type || 'success'} message={banner.message} />

      {/* Pending Invitations Inbox */}
      {myInvitations.length > 0 && (
        <Card className="border-[var(--et-sage)]/40 bg-[var(--et-sage-soft)] p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-sm font-bold text-[var(--et-text)]">
              Pending Family Invitations ({myInvitations.length})
            </h2>
          </div>
          <div className="space-y-2.5">
            {myInvitations.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--et-border)] bg-[var(--et-surface)] px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--et-text)]">
                    {inv.familyName}{' '}
                    <Badge variant="sage" className="ml-1">
                      {inv.role}
                    </Badge>
                  </p>
                  <p className="text-xs text-[var(--et-muted)]">
                    Invited by {inv.invitedByName} · Expires {formatDisplayDate(inv.expiresAt?.slice(0, 10))}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="primary"
                    size="sm"
                    loading={acceptLoading}
                    disabled={rejectingInviteId === inv.id}
                    onClick={() => handleAcceptById(inv.id)}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Accept Invitation</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    loading={rejectingInviteId === inv.id}
                    disabled={acceptLoading}
                    onClick={() => handleRejectById(inv.id)}
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Family Selector + View Toggle */}
      {families.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {families.map((fam) => (
              <button
                key={fam.id}
                type="button"
                onClick={() => handleSelectFamily(fam.id)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  selectedFamilyId === fam.id
                    ? 'border-transparent bg-[var(--et-btn-primary-bg)] text-[var(--et-btn-primary-text)]'
                    : 'border-[var(--et-border)] bg-[var(--et-surface)] text-[var(--et-muted)] hover:text-[var(--et-text)]'
                }`}
              >
                {fam.familyName} ({fam.memberCount})
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl border border-[var(--et-border)] bg-[var(--et-surface)] p-1 self-start">
            <button
              type="button"
              onClick={() => setViewMode('family')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'family'
                  ? 'bg-[var(--et-btn-primary-bg)] text-[var(--et-btn-primary-text)]'
                  : 'text-[var(--et-muted)] hover:text-[var(--et-text)]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Shared Family View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('personal')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'personal'
                  ? 'bg-[var(--et-btn-primary-bg)] text-[var(--et-btn-primary-text)]'
                  : 'text-[var(--et-muted)] hover:text-[var(--et-text)]'
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Personal Private View</span>
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-44 w-full" />
          <SkeletonBlock className="h-52 w-full" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to load family workspace" message={error} onRetry={() => loadWorkspace(selectedFamilyId)} />
      ) : !detail ? (
        <EmptyState
          icon={Users}
          title="No family group yet"
          description="Create a family workspace to invite members, compare explicitly shared spending, and view shared household budgets while keeping private transactions isolated."
          actionLabel="Create Family Group"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <div className="space-y-6">
          {/* Privacy Distinction Banner & Summary */}
          {viewMode === 'personal' ? (
            <Card variant="forest" className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <Badge variant="outline" className="!border-[#713044] !text-[#F3DFCC]">
                  <Lock className="h-3 w-3" />
                  Strictly Private · Visible Only To You
                </Badge>
                <span className="text-xs text-[#D4BCB1]">{user?.email}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
                    Your Total Personal Expenses
                  </p>
                  <p className="mt-2 text-3xl font-bold tabular-nums text-[#F8EBDD]">
                    {formatCurrency(detail.personalSummary?.totalPersonalExpenses)}
                  </p>
                </div>
                <div className="sm:border-l sm:border-[#713044]/60 sm:pl-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
                    Your Total Personal Income
                  </p>
                  <p className="mt-2 text-3xl font-bold tabular-nums text-[#75B38E]">
                    {formatCurrency(detail.personalSummary?.totalPersonalIncome)}
                  </p>
                </div>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <Card variant="forest" className="lg:col-span-6 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="sage">{detail.familyName}</Badge>
                    <Badge variant="outline" className="!border-[#713044] !text-[#F3DFCC]">
                      Role: {detail.myRole}
                    </Badge>
                      {canManageMembers && (
                        <button
                          type="button"
                          onClick={() => {
                            setRenameValue(detail.familyName || '')
                            setRenameError('')
                            setRenameOpen(true)
                          }}
                          aria-label="Rename family group"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#713044] px-2 py-0.5 text-[11px] font-medium text-[#F3DFCC] hover:border-[#D8B58A] cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          <span>Rename</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleOpenLeave}
                        className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#D8B58A]/35 bg-[#260710]/70 px-2.5 py-1 text-[11px] font-semibold text-[#F8EBDD] hover:border-[#E0526D] hover:bg-[#7A182E] transition-colors cursor-pointer"
                      >
                        <LogOut className="h-3 w-3" />
                        <span>Leave Family</span>
                      </button>
                  </div>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#D4BCB1]">
                    Combined Shared Family Expenses
                  </p>
                  <p className="mt-1.5 text-3xl sm:text-4xl font-bold tabular-nums text-[#F8EBDD]">
                    {formatCurrency(detail.familySharedSummary?.combinedSharedExpenses)}
                  </p>
                </div>
                <p className="mt-5 pt-4 border-t border-[#713044]/60 text-xs text-[#D4BCB1]">
                  Includes only expenses marked <strong className="text-[#F8EBDD]">Shared with Family</strong>. Private transactions of other members remain hidden.
                </p>
              </Card>

              {/* Member-wise Shared Spending Comparison */}
              <Card className="lg:col-span-6">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Member-Wise Shared Spending</CardTitle>
                  <CardDescription>Comparison across explicitly shared expenses.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(detail.familySharedSummary?.memberSpending || []).map((ms) => {
                    const total = Number(detail.familySharedSummary?.combinedSharedExpenses || 0)
                    const spent = Number(ms.sharedSpent || 0)
                    const pct = total > 0 ? Math.round((spent / total) * 100) : 0
                    return (
                      <div key={ms.userId} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[var(--et-text)]">
                            {ms.memberName} ({ms.transactionCount})
                          </span>
                          <span className="tabular-nums text-[var(--et-muted)]">
                            {formatCurrency(spent)} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--et-elevated)]">
                          <div
                            className="h-full rounded-full bg-[var(--et-sage)] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Members & Shared Ledger Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Members Card */}
            <Card className="lg:col-span-5">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle>Members ({detail.members.length})</CardTitle>
                  <CardDescription>Access roles and membership management.</CardDescription>
                </div>
                {canManageMembers && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setIssuedInvite(null)
                      setInviteError('')
                      setInviteOpen(true)
                    }}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Invite</span>
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                {detail.members.map((m) => {
                  const isSelf = m.userId === user?.id
                  const isOwner = m.role === 'OWNER'
                  const canRemove =
                    !isOwner &&
                    (isSelf ||
                      detail.myRole === 'OWNER' ||
                      (detail.myRole === 'ADMIN' && m.role === 'MEMBER'))

                  return (
                    <div
                      key={m.memberId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] px-3.5 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <MemberAvatar familyId={detail.id} member={m} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-semibold text-[var(--et-text)] truncate">
                              {m.fullName}
                            </p>
                            {m.displayName && (
                              <span className="text-[11px] font-medium text-[var(--et-muted)] truncate">
                                ({m.displayName})
                              </span>
                            )}
                            {isSelf && <Badge variant="neutral">You</Badge>}
                          </div>
                          <p className="text-xs text-[var(--et-muted)] truncate">{m.email}</p>
                          {m.joinedAt && (
                            <p className="text-[10px] text-[var(--et-muted)] mt-0.5">
                              Joined {formatDisplayDate(m.joinedAt.slice(0, 10))}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {detail.myRole === 'OWNER' && !isOwner ? (
                          <select
                            aria-label={`Role for ${m.fullName}`}
                            value={m.role}
                            onChange={(e) => handleRoleChange(m.memberId, e.target.value)}
                            className="rounded-lg border border-[var(--et-border)] bg-[var(--et-surface)] px-2 py-1 text-xs font-semibold text-[var(--et-text)]"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="MEMBER">MEMBER</option>
                          </select>
                        ) : (
                          <Badge variant={isOwner ? 'success' : 'sage'}>
                            <Shield className="h-3 w-3" />
                            {m.role}
                          </Badge>
                        )}

                        {canRemove && (
                          <button
                            type="button"
                            onClick={() => setRemovingMember(m)}
                            aria-label={`Remove ${m.fullName}`}
                            className="rounded-lg p-1.5 text-[var(--et-muted)] hover:bg-[var(--et-error-bg)] hover:text-[var(--et-error)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}

                {canManageMembers && detail.pendingInvitations?.length > 0 && (
                  <div className="pt-3 border-t border-[var(--et-border)] space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--et-muted)]">
                      Pending Sent Invitations
                    </p>
                    {detail.pendingInvitations.map((inv) => (
                      <div
                        key={inv.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--et-border)] px-3 py-2 text-xs"
                      >
                        <span className="text-[var(--et-text)] truncate">{inv.invitedEmail}</span>
                        <Badge variant="warning">{inv.role}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Shared Expenses & Shared Budgets */}
            <div className="lg:col-span-7 min-w-0 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Shared Family Expenses</CardTitle>
                  <CardDescription>
                    Only expenses explicitly shared by family members appear here (read-only for other members).
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {detail.familySharedSummary?.sharedExpenses?.length === 0 ? (
                    <p className="text-xs text-[var(--et-muted)] py-4">
                      No shared expenses yet. Enable &ldquo;Share with family groups&rdquo; when adding or editing an expense to include it here.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {detail.familySharedSummary.sharedExpenses.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-[var(--et-text)] truncate">
                                {item.description}
                              </span>
                              <Badge variant="sage">{item.category}</Badge>
                              <Badge variant={item.mine ? 'success' : 'neutral'}>
                                {item.mine ? 'Shared by You' : item.ownerName}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-[var(--et-muted)]">
                              {formatDisplayDate(item.transactionDate)} · {item.paymentMethod}
                            </p>
                          </div>
                          <span className="text-sm font-bold tabular-nums text-[var(--et-text)] shrink-0">
                            {formatCurrency(item.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Shared Budgets</CardTitle>
                  <CardDescription>Budgets explicitly shared with this family group.</CardDescription>
                </CardHeader>
                <CardContent>
                  {detail.familySharedSummary?.sharedBudgets?.length === 0 ? (
                    <p className="text-xs text-[var(--et-muted)] py-4">
                      No shared budgets yet. Mark a budget as shared in the Budgets module to collaborate.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {detail.familySharedSummary.sharedBudgets.map((b) => {
                        const pct =
                          Number(b.amountLimit) > 0
                            ? Math.min(100, Math.round((Number(b.sharedSpent) / Number(b.amountLimit)) * 100))
                            : 0
                        return (
                          <div
                            key={b.id}
                            className="rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] p-3.5 space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-[var(--et-text)]">
                                  {b.name}
                                </span>
                                <Badge variant="sage">{b.category || 'Overall'}</Badge>
                              </div>
                              <span className="text-xs text-[var(--et-muted)]">By {b.ownerName}</span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--et-elevated)]">
                              <div
                                className="h-full rounded-full bg-[var(--et-sage)]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-xs text-[var(--et-muted)]">
                              <span>Shared spent: {formatCurrency(b.sharedSpent)}</span>
                              <span>Limit: {formatCurrency(b.amountLimit)}</span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* Create Family Dialog */}
      <Dialog
        isOpen={createOpen}
        onClose={() => !createLoading && setCreateOpen(false)}
        title="Create Family Group"
        description="Start a shared household workspace. You will be assigned as Owner."
      >
        <form onSubmit={handleCreateFamily} className="space-y-4">
          <AlertBanner type="error" message={createError} />
          <Input
            id="family-name"
            name="familyName"
            label="Family Name"
            value={familyName}
            onChange={(e) => setFamilyName(e.target.value)}
            placeholder="e.g., Morgan Household"
            icon={Users}
            disabled={createLoading}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={createLoading}>
              Create Family
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Rename Family Dialog */}
      <Dialog
        isOpen={renameOpen}
        onClose={() => !renameLoading && setRenameOpen(false)}
        title="Rename Family Group"
        description="Update the workspace name visible to all members."
      >
        <form onSubmit={handleRenameFamily} className="space-y-4">
          <AlertBanner type="error" message={renameError} />
          <Input
            id="family-rename"
            name="renameValue"
            label="Family Name"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            placeholder="e.g., Morgan Household"
            icon={Users}
            disabled={renameLoading}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setRenameOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={renameLoading}>
              Save Name
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Invite Member Dialog */}
      <Dialog
        isOpen={inviteOpen}
        onClose={() => !inviteLoading && setInviteOpen(false)}
        title="Invite Family Member"
        description="Send an expiring invitation to a member's email address."
      >
        {issuedInvite ? (
          <div className="space-y-4">
            <AlertBanner
              type="success"
              message={`Invitation created for ${issuedInvite.invitedEmail} (${issuedInvite.role}). They can accept directly from their Family page or using the token below.`}
            />
            {issuedInvite.invitationToken && (
              <div className="rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] p-3 space-y-2">
                <p className="text-xs font-semibold text-[var(--et-muted)]">
                  One-Time Invitation Token (copy &amp; share securely)
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 truncate text-xs text-[var(--et-text)]">
                    {issuedInvite.invitationToken}
                  </code>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(issuedInvite.invitationToken)
                      setCopiedToken(true)
                      setTimeout(() => setCopiedToken(false), 2000)
                    }}
                  >
                    {copiedToken ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>
            )}
            <Button variant="primary" fullWidth onClick={() => setInviteOpen(false)}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleInviteMember} className="space-y-4">
            <AlertBanner type="error" message={inviteError} />
            <Input
              id="invite-email"
              name="invitedEmail"
              label="Member Email"
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="member@example.com"
              icon={Mail}
              disabled={inviteLoading}
              required
            />
            <Select
              id="invite-role"
              name="role"
              label="Assigned Role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              placeholder=""
              options={[
                { value: 'MEMBER', label: 'Member (view shared data)' },
                { value: 'ADMIN', label: 'Admin (manage members & invites)' },
              ]}
              disabled={inviteLoading}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setInviteOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={inviteLoading}>
                Send Invitation
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      {/* Accept by Token Dialog */}
      <Dialog
        isOpen={tokenDialogOpen}
        onClose={() => !acceptLoading && setTokenDialogOpen(false)}
        title="Join Family via Token"
        description="Paste the invitation token shared with your account email."
      >
        <form onSubmit={handleAcceptByToken} className="space-y-4">
          <AlertBanner type="error" message={tokenError} />
          <Input
            id="accept-token"
            name="token"
            label="Invitation Token"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Paste token..."
            disabled={acceptLoading}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setTokenDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={acceptLoading}>
              Accept &amp; Join
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Remove Member Confirm */}
      <ConfirmDialog
        isOpen={Boolean(removingMember)}
        onClose={() => !removeLoading && setRemovingMember(null)}
        onConfirm={handleRemoveMember}
        title="Remove member?"
        description={
          removingMember
            ? `Remove ${removingMember.fullName} from "${detail?.familyName}"?`
            : ''
        }
        confirmLabel="Remove Member"
        variant="danger"
        loading={removeLoading}
      />

      {/* Non-Owner Leave Family Confirmation Disclaimer */}
      <ConfirmDialog
        isOpen={leaveDialogOpen}
        onClose={() => !leaveLoading && setLeaveDialogOpen(false)}
        onConfirm={handleConfirmLeave}
        title={`Leave "${detail?.familyName || 'this family'}"?`}
        description="You will no longer have access to this family's shared expenses, shared budgets, or household information. Your personal account and private financial records will remain completely intact."
        confirmLabel="Confirm Leave"
        variant="danger"
        loading={leaveLoading}
      />

      {/* Owner Leave / Transfer Ownership / Delete Family Dialog */}
      <Dialog
        isOpen={ownerActionOpen}
        onClose={() => !ownerActionLoading && setOwnerActionOpen(false)}
        title="Owner Membership Options"
        description={`You are the Owner of "${detail?.familyName || 'this family'}". An owner cannot leave without leaving the family unadministered.`}
      >
        <div className="space-y-4">
          <AlertBanner type="error" message={ownerActionError} />

          <div className="rounded-xl border border-[var(--et-border)] bg-[var(--et-subtle)] p-3.5 flex items-start gap-2.5 text-xs text-[var(--et-muted)]">
            <AlertTriangle className="h-4 w-4 text-[var(--et-warning)] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Leaving or deleting this family only removes access to shared family expenses, shared budgets, and household data. Your personal account and personal transactions, savings, budgets, and loans remain untouched.
            </p>
          </div>

          {otherActiveMembers.length > 0 ? (
            <div className="space-y-3 rounded-xl border border-[var(--et-border)] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--et-sage)]">
                Option 1: Transfer Ownership
              </p>
              <Select
                id="transfer-owner-select"
                name="transferOwnerId"
                label="Choose new family owner"
                value={transferTargetId}
                onChange={(e) => setTransferTargetId(e.target.value)}
                placeholder=""
                options={otherActiveMembers.map((m) => ({
                  value: String(m.memberId),
                  label: `${m.fullName} (${m.email})`,
                }))}
                disabled={ownerActionLoading}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  loading={ownerActionLoading}
                  onClick={() => handleTransferOwnership(true)}
                >
                  Transfer &amp; Leave Family
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={ownerActionLoading}
                  onClick={() => handleTransferOwnership(false)}
                >
                  Transfer Only (Stay Admin)
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--et-muted)]">
              There are no other active members in this family to receive ownership.
            </p>
          )}

          <div className="space-y-2 rounded-xl border border-[var(--et-error)]/30 bg-[var(--et-error-bg)]/40 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--et-error)]">
              {otherActiveMembers.length > 0 ? 'Option 2: Delete Family Group' : 'Delete Family Group'}
            </p>
            <p className="text-xs text-[var(--et-muted)]">
              Close this shared household workspace permanently while keeping every member&apos;s personal records intact.
            </p>
            <Button
              type="button"
              variant="danger"
              size="sm"
              disabled={ownerActionLoading}
              onClick={() => setConfirmDeleteFamilyOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Family Group</span>
            </Button>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={ownerActionLoading}
              onClick={() => setOwnerActionOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Secondary Confirm for Owner Deleting Family */}
      <ConfirmDialog
        isOpen={confirmDeleteFamilyOpen}
        onClose={() => !ownerActionLoading && setConfirmDeleteFamilyOpen(false)}
        onConfirm={handleConfirmDeleteFamily}
        title={`Delete "${detail?.familyName || 'this family'}"?`}
        description="All members will lose access to shared family budgets and shared expense views. Personal accounts and private records are never deleted."
        confirmLabel="Confirm Delete Family"
        variant="danger"
        loading={ownerActionLoading}
      />
    </div>
  )
}
