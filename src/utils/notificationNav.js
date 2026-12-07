import { ROLES } from '../context/AuthContext'

/**
 * Resolve the exact Web route a notification should navigate to when clicked.
 */
export function getNotificationTarget(notif, user) {
  const t = String(notif?.type || '').toLowerCase()
  const refId = notif?.reference_id
  const role = Number(user?.user_type)
  const isAdmin = role === ROLES.MASTER_ADMIN
  const isAdminOrHR = isAdmin || role === ROLES.HR
  const isManagerOrAbove = isAdminOrHR || role === ROLES.MANAGER

  if (t.startsWith('missed_punch')) {
    const q = refId ? `?highlight=${refId}` : ''
    if (t === 'missed_punch_request' || isAdmin) {
      return isAdminOrHR ? `/missed-punch-queue${q}` : `/my-missed-punches${q}`
    }
    return `/my-missed-punches${q}`
  }

  if (t.startsWith('leave')) {
    if (refId) return `/leave-requests/${refId}`
    return isAdminOrHR ? '/leave-requests' : '/'
  }

  if (t.startsWith('task')) {
    if (refId) return `/tasks/${refId}`
    return isManagerOrAbove ? '/tasks' : '/my-tasks'
  }

  if (t.startsWith('petty_cash') || t.startsWith('expense')) {
    return isAdminOrHR ? '/petty-cash' : '/petty-cash/my'
  }

  if (t.startsWith('eod')) {
    return isManagerOrAbove ? '/eod/list' : '/eod/my'
  }

  if (t.startsWith('holiday')) {
    return isAdminOrHR ? '/holidays' : '/'
  }

  if (t === 'checkout_reminder' || t.startsWith('break')) {
    if (t === 'checkout_reminder') return '/'
    const canBreakQueue = isAdmin || (role === ROLES.HR && user?.hr_permissions?.view_break_queue !== false)
    return canBreakQueue ? '/break-queue' : '/my-break-queue'
  }

  if (t.startsWith('attendance')) {
    return isAdmin ? '/admin/attendance' : '/attendance-report'
  }

  if (t.startsWith('graphic')) {
    return '/graphics'
  }

  return '/notifications'
}
