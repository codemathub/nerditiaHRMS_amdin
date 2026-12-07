import React, { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLES, useAuth } from '../context/AuthContext'
import { useAutoRefresh } from '../context/SyncContext'

const BREAK_NAMES = {
  lunch: 'Lunch Break',
  power1: 'Power Break 1',
  power2: 'Power Break 2',
}

function tryGetCurrentCoords() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null)
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(7)),
          longitude: Number(pos.coords.longitude.toFixed(7)),
          accuracy: pos.coords.accuracy ? Number(pos.coords.accuracy.toFixed(1)) : null,
        }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 10000 }
    )
  })
}

function playBuzzerSound() {
  try {
    const audio = new Audio('/assets/sounds/buzzer.wav')
    audio.volume = 1.0
    const p = audio.play()
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        playFallbackBeep()
      })
    }
    return
  } catch {
    playFallbackBeep()
  }
}

function playFallbackBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    const tones = [
      { freq: 880, start: 0, dur: 0.18 },
      { freq: 660, start: 0.22, dur: 0.18 },
      { freq: 920, start: 0.44, dur: 0.26 },
    ]
    tones.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start)
      gain.gain.setValueAtTime(0.14, ctx.currentTime + start)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(ctx.currentTime + start)
      osc.stop(ctx.currentTime + start + dur)
    })
    setTimeout(() => {
      ctx.close().catch(() => {})
    }, 1000)
  } catch {
    // Browser autoplay policy may block until user interacts
  }
}

function showBrowserNotice(title, body) {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return
    if (Notification.permission === 'granted') {
      new Notification(title, { body })
    } else if (Notification.permission === 'default') {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') new Notification(title, { body })
      }).catch(() => {})
    }
  } catch {
    // Ignore unsupported Notification environments
  }
}

function fmtCountdown(sec) {
  const safe = Math.max(0, sec)
  const m = String(Math.floor(safe / 60)).padStart(2, '0')
  const s = String(safe % 60).padStart(2, '0')
  return `${m}:${s}`
}

