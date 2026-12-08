import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import LocationBadge from './common/LocationBadge'
import { useAutoRefresh } from '../context/SyncContext'

async function captureCoords() {
  if (!navigator.geolocation) return {}
  const getPos = (highAccuracy, timeoutMs) =>
    new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: highAccuracy,
        timeout: timeoutMs,
        maximumAge: 15000,
      })
    )
  try {
    let pos
    try {
      pos = await getPos(true, 8000)
    } catch {
      pos = await getPos(false, 6000)
    }
    return {
      latitude: Number(pos.coords.latitude.toFixed(6)),
      longitude: Number(pos.coords.longitude.toFixed(6)),
      accuracy: pos.coords.accuracy ? Number(pos.coords.accuracy.toFixed(1)) : undefined,
    }
  } catch {
    return {}
  }
}

export default function AttendanceBar({ onUpdated }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const actionLockRef = React.useRef(false)
  const [remainingSec, setRemainingSec] = useState(0)
  const [elapsedSec, setElapsedSec] = useState(0)

  const fetchToday = async () => {
    try {
      const res = await api.get('/attendance/today')
      setData(res.data)
      setRemainingSec(res.data.break_remaining_seconds || 0)
      const att = res.data.attendance
      if (att?.in_time && !att?.out_time) {
        const diff = Math.max(0, Math.floor((Date.now() - new Date(att.in_time).getTime()) / 1000))
        setElapsedSec(diff)
      } else {
        setElapsedSec(0)
      }
    } catch {
      toast.error('Failed to load today attendance')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchToday()
  }, [])

  useAutoRefresh(['attendance', 'leaves', 'settings'], fetchToday)

  useEffect(() => {
    const t = setInterval(() => {
      setRemainingSec((s) => {
        if (s === 1) {
          setTimeout(() => fetchToday(), 700)
          return 0
        }
        return s > 0 ? s - 1 : 0
      })
      if (data?.attendance?.in_time && !data?.attendance?.out_time) {
        setElapsedSec((e) => e + 1)
      }
    }, 1000)
    return () => clearInterval(t)
  }, [data?.attendance?.in_time, data?.attendance?.out_time])

  const doAction = async (fn, successMsg) => {
    if (actionLockRef.current) return
    actionLockRef.current = true
    setBusy(true)
    try {
      await fn()
      toast.success(successMsg)
      await fetchToday()
      if (onUpdated) onUpdated()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Action failed')
    } finally {
      actionLockRef.current = false
      setBusy(false)
    }
  }

  const handleBreakStart = (breakType, successMsg) => {
    doAction(async () => {
      const coords = data?.settings?.geofence_enabled ? await captureCoords() : {}
      await api.post('/attendance/break', { break_type: breakType, ...coords })
    }, successMsg)
  }

  const handleBreakEnd = () => {
    doAction(async () => {
      const coords = data?.settings?.geofence_enabled ? await captureCoords() : {}
      await api.post('/attendance/break/end', coords)
    }, 'Break ended.')
  }

  const handleMarkIn = () => {
    doAction(async () => {
      const coords = data?.settings?.geofence_enabled ? await captureCoords() : {}
      await api.post('/attendance/mark-in', coords)
    }, 'Marked IN successfully!')
  }

  const handleMarkOut = () => {
    if (!window.confirm('Are you sure you want to Mark OUT for today?')) return
    doAction(async () => {
      const coords = data?.settings?.geofence_enabled ? await captureCoords() : {}
      await api.post('/attendance/mark-out', coords)
    }, 'Marked OUT successfully!')
  }

  const handleMarkAbsent = () => {
    if (!window.confirm('Are you sure you want to mark yourself Absent today?')) return
    doAction(() => api.post('/attendance/mark-absent'), 'Marked Absent')
  }

  if (loading) {
    return (
      <div className="card radius-12 p-24 mb-24">
        <div className="d-flex align-items-center gap-2 text-secondary-light">
          <span className="spinner-border spinner-border-sm"></span>
          <span>Loading today&apos;s attendance...</span>
        </div>
      </div>
    )
  }

  const att = data?.attendance
  const isMarkedIn = Boolean(att?.in_time)
  const isMarkedOut = Boolean(att?.out_time)
  const isAbsent = Boolean(att?.is_absent)
  const isPaidLeave = Boolean(att?.is_paid_leave)
  const breaksUnlocked = data?.breaks_unlocked
  const otUnlocked = data?.ot_unlocked

  const fmtTimer = (sec) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const fmtElapsed = (sec) => {
    const h = Math.floor(sec / 3600)
    const m = Math.floor((sec % 3600) / 60)
    const s = sec % 60
    return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`
  }

  const fmtDur = (sec, fallbackMin = 0) => {
    const totalSec = sec > 0 ? sec : (fallbackMin || 0) * 60
    if (totalSec <= 0) return '0m'
    const m = Math.floor(totalSec / 60)
    const s = totalSec % 60
    if (m === 0) return `${s}s`
    return s > 0 ? `${m}m ${s}s` : `${m}m`
  }

  const slots = data?.break_summary?.slots || {}
  const halfDayMode = data?.break_summary?.half_day_mode || null
  const lunchAllowed = slots.lunch?.allowed !== false
  const power1Allowed = slots.power1?.allowed !== false
  const power2Allowed = slots.power2?.allowed !== false
  const anyBreakAllowed = lunchAllowed || power1Allowed || power2Allowed
  const carryoverSec = data?.break_summary?.carryover_seconds || 0
  const carryoverMinLabel = fmtDur(carryoverSec)
  const lunchUsed = slots.lunch ? slots.lunch.used : (att?.lunch_minutes || 0) > 0
  const power1Used = slots.power1 ? slots.power1.used : (att?.power1_minutes || 0) > 0
  const power2Used = slots.power2 ? slots.power2.used : (att?.power2_minutes || 0) > 0

  const lunchAvailSec = slots.lunch?.available_seconds ?? ((data?.settings?.lunch_minutes || 30) * 60 + carryoverSec)
  const p1AvailSec = slots.power1?.available_seconds ?? ((data?.settings?.power1_minutes || 15) * 60 + carryoverSec)
  const p2AvailSec = slots.power2?.available_seconds ?? ((data?.settings?.power2_minutes || 15) * 60 + carryoverSec)

  return (
    <div className="card radius-12 mb-24 border">
      <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2 py-16 px-24">
        <div className="d-flex align-items-center gap-2">
          <iconify-icon icon="solar:clock-circle-bold-duotone" className="text-primary-600 text-2xl"></iconify-icon>
          <h6 className="mb-0 fw-semibold">Today&apos;s Attendance</h6>
        </div>

        <div className="d-flex flex-wrap gap-2 align-items-center">
          {remainingSec > 0 && (
            <span className="badge bg-warning-focus text-warning-main px-12 py-6 radius-8 fw-semibold">
              Break Active: {fmtTimer(remainingSec)}
            </span>
          )}
          {isPaidLeave && <span className="badge bg-info-focus text-info-main px-12 py-6">Paid Leave</span>}
          {isAbsent && <span className="badge bg-danger-focus text-danger-main px-12 py-6">Marked Absent</span>}
          {isMarkedIn && !isMarkedOut && (
            <>
              <span className="badge bg-success-focus text-success-main px-12 py-6">
                IN: {new Date(att.in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
              </span>
              <span className="badge bg-primary-light text-primary-600 px-12 py-6 fw-semibold">
                Shift: {fmtElapsed(elapsedSec)}
              </span>
            </>
          )}
          {isMarkedOut && (
            <span className="badge bg-primary-light text-primary-600 px-12 py-6">
              OUT: {new Date(att.out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })} | Worked: {att.worked_hours}h
            </span>
          )}
        </div>
      </div>

      <div className="card-body p-24">
        <div className="d-flex flex-wrap gap-3 align-items-center">
          {!isMarkedIn && !isAbsent && !isPaidLeave && (
            <>
              <button className="btn btn-success-600 d-inline-flex align-items-center gap-2 px-20 py-10 radius-8" disabled={busy} onClick={handleMarkIn}>
                <iconify-icon icon="solar:login-3-outline" className="text-lg"></iconify-icon>
                <span>{busy ? 'Marking IN...' : 'Mark IN'}</span>
              </button>
              <button
                className="btn btn-outline-danger d-inline-flex align-items-center gap-2 px-16 py-10 radius-8"
                disabled={busy}
                onClick={handleMarkAbsent}
              >
                <iconify-icon icon="solar:close-circle-outline" className="text-lg"></iconify-icon>
                <span>Mark Absent</span>
              </button>
            </>
          )}

          {isMarkedIn && !isMarkedOut && (
            <>
              <button
                className="btn btn-danger-600 d-inline-flex align-items-center gap-2 px-20 py-10 radius-8"
                disabled={busy}
                onClick={handleMarkOut}
              >
                <iconify-icon icon="solar:logout-3-outline" className="text-lg"></iconify-icon>
                <span>Mark OUT</span>
              </button>

              {remainingSec > 0 ? (
                <button
                  className="btn btn-danger-600 radius-8"
                  disabled={busy}
                  onClick={handleBreakEnd}
                >
                  End Active Break ({fmtTimer(remainingSec)})
                </button>
              ) : !anyBreakAllowed ? (
                <span className="badge bg-secondary-light text-secondary-light px-12 py-8 radius-8">
                  Half-Day Shift: No breaks allowed
                </span>
              ) : (
                <>
                  {lunchAllowed && (
                    <button
                      className="btn btn-warning-600 radius-8"
                      disabled={busy || !breaksUnlocked || lunchUsed}
                      onClick={() => handleBreakStart('lunch', `Lunch Break Started (${fmtDur(lunchAvailSec)})`)}
                      title={!breaksUnlocked ? data?.break_unlock_reason || 'Breaks locked' : ''}
                    >
                      {lunchUsed ? `Lunch (${fmtDur(slots.lunch?.used_seconds || 0, att?.lunch_minutes)}) ✓` : `Lunch Break (${fmtDur(lunchAvailSec)})`}
                    </button>
                  )}
                  {power1Allowed && (
                    <button
                      className="btn btn-info-600 radius-8"
                      disabled={busy || !breaksUnlocked || power1Used}
                      onClick={() => handleBreakStart('power1', `Power Break 1 Started (${fmtDur(p1AvailSec)})`)}
                      title={!breaksUnlocked ? data?.break_unlock_reason || 'Breaks locked' : ''}
                    >
                      {power1Used ? `Power 1 (${fmtDur(slots.power1?.used_seconds || 0, att?.power1_minutes)}) ✓` : `Power Break 1 (${fmtDur(p1AvailSec)})`}
                    </button>
                  )}
                  {power2Allowed && (
                    <button
                      className="btn btn-info-600 radius-8"
                      disabled={busy || !breaksUnlocked || power2Used}
                      onClick={() => handleBreakStart('power2', `Power Break 2 Started (${fmtDur(p2AvailSec)})`)}
                      title={!breaksUnlocked ? data?.break_unlock_reason || 'Breaks locked' : ''}
                    >
                      {power2Used ? `Power 2 (${fmtDur(slots.power2?.used_seconds || 0, att?.power2_minutes)}) ✓` : `Power Break 2 (${fmtDur(p2AvailSec)})`}
                    </button>
                  )}
                  {halfDayMode && (
                    <span className="badge bg-info-focus text-info-main px-10 py-6">
                      Half-Day Allowed: {(data?.break_summary?.allowed_breaks || []).map((b) => (b === 'lunch' ? 'Lunch' : b === 'power1' ? 'Power 1' : 'Power 2')).join(', ')} (not deducted)
                    </span>
                  )}
                </>
              )}
            </>
          )}

          {isMarkedIn && !att?.ot_in && (
            <button
              className="btn btn-primary-600 radius-8"
              disabled={busy || !otUnlocked}
              onClick={() => doAction(() => api.post('/attendance/ot-in'), 'OT Started!')}
              title={!otUnlocked && data?.ot_unlock_at ? `Unlocks at ${new Date(data.ot_unlock_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}` : ''}
            >
              OT IN {!otUnlocked && data?.ot_unlock_at ? `(Unlocks ${new Date(data.ot_unlock_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })})` : ''}
            </button>
          )}

          {att?.ot_in && !att?.ot_out && (
            <button
              className="btn btn-dark radius-8"
              disabled={busy}
              onClick={() => doAction(() => api.post('/attendance/ot-out'), 'OT Ended!')}
            >
              OT OUT
            </button>
          )}

          {att?.ot_out && (
            <span className="badge bg-success-focus text-success-main px-12 py-8">
              OT Completed: {att.total_ot_hours} hrs
            </span>
          )}
        </div>

        {(att?.in_location || att?.out_location) && (
          <div className="d-flex flex-wrap gap-4 mt-16 pt-16 border-top">
            <div>
              <span className="text-xs text-secondary-light d-block mb-4">Punch IN Location</span>
              <LocationBadge location={att?.in_location} />
            </div>
            {att?.out_time && (
              <div>
                <span className="text-xs text-secondary-light d-block mb-4">Punch OUT Location</span>
                <LocationBadge location={att?.out_location} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