export default function BreakAlertOverlay() {
  const { user } = useAuth()
  const isEmployee = Boolean(user && Number(user.user_type) !== ROLES.MASTER_ADMIN)

  const [activeBreakType, setActiveBreakType] = useState(null)
  const [remainingSec, setRemainingSec] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [busy, setBusy] = useState(false)

  const breakEndMsRef = useRef(0)
  const warnedBreakKeyRef = useRef(null)
  const autoClosedKeyRef = useRef(null)
  const breakKeyRef = useRef(null)

  const fetchBreakState = useCallback(async () => {
    if (!isEmployee) return
    try {
      const res = await api.get('/attendance/today')
      const data = res.data || {}
      const att = data.attendance
      const bType = att?.active_break_type || data?.break_summary?.active_break_type || null
      const rem = Number(data.break_remaining_seconds || 0)

      if (data.auto_closed_break) {
        const closedLbl = BREAK_NAMES[data.auto_closed_break] || 'Break'
        playBuzzerSound()
        toast(`⏱ ${closedLbl} time ended and was automatically closed. Shift resumed.`, { duration: 6000 })
        showBrowserNotice('Break Auto-Closed', `${closedLbl} reached its limit and was closed automatically.`)
      }

      if (bType && att?.in_time && !att?.out_time && rem > 0) {
        const key = `${att.att_date}-${bType}-${att.break_started_at || ''}`
        breakKeyRef.current = key
        breakEndMsRef.current = Date.now() + rem * 1000
        setActiveBreakType(bType)
        setRemainingSec(rem)
      } else {
        breakKeyRef.current = null
        breakEndMsRef.current = 0
        setActiveBreakType(null)
        setRemainingSec(0)
        setShowModal(false)
      }
    } catch {
      // ignore transient network check
    }
  }, [isEmployee])

  useEffect(() => {
    if (!isEmployee) {
      setActiveBreakType(null)
      setShowModal(false)
      return
    }
    fetchBreakState()
  }, [isEmployee, user?.user_id, fetchBreakState])

  useAutoRefresh(['attendance', 'settings'], fetchBreakState, isEmployee)

  // Countdown tick + running-out buzzer + auto-close when time runs out
  useEffect(() => {
    if (!isEmployee || !activeBreakType || !breakEndMsRef.current) return undefined

    const tick = () => {
      const rem = Math.max(0, Math.ceil((breakEndMsRef.current - Date.now()) / 1000))
      setRemainingSec(rem)

      const key = breakKeyRef.current
      const label = BREAK_NAMES[activeBreakType] || 'Break'

      // 2-minute (120s) pre-end warning popup & browser notification (no buzzer yet)
      if (rem > 0 && rem <= 120 && key && warnedBreakKeyRef.current !== key) {
        warnedBreakKeyRef.current = key
        setShowModal(true)
        toast.error(`⏰ ${label} ending in ${fmtCountdown(rem)}! Please end break soon.`, { duration: 6000 })
        showBrowserNotice(
          `${label} Ending in 2 Min`,
          `${fmtCountdown(rem)} left. Please end your break when you return to work.`
        )
        api.post('/attendance/break/warn-ending').catch(() => {})
      }

      // Allowed break duration finished -> play buzzer and attempt geofence-only auto-close
      if (rem <= 0 && key && autoClosedKeyRef.current !== key) {
        autoClosedKeyRef.current = key
        setShowModal(false)
        playBuzzerSound()
        tryGetCurrentCoords().then((coords) => {
          if (!coords) {
            toast(`⏰ ${label} time is over! Please end your break when you return to work.`, { duration: 6000 })
            fetchBreakState()
            return
          }
          api
            .post('/attendance/break/end?auto=true', coords)
            .then((res) => {
              if (!res.data?.active_break_type) {
                toast(`⏱ ${label} time over — break closed automatically. Work resumed.`, { duration: 6000 })
                showBrowserNotice(
                  'Break Closed',
                  `${label} reached its allowed time and was closed.`
                )
              } else {
                toast(`⏰ ${label} time is over! Please end your break when you return to work.`, { duration: 6000 })
              }
              fetchBreakState()
            })
            .catch(() => {
              fetchBreakState()
            })
        })
      }
    }

    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [isEmployee, activeBreakType, fetchBreakState])

  const handleEndBreakNow = async () => {
    setBusy(true)
    try {
      await api.post('/attendance/break/end')
      toast.success('Break ended. Work time resumed!')
      setShowModal(false)
      await fetchBreakState()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not end break')
    } finally {
      setBusy(false)
    }
  }

  if (!isEmployee || !showModal || !activeBreakType) return null

  const breakLabel = BREAK_NAMES[activeBreakType] || 'Break'

  return (
    <div
      className="modal fade show d-block"
      tabIndex="-1"
      role="dialog"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.72)', zIndex: 1090 }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content radius-16 border-0 shadow-lg overflow-hidden">
          <div className="modal-header text-white bg-warning-600 py-16 px-24 border-0">
            <h5 className="modal-title text-white fw-bold mb-0 d-flex align-items-center gap-2">
              <iconify-icon icon="solar:alarm-bold" className="text-2xl"></iconify-icon>
              <span>{breakLabel} Time Running Out!</span>
            </h5>
          </div>
          <div className="modal-body p-24">
            <div className="text-center py-12 px-16 mb-16 rounded-3 bg-warning-focus border border-warning-200">
              <div className="text-xs fw-bold text-warning-main text-uppercase mb-1">Remaining Break Time</div>
              <div className="display-6 fw-bold text-warning-main">{fmtCountdown(remainingSec)}</div>
            </div>
            <p className="text-secondary-light mb-0">
              Your <strong>{breakLabel}</strong> is about to finish. Please return and end your break manually when
              ready.
            </p>
          </div>
          <div className="modal-footer border-top py-16 px-24 d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => setShowModal(false)}
              disabled={busy}
            >
              Dismiss
            </button>
            <button
              type="button"
              className="btn btn-danger-600 fw-semibold"
              onClick={handleEndBreakNow}
              disabled={busy}
            >
              {busy ? 'Ending...' : `End ${breakLabel} Now`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
