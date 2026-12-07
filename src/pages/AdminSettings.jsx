import React, { useState, useEffect } from 'react'
import api from '../api/client'
import PageHeader from '../components/common/PageHeader'
import LoadingState from '../components/common/LoadingState'

export default function AdminSettings() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('shift') // 'shift' | 'half_day' | 'location'
  const [msg, setMsg] = useState({ type: '', text: '' })

  const [form, setForm] = useState({
    check_in_time: '09:30',
    check_out_time: '18:30',
    grace_minutes: 10,
    total_productive_hours: 8.0,
    break_unlock_mode: 'after_hours', // 'after_hours', 'fixed_time', 'anytime'
    break_min_worked_hours: 4.0,
    break_unlock_time: '13:45',
    lunch_minutes: 30,
    power1_minutes: 15,
    power2_minutes: 15,
    ot_buffer_hours: 1.0,
    missed_punch_max_free: 3,
    missed_punch_penalty_hours: 4.0,
    week_off_days: '5,6',
    half_first_work_hours: 4.0,
    half_first_start_time: '09:30',
    half_first_end_time: '13:30',
    half_first_allowed_breaks: '',
    half_second_work_hours: 4.0,
    half_second_start_time: '14:00',
    half_second_end_time: '18:30',
    half_second_allowed_breaks: 'power2',
    half_day_ot_buffer_hours: 1.0,
    short_leave_ot_buffer_hours: 1.0,
    short_leave_can_cover: false,
    short_leave_max_hours: 2.0,
    short_leave_first_window_hours: 2.0,
    short_leave_last_window_hours: 2.0,
    short_leave_allow_mid_shift: false,
    short_leave_monthly_limit: 0,
    geofence_enabled: true,
    office_name: '',
    office_latitude: '',
    office_longitude: '',
    office_radius_meters: 10,
  })

  // Location search and GPS states
  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchResults, setSearchResults] = useState([])
  const [detectingGps, setDetectingGps] = useState(false)

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/settings')
      if (res.data) {
        setForm({
          check_in_time: res.data.check_in_time || '09:30',
          check_out_time: res.data.check_out_time || '18:30',
          grace_minutes: res.data.grace_minutes ?? 10,
          total_productive_hours: res.data.total_productive_hours ?? 8.0,
          break_unlock_mode: res.data.break_unlock_mode || 'after_hours',
          break_min_worked_hours: res.data.break_min_worked_hours ?? 4.0,
          break_unlock_time: res.data.break_unlock_time || '13:45',
          lunch_minutes: res.data.lunch_minutes ?? 30,
          power1_minutes: res.data.power1_minutes ?? 15,
          power2_minutes: res.data.power2_minutes ?? 15,
          ot_buffer_hours: res.data.ot_buffer_hours ?? 1.0,
          missed_punch_max_free: res.data.missed_punch_max_free ?? 3,
          missed_punch_penalty_hours: res.data.missed_punch_penalty_hours ?? 4.0,
          week_off_days: res.data.week_off_days ?? '5,6',
          half_first_work_hours: res.data.half_first_work_hours ?? 4.0,
          half_first_start_time: res.data.half_first_start_time || '09:30',
          half_first_end_time: res.data.half_first_end_time || '13:30',
          half_first_allowed_breaks: res.data.half_first_allowed_breaks ?? '',
          half_second_work_hours: res.data.half_second_work_hours ?? 4.0,
          half_second_start_time: res.data.half_second_start_time || '14:00',
          half_second_end_time: res.data.half_second_end_time || '18:30',
          half_second_allowed_breaks: res.data.half_second_allowed_breaks ?? 'power2',
          half_day_ot_buffer_hours: res.data.half_day_ot_buffer_hours ?? 1.0,
          short_leave_ot_buffer_hours: res.data.short_leave_ot_buffer_hours ?? 1.0,
          short_leave_can_cover: Boolean(res.data.short_leave_can_cover ?? false),
          short_leave_max_hours: res.data.short_leave_max_hours ?? 2.0,
          short_leave_first_window_hours: res.data.short_leave_first_window_hours ?? 2.0,
          short_leave_last_window_hours: res.data.short_leave_last_window_hours ?? 2.0,
          short_leave_allow_mid_shift: Boolean(res.data.short_leave_allow_mid_shift ?? false),
          short_leave_monthly_limit: res.data.short_leave_monthly_limit ?? 0,
          geofence_enabled: Boolean(res.data.geofence_enabled ?? true),
          office_name: res.data.office_name || '',
          office_latitude:
            res.data.office_latitude !== null && res.data.office_latitude !== undefined
              ? res.data.office_latitude
              : '',
          office_longitude:
            res.data.office_longitude !== null && res.data.office_longitude !== undefined
              ? res.data.office_longitude
              : '',
          office_radius_meters: res.data.office_radius_meters ?? 10,
        })
      }
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.detail || 'Failed to load settings' })
    } finally {
      setLoading(false)
    }
  }

  const lunchVal = parseInt(form.lunch_minutes, 10)
  const power1Val = parseInt(form.power1_minutes, 10)
  const power2Val = parseInt(form.power2_minutes, 10)
  const hasValidBreakNums = !Number.isNaN(lunchVal) && !Number.isNaN(power1Val) && !Number.isNaN(power2Val) && lunchVal >= 0 && power1Val >= 0 && power2Val >= 0
  const totalBreakMinutes =
    (Number.isNaN(lunchVal) ? 0 : lunchVal) +
    (Number.isNaN(power1Val) ? 0 : power1Val) +
    (Number.isNaN(power2Val) ? 0 : power2Val)
  const isBreakTotalValid = hasValidBreakNums && totalBreakMinutes === 60

  const parseBreakSet = (csv) =>
    new Set(
      String(csv || '')
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter((s) => ['lunch', 'power1', 'power2'].includes(s))
    )

  const toggleHalfBreak = (field, slotKey) => {
    setForm((prev) => {
      const s = parseBreakSet(prev[field])
      if (s.has(slotKey)) s.delete(slotKey)
      else s.add(slotKey)
      const ordered = ['lunch', 'power1', 'power2'].filter((k) => s.has(k))
      return { ...prev, [field]: ordered.join(',') }
    })
  }

  const calcTimeWindowHours = (startStr, endStr) => {
    const sp = String(startStr || '').split(':').map(Number)
    const ep = String(endStr || '').split(':').map(Number)
    if (sp.length < 2 || ep.length < 2 || Number.isNaN(sp[0]) || Number.isNaN(ep[0])) return 0
    const diff = (ep[0] * 60 + ep[1]) - (sp[0] * 60 + sp[1])
    return diff > 0 ? Math.round((diff / 60) * 100) / 100 : 0
  }

  const handleToggleGeofence = async (e) => {
    const isChecked = e.target.checked
    setForm((prev) => ({ ...prev, geofence_enabled: isChecked }))
    try {
      await api.put('/admin/settings', {
        ...form,
        geofence_enabled: isChecked,
        grace_minutes: parseInt(form.grace_minutes, 10) || 0,
        total_productive_hours: parseFloat(form.total_productive_hours) || 8.0,
        break_min_worked_hours: parseFloat(form.break_min_worked_hours) || 4.0,
        lunch_minutes: Number.isNaN(lunchVal) ? 30 : lunchVal,
        power1_minutes: Number.isNaN(power1Val) ? 15 : power1Val,
        power2_minutes: Number.isNaN(power2Val) ? 15 : power2Val,
        ot_buffer_hours: Number.isNaN(parseFloat(form.ot_buffer_hours)) ? 1.0 : parseFloat(form.ot_buffer_hours),
        missed_punch_max_free: parseInt(form.missed_punch_max_free, 10) || 3,
        missed_punch_penalty_hours: parseFloat(form.missed_punch_penalty_hours) || 4.0,
        half_first_work_hours: parseFloat(form.half_first_work_hours) || 4.0,
        half_second_work_hours: parseFloat(form.half_second_work_hours) || 4.0,
        half_day_ot_buffer_hours: Number.isNaN(parseFloat(form.half_day_ot_buffer_hours)) ? 1.0 : parseFloat(form.half_day_ot_buffer_hours),
        short_leave_ot_buffer_hours: Number.isNaN(parseFloat(form.short_leave_ot_buffer_hours)) ? 1.0 : parseFloat(form.short_leave_ot_buffer_hours),
        short_leave_can_cover: Boolean(form.short_leave_can_cover),
        short_leave_max_hours: Number.isNaN(parseFloat(form.short_leave_max_hours)) ? 2.0 : parseFloat(form.short_leave_max_hours),
        short_leave_first_window_hours: Number.isNaN(parseFloat(form.short_leave_first_window_hours)) ? 2.0 : parseFloat(form.short_leave_first_window_hours),
        short_leave_last_window_hours: Number.isNaN(parseFloat(form.short_leave_last_window_hours)) ? 2.0 : parseFloat(form.short_leave_last_window_hours),
        short_leave_allow_mid_shift: Boolean(form.short_leave_allow_mid_shift),
        short_leave_monthly_limit: parseInt(form.short_leave_monthly_limit, 10) || 0,
        office_latitude: form.office_latitude !== '' ? parseFloat(form.office_latitude) : null,
        office_longitude: form.office_longitude !== '' ? parseFloat(form.office_longitude) : null,
        office_radius_meters: parseFloat(form.office_radius_meters) || 10.0,
      })
      setMsg({
        type: isChecked ? 'info' : 'warning',
        text: isChecked
          ? '✓ Geofence Enabled! Employees must be within office radius to Mark IN (Auto-saved).'
          : '✓ Geofence Disabled! Employees can now Mark IN from anywhere with GPS recorded (Auto-saved).',
      })
    } catch (err) {
      setMsg({
        type: 'danger',
        text: err.response?.data?.detail || 'Failed to update geofence state on server',
      })
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({
      ...prev,
      [name]:
        type === 'checkbox'
          ? checked
          : type === 'number'
          ? value === ''
            ? ''
            : parseFloat(value)
          : value,
    }))
  }

  const handleSearchLocation = async (e) => {
    if (e && e.preventDefault) e.preventDefault()
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return
    setSearching(true)
    setSearchResults([])
    try {
      const res = await api.get('/admin/settings/search-location', {
        params: { q: searchQuery.trim() },
      })
      if (res.data && res.data.length > 0) {
        setSearchResults(res.data)
      } else {
        setMsg({ type: 'warning', text: `No places found matching "${searchQuery}". Try a broader area or city name.` })
      }
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.detail || 'Location search failed' })
    } finally {
      setSearching(false)
    }
  }

  const selectSearchResult = (item) => {
    setForm((prev) => ({
      ...prev,
      office_name: item.name || item.display_name.split(',').slice(0, 3).join(','),
      office_latitude: item.latitude,
      office_longitude: item.longitude,
    }))
    setSearchResults([])
    setSearchQuery('')
    setMsg({
      type: 'success',
      text: `Selected: ${item.name || item.display_name} (${item.latitude.toFixed(6)}, ${item.longitude.toFixed(6)})`,
    })
  }

  const handleUseCurrentGPS = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.')
      return
    }
    setDetectingGps(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = parseFloat(pos.coords.latitude.toFixed(6))
        const lon = parseFloat(pos.coords.longitude.toFixed(6))
        
        let resolvedName = `Lat: ${lat}, Lon: ${lon}`
        try {
          const revRes = await api.get('/admin/settings/reverse-geocode', {
            params: { lat, lon },
          })
          if (revRes.data?.location_name) {
            resolvedName = revRes.data.location_name
          }
        } catch {
          // fallback to coordinates
        }

        setForm((prev) => ({
          ...prev,
          office_latitude: lat,
          office_longitude: lon,
          office_name: resolvedName,
        }))
        const accM = pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null
        setMsg({
          type: accM && accM > 120 ? 'warning' : 'success',
          text: `Captured location: ${resolvedName} (${lat}, ${lon})${accM ? ` • Accuracy ±${accM}m` : ''}${accM && accM > 120 ? ' — Tip: For pinpoint coordinates, set GPS from a phone or search exact address.' : ''}`,
        })
        setDetectingGps(false)
      },
      (err) => {
        setMsg({ type: 'danger', text: err.message || 'Could not detect browser location.' })
        setDetectingGps(false)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!isBreakTotalValid) {
      setMsg({
        type: 'danger',
        text: `Total break across Lunch + Power 1 + Power 2 must equal exactly 60 minutes (currently ${totalBreakMinutes}m).`,
      })
      return
    }
    setSaving(true)
    setMsg({ type: '', text: '' })
    try {
      const payload = {
        ...form,
        grace_minutes: parseInt(form.grace_minutes, 10) || 0,
        total_productive_hours: parseFloat(form.total_productive_hours) || 8.0,
        break_min_worked_hours: parseFloat(form.break_min_worked_hours) || 4.0,
        lunch_minutes: lunchVal,
        power1_minutes: power1Val,
        power2_minutes: power2Val,
        ot_buffer_hours: Number.isNaN(parseFloat(form.ot_buffer_hours)) ? 1.0 : parseFloat(form.ot_buffer_hours),
        missed_punch_max_free: parseInt(form.missed_punch_max_free, 10) || 3,
        missed_punch_penalty_hours: parseFloat(form.missed_punch_penalty_hours) || 4.0,
        half_first_work_hours: parseFloat(form.half_first_work_hours) || 4.0,
        half_second_work_hours: parseFloat(form.half_second_work_hours) || 4.0,
        half_day_ot_buffer_hours: Number.isNaN(parseFloat(form.half_day_ot_buffer_hours)) ? 1.0 : parseFloat(form.half_day_ot_buffer_hours),
        short_leave_ot_buffer_hours: Number.isNaN(parseFloat(form.short_leave_ot_buffer_hours)) ? 1.0 : parseFloat(form.short_leave_ot_buffer_hours),
        short_leave_can_cover: Boolean(form.short_leave_can_cover),
        short_leave_max_hours: Number.isNaN(parseFloat(form.short_leave_max_hours)) ? 2.0 : parseFloat(form.short_leave_max_hours),
        short_leave_first_window_hours: Number.isNaN(parseFloat(form.short_leave_first_window_hours)) ? 2.0 : parseFloat(form.short_leave_first_window_hours),
        short_leave_last_window_hours: Number.isNaN(parseFloat(form.short_leave_last_window_hours)) ? 2.0 : parseFloat(form.short_leave_last_window_hours),
        short_leave_allow_mid_shift: Boolean(form.short_leave_allow_mid_shift),
        short_leave_monthly_limit: parseInt(form.short_leave_monthly_limit, 10) || 0,
        office_latitude: form.office_latitude !== '' ? parseFloat(form.office_latitude) : null,
        office_longitude: form.office_longitude !== '' ? parseFloat(form.office_longitude) : null,
        office_radius_meters: parseFloat(form.office_radius_meters) || 10.0,
      }
      await api.put('/admin/settings', payload)
      setMsg({ type: 'success', text: 'All Attendance, Working Hours & Office Geofence settings saved successfully!' })
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.detail || 'Failed to update settings' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingState text="Loading Attendance Settings..." />

  return (
    <div className="dashboard-main-body">
      <PageHeader
        title="Attendance & Office Settings"
        breadcrumb="Office Settings"
      />

      {msg.text && (
        <div className={`alert alert-${msg.type} alert-dismissible fade show d-flex align-items-center justify-content-between mb-24`} role="alert">
          <div>{msg.text}</div>
          <button type="button" className="btn-close" onClick={() => setMsg({ type: '', text: '' })}></button>
        </div>
      )}

      <form onSubmit={handleSave}>
        {/* Admin Settings Navigation Tabs */}
        <div className="card mb-20">
          <div className="card-body p-12 d-flex flex-wrap gap-2">
            {[
              { id: 'shift', label: 'Shift & Break Policy', icon: 'solar:clock-circle-bold' },
              { id: 'half_day', label: 'Half-Day Rules', icon: 'solar:pie-chart-2-bold' },
              { id: 'short_leave', label: 'Short Leave Rules', icon: 'solar:hourglass-bold' },
              { id: 'location', label: 'Office & Geofencing', icon: 'solar:map-point-wave-bold' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`btn d-inline-flex align-items-center gap-2 px-16 py-8 radius-8 ${
                  activeTab === t.id ? 'btn-primary-600' : 'btn-outline-secondary'
                }`}
                onClick={() => setActiveTab(t.id)}
              >
                <iconify-icon icon={t.icon} className="text-lg"></iconify-icon>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="row gy-4">
          {/* Working Hours & Shift Rules */}
          {activeTab === 'shift' && (
          <div className="col-12">
            <div className="card h-100">
              <div className="card-header border-bottom">
                <h6 className="card-title mb-0 d-flex align-items-center gap-2">
                  <iconify-icon icon="solar:clock-circle-bold" className="text-primary-600 text-xl"></iconify-icon>
                  Daily Shift & Working Hours
                </h6>
              </div>
              <div className="card-body p-24">
                <div className="row gy-3">
                  <div className="col-sm-6">
                    <label className="form-label fw-semibold">Check-in Time (Shift Start)</label>
                    <input
                      type="time"
                      className="form-control"
                      name="check_in_time"
                      value={form.check_in_time}
                      onChange={handleChange}
                      required
                    />
                    <small className="text-muted">Scheduled punch-in start time</small>
                  </div>

                  <div className="col-sm-6">
                    <label className="form-label fw-semibold">Check-out Time (Shift End)</label>
                    <input
                      type="time"
                      className="form-control"
                      name="check_out_time"
                      value={form.check_out_time}
                      onChange={handleChange}
                      required
                    />
                    <small className="text-muted">Scheduled punch-out end time</small>
                  </div>

                  <div className="col-sm-6">
                    <label className="form-label fw-semibold">Morning Grace Period (Minutes)</label>
                    <input
                      type="number"
                      min="0"
                      max="60"
                      className="form-control"
                      name="grace_minutes"
                      value={form.grace_minutes}
                      onChange={handleChange}
                      required
                    />
                    <small className="text-muted">Punches within grace snap to start time</small>
                  </div>

                  <div className="col-sm-6">
                    <label className="form-label fw-semibold">Target Productive Hours</label>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      max="16"
                      className="form-control"
                      name="total_productive_hours"
                      value={form.total_productive_hours}
                      onChange={handleChange}
                      required
                    />
                    <small className="text-muted">Net worked hours required daily (e.g. 7.0 or 8.0)</small>
                  </div>

                  <div className="col-sm-6">
                    <label className="form-label fw-semibold">Overtime (OT) Buffer (Hours)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="5"
                      className="form-control"
                      name="ot_buffer_hours"
                      value={form.ot_buffer_hours}
                      onChange={handleChange}
                      required
                    />
                    <small className="text-muted">Unpaid buffer after shift before Auto-OT and manual OT unlock</small>
                  </div>

                  <div className="col-sm-3">
                    <label className="form-label fw-semibold">Free Missed Warnings</label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      className="form-control"
                      name="missed_punch_max_free"
                      value={form.missed_punch_max_free}
                      onChange={handleChange}
                      required
                    />
                    <small className="text-muted">Warnings/fixes per month</small>
                  </div>

                  <div className="col-sm-3">
                    <label className="form-label fw-semibold">4th Strike Penalty (Hrs)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      max="8"
                      className="form-control"
                      name="missed_punch_penalty_hours"
                      value={form.missed_punch_penalty_hours}
                      onChange={handleChange}
                      required
                    />
                    <small className="text-muted">Deducted on 4th time (e.g. 3–4h)</small>
                  </div>

                  <div className="col-12">
                    <label className="form-label fw-semibold">Weekly Off Days (Paid)</label>
                    <div className="d-flex flex-wrap gap-2">
                      {[
                        { id: '0', label: 'Mon' },
                        { id: '1', label: 'Tue' },
                        { id: '2', label: 'Wed' },
                        { id: '3', label: 'Thu' },
                        { id: '4', label: 'Fri' },
                        { id: '5', label: 'Sat' },
                        { id: '6', label: 'Sun' },
                      ].map((dayOpt) => {
                        const selectedSet = new Set(
                          String(form.week_off_days || '')
                            .split(',')
                            .map((s) => s.trim())
                            .filter((s) => s !== '' && s !== 'none')
                        )
                        const active = selectedSet.has(dayOpt.id)
                        return (
                          <button
                            key={dayOpt.id}
                            type="button"
                            className={`btn btn-sm ${active ? 'btn-primary-600' : 'btn-outline-secondary'}`}
                            onClick={() => {
                              if (active) selectedSet.delete(dayOpt.id)
                              else selectedSet.add(dayOpt.id)
                              const next = Array.from(selectedSet).sort().join(',') || 'none'
                              setForm((prev) => ({ ...prev, week_off_days: next }))
                            }}
                          >
                            {dayOpt.label}
                          </button>
                        )
                      })}
                    </div>
                    <small className="text-muted d-block mt-1">
                      Default: Sat &amp; Sun. Weekly off days automatically show &ldquo;Week Off • Paid&rdquo; and add to monthly salary.
                    </small>
                  </div>
                </div>

                {/* Break Timing & Unlock Rules */}
                <hr className="my-20" />
                <h6 className="fw-semibold text-sm mb-16 d-flex align-items-center gap-2">
                  <iconify-icon icon="solar:cup-outline" className="text-primary-600 text-lg"></iconify-icon>
                  Break Timing & Unlock Rules
                </h6>

                <div className="mb-16">
                  <label className="form-label fw-semibold text-xs text-uppercase text-secondary-light">
                    When Can Employees Take Breaks?
                  </label>
                  <div className="d-flex flex-column gap-2 mt-1">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="break_unlock_mode"
                        id="break_mode_after_hours"
                        value="after_hours"
                        checked={form.break_unlock_mode === 'after_hours'}
                        onChange={handleChange}
                      />
                      <label className="form-check-label fw-medium" htmlFor="break_mode_after_hours">
                        After Working Minimum Shift Hours (e.g. after working 4 hours)
                      </label>
                    </div>
                    {form.break_unlock_mode === 'after_hours' && (
                      <div className="ms-4 mb-2">
                        <label className="form-label text-xs fw-semibold">Minimum Hours to Work Before Break:</label>
                        <input
                          type="number"
                          step="0.5"
                          min="1"
                          max="8"
                          className="form-control form-control-sm w-50"
                          name="break_min_worked_hours"
                          value={form.break_min_worked_hours}
                          onChange={handleChange}
                        />
                      </div>
                    )}

                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="break_unlock_mode"
                        id="break_mode_fixed_time"
                        value="fixed_time"
                        checked={form.break_unlock_mode === 'fixed_time'}
                        onChange={handleChange}
                      />
                      <label className="form-check-label fw-medium" htmlFor="break_mode_fixed_time">
                        Fixed Clock Time (e.g. after 01:45 PM)
                      </label>
                    </div>
                    {form.break_unlock_mode === 'fixed_time' && (
                      <div className="ms-4 mb-2">
                        <label className="form-label text-xs fw-semibold">Daily Unlock Time:</label>
                        <input
                          type="time"
                          className="form-control form-control-sm w-50"
                          name="break_unlock_time"
                          value={form.break_unlock_time}
                          onChange={handleChange}
                        />
                      </div>
                    )}

                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="break_unlock_mode"
                        id="break_mode_anytime"
                        value="anytime"
                        checked={form.break_unlock_mode === 'anytime'}
                        onChange={handleChange}
                      />
                      <label className="form-check-label fw-medium" htmlFor="break_mode_anytime">
                        Flexible / Anytime (Employees can take break anytime after Clocking IN)
                      </label>
                    </div>
                  </div>
                </div>

                <div className="row gy-3">
                  <div className="col-4">
                    <label className="form-label fw-semibold text-xs">Lunch (Minutes)</label>
                    <input
                      type="number"
                      min="0"
                      max="60"
                      className="form-control"
                      name="lunch_minutes"
                      value={form.lunch_minutes}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="col-4">
                    <label className="form-label fw-semibold text-xs">Power Break 1</label>
                    <input
                      type="number"
                      min="0"
                      max="60"
                      className="form-control"
                      name="power1_minutes"
                      value={form.power1_minutes}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="col-4">
                    <label className="form-label fw-semibold text-xs">Power Break 2</label>
                    <input
                      type="number"
                      min="0"
                      max="60"
                      className="form-control"
                      name="power2_minutes"
                      value={form.power2_minutes}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="col-12">
                    <div
                      className={`alert py-8 px-12 text-xs mb-0 ${
                        isBreakTotalValid ? 'alert-success' : 'alert-danger'
                      }`}
                    >
                      {isBreakTotalValid ? (
                        <span>
                          ✓ Total Break Pool: <strong>{totalBreakMinutes} / 60 minutes</strong> (Exact 60m requirement met).
                        </span>
                      ) : (
                        <span>
                          Total Break Pool: <strong>{totalBreakMinutes} / 60 minutes</strong> — Must equal{' '}
                          <strong>exactly 60 minutes</strong> (neither less nor more) to save.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          )}

          {/* Half-Day Rules Tab */}
          {activeTab === 'half_day' && (
            <>
              <div className="col-12">
                <div className="alert alert-info py-10 px-16 mb-0 text-sm">
                  <strong>Admin Half-Day Control:</strong> Set exact work timings, real required work hours, and check which breaks are allowed for <strong>1st Half</strong> and <strong>2nd Half</strong> shifts. Allowed breaks on Half-Day are NOT deducted from worked hours; Paid Half Leave covers remaining target hours.
                </div>
              </div>
              {[
                {
                  title: '1st Half Working Shift (Morning Duty)',
                  subtitle: 'Applies when employee works Morning and takes 2nd Half Off',
                  hoursField: 'half_first_work_hours',
                  startField: 'half_first_start_time',
                  endField: 'half_first_end_time',
                  breaksField: 'half_first_allowed_breaks',
                  icon: 'solar:sunrise-bold',
                  accent: 'text-warning-main',
                },
                {
                  title: '2nd Half Working Shift (Afternoon Duty)',
                  subtitle: 'Applies when employee takes 1st Half Off and works Afternoon',
                  hoursField: 'half_second_work_hours',
                  startField: 'half_second_start_time',
                  endField: 'half_second_end_time',
                  breaksField: 'half_second_allowed_breaks',
                  icon: 'solar:sunset-bold',
                  accent: 'text-info-main',
                },
              ].map((cfg) => {
                const winHrs = calcTimeWindowHours(form[cfg.startField], form[cfg.endField])
                const reqHrs = parseFloat(form[cfg.hoursField]) || 0
                const fullT = parseFloat(form.total_productive_hours) || 8.0
                const otBuf = Number.isNaN(parseFloat(form.ot_buffer_hours)) ? 1.0 : parseFloat(form.ot_buffer_hours)
                const leaveCredit = Math.max(0, Math.round((fullT - reqHrs) * 100) / 100)
                const brkSet = parseBreakSet(form[cfg.breaksField])
                return (
                  <div key={cfg.hoursField} className="col-lg-6">
                    <div className="card h-100">
                      <div className="card-header border-bottom">
                        <h6 className="card-title mb-0 d-flex align-items-center gap-2">
                          <iconify-icon icon={cfg.icon} className={`${cfg.accent} text-xl`}></iconify-icon>
                          {cfg.title}
                        </h6>
                        <small className="text-secondary-light">{cfg.subtitle}</small>
                      </div>
                      <div className="card-body p-24">
                        <div className="row gy-3">
                          <div className="col-sm-6">
                            <label className="form-label fw-semibold">Work Start Time</label>
                            <input
                              type="time"
                              className="form-control"
                              name={cfg.startField}
                              value={form[cfg.startField]}
                              onChange={handleChange}
                              required
                            />
                          </div>
                          <div className="col-sm-6">
                            <label className="form-label fw-semibold">Work End Time</label>
                            <input
                              type="time"
                              className="form-control"
                              name={cfg.endField}
                              value={form[cfg.endField]}
                              onChange={handleChange}
                              required
                            />
                          </div>

                          <div className="col-12 d-flex flex-wrap align-items-center justify-content-between gap-2">
                            <span className={`badge ${winHrs > 0 ? 'bg-primary-light text-primary-600' : 'bg-danger-focus text-danger-main'} px-12 py-6`}>
                              {winHrs > 0 ? `Selected Window: ${winHrs} hrs` : 'End time must be after Start time'}
                            </span>
                            {winHrs > 0 && (
                              <button
                                type="button"
                                className="btn btn-xs btn-outline-primary"
                                onClick={() => setForm((p) => ({ ...p, [cfg.hoursField]: winHrs }))}
                              >
                                Use {winHrs}h as Work Hours
                              </button>
                            )}
                          </div>

                          <div className="col-12">
                            <label className="form-label fw-semibold">Required Real Work Hours</label>
                            <input
                              type="number"
                              step="0.25"
                              min="0.5"
                              max="12"
                              className="form-control"
                              name={cfg.hoursField}
                              value={form[cfg.hoursField]}
                              onChange={handleChange}
                              required
                            />
                            <small className="text-muted">
                              Regular pay up to <strong>{reqHrs}h</strong> • Buffer <strong>{reqHrs}h → {reqHrs + otBuf}h</strong> • OT starts &gt; <strong>{reqHrs + otBuf}h</strong> • Paid Half Leave adds <strong>+{leaveCredit}h</strong>
                            </small>
                          </div>

                          <div className="col-12">
                            <label className="form-label fw-semibold d-block">Allowed Breaks for This Half-Day</label>
                            <div className="d-flex flex-wrap gap-3 mt-1">
                              {[
                                { key: 'lunch', label: `Lunch (${form.lunch_minutes || 0}m)` },
                                { key: 'power1', label: `Power Break 1 (${form.power1_minutes || 0}m)` },
                                { key: 'power2', label: `Power Break 2 (${form.power2_minutes || 0}m)` },
                              ].map((bOpt) => {
                                const cid = `${cfg.breaksField}_${bOpt.key}`
                                return (
                                  <div key={bOpt.key} className="form-check border rounded px-12 py-8 bg-neutral-50">
                                    <input
                                      className="form-check-input ms-0 me-2"
                                      type="checkbox"
                                      id={cid}
                                      checked={brkSet.has(bOpt.key)}
                                      onChange={() => toggleHalfBreak(cfg.breaksField, bOpt.key)}
                                    />
                                    <label className="form-check-label fw-medium text-sm" htmlFor={cid}>
                                      {bOpt.label}
                                    </label>
                                  </div>
                                )
                              })}
                            </div>
                            <small className="text-muted d-block mt-2">
                              {brkSet.size === 0
                                ? 'No breaks allowed for this half-day shift.'
                                : `Allowed (${brkSet.size}): ${Array.from(brkSet).join(', ')} (not deducted from worked hours).`}
                            </small>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}

              {/* Half-Day Buffer Rule */}
              <div className="col-12">
                <div className="card">
                  <div className="card-header border-bottom">
                    <h6 className="card-title mb-0 d-flex align-items-center gap-2">
                      <iconify-icon icon="solar:shield-check-bold" className="text-primary-600 text-xl"></iconify-icon>
                      Half-Day OT Buffer Rule (Global Default)
                    </h6>
                    <small className="text-secondary-light">
                      Can also be customized individually per employee in Edit User (by Admin or authorized HR).
                    </small>
                  </div>
                  <div className="card-body p-24">
                    <div className="row gy-4">
                      <div className="col-md-6">
                        <label className="form-label fw-semibold">Half-Day OT Buffer (Hours)</label>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          max="4"
                          className="form-control"
                          name="half_day_ot_buffer_hours"
                          value={form.half_day_ot_buffer_hours}
                          onChange={handleChange}
                          required
                        />
                        <div className="d-flex gap-2 mt-2">
                          <button
                            type="button"
                            className="btn btn-xs btn-outline-success"
                            onClick={() => setForm((p) => ({ ...p, half_day_ot_buffer_hours: 0 }))}
                          >
                            0h (Pay &gt; Target as OT)
                          </button>
                          <button
                            type="button"
                            className="btn btn-xs btn-outline-secondary"
                            onClick={() => setForm((p) => ({ ...p, half_day_ot_buffer_hours: 1.0 }))}
                          >
                            1h Buffer
                          </button>
                        </div>
                        <small className="text-muted d-block mt-1">
                          Set to <strong>0</strong> if working more than Half-Day target (e.g. &gt;4h) should be paid immediately.
                        </small>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Short Leave Rules Tab */}
          {activeTab === 'short_leave' && (
            <>
              <div className="col-12">
                <div className="alert alert-info py-10 px-16 mb-0 text-sm">
                  <strong>Admin Short Leave Control:</strong> Configure max Short Leave duration per day, shift-edge windows (first N hours / last N hours), mid-shift permission, monthly count cap, OT buffer, and whether employees can cover lost Unpaid Short Leave hours.
                </div>
              </div>

              <div className="col-lg-6">
                <div className="card h-100">
                  <div className="card-header border-bottom">
                    <h6 className="card-title mb-0 d-flex align-items-center gap-2">
                      <iconify-icon icon="solar:hourglass-bold" className="text-primary-600 text-xl"></iconify-icon>
                      Duration, Shift Windows &amp; Monthly Cap
                    </h6>
                  </div>
                  <div className="card-body p-24">
                    <div className="row gy-3">
                      <div className="col-sm-6">
                        <label className="form-label fw-semibold">Max Hours per Short Leave</label>
                        <input
                          type="number"
                          step="0.25"
                          min="0.5"
                          max="6"
                          className="form-control"
                          name="short_leave_max_hours"
                          value={form.short_leave_max_hours}
                          onChange={handleChange}
                          required
                        />
                        <small className="text-muted">Maximum short leave duration (e.g. 2h)</small>
                      </div>

                      <div className="col-sm-6">
                        <label className="form-label fw-semibold">Monthly Short Leave Limit</label>
                        <input
                          type="number"
                          step="1"
                          min="0"
                          max="31"
                          className="form-control"
                          name="short_leave_monthly_limit"
                          value={form.short_leave_monthly_limit}
                          onChange={handleChange}
                          required
                        />
                        <small className="text-muted">0 = Unlimited per month</small>
                      </div>

                      <div className="col-sm-6">
                        <label className="form-label fw-semibold">First Window After Shift Start (Hrs)</label>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          max="6"
                          className="form-control"
                          name="short_leave_first_window_hours"
                          value={form.short_leave_first_window_hours}
                          onChange={handleChange}
                          required
                        />
                        <small className="text-muted">0 = Morning window disabled</small>
                      </div>

                      <div className="col-sm-6">
                        <label className="form-label fw-semibold">Last Window Before Shift End (Hrs)</label>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          max="6"
                          className="form-control"
                          name="short_leave_last_window_hours"
                          value={form.short_leave_last_window_hours}
                          onChange={handleChange}
                          required
                        />
                        <small className="text-muted">0 = Evening window disabled</small>
                      </div>

                      <div className="col-12">
                        <div className="form-check form-switch border rounded p-12 bg-neutral-50">
                          <input
                            className="form-check-input ms-0 me-2"
                            type="checkbox"
                            role="switch"
                            id="shortLeaveAllowMidSwitch"
                            name="short_leave_allow_mid_shift"
                            checked={Boolean(form.short_leave_allow_mid_shift)}
                            onChange={handleChange}
                          />
                          <label className="form-check-label fw-semibold text-sm" htmlFor="shortLeaveAllowMidSwitch">
                            {form.short_leave_allow_mid_shift
                              ? 'Mid-Shift Short Leave Allowed (Anytime inside shift)'
                              : 'Shift-Edge Only (Restricted to First / Last window)'}
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-lg-6">
                <div className="card h-100">
                  <div className="card-header border-bottom">
                    <h6 className="card-title mb-0 d-flex align-items-center gap-2">
                      <iconify-icon icon="solar:shield-check-bold" className="text-primary-600 text-xl"></iconify-icon>
                      Short Leave Cover &amp; OT Rules (Global Default)
                    </h6>
                    <small className="text-secondary-light">
                      Can also be customized individually per employee in Edit User.
                    </small>
                  </div>
                  <div className="card-body p-24">
                    <div className="row gy-3">
                      <div className="col-12">
                        <label className="form-label fw-semibold">Short Leave OT Buffer (Hours)</label>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          max="4"
                          className="form-control"
                          name="short_leave_ot_buffer_hours"
                          value={form.short_leave_ot_buffer_hours}
                          onChange={handleChange}
                          required
                        />
                        <div className="d-flex gap-2 mt-2">
                          <button
                            type="button"
                            className="btn btn-xs btn-outline-success"
                            onClick={() => setForm((p) => ({ ...p, short_leave_ot_buffer_hours: 0 }))}
                          >
                            0h (No Buffer)
                          </button>
                          <button
                            type="button"
                            className="btn btn-xs btn-outline-secondary"
                            onClick={() => setForm((p) => ({ ...p, short_leave_ot_buffer_hours: 1.0 }))}
                          >
                            1h Buffer
                          </button>
                        </div>
                        <small className="text-muted d-block mt-1">
                          Unpaid buffer after Short Leave work target before OT starts.
                        </small>
                      </div>

                      <div className="col-12">
                        <label className="form-label fw-semibold d-block">Can Employee Cover Short Leave?</label>
                        <div className="form-check form-switch border rounded p-12 bg-neutral-50 mt-1">
                          <input
                            className="form-check-input ms-0 me-2"
                            type="checkbox"
                            role="switch"
                            id="shortLeaveCanCoverSwitch"
                            name="short_leave_can_cover"
                            checked={Boolean(form.short_leave_can_cover)}
                            onChange={handleChange}
                          />
                          <label className="form-check-label fw-semibold text-sm" htmlFor="shortLeaveCanCoverSwitch">
                            {form.short_leave_can_cover ? 'Allowed: Can Cover Extra Hours' : 'Blocked: Capped at Short Target'}
                          </label>
                        </div>
                        <small className="text-muted d-block mt-2">
                          When ON, an employee on Unpaid Short Leave can stay longer to cover lost short-leave hours (up to {form.total_productive_hours}h full target).
                        </small>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Office Location & Geofencing */}
          {activeTab === 'location' && (
          <div className="col-12">
            <div className="card h-100">
              <div className="card-header border-bottom d-flex align-items-center justify-content-between">
                <h6 className="card-title mb-0 d-flex align-items-center gap-2">
                  <iconify-icon icon="solar:map-point-wave-bold" className="text-primary-600 text-xl"></iconify-icon>
                  Office Location &amp; Geofencing
                </h6>
                <div className="form-check form-switch m-0">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    role="switch"
                    id="geofenceSwitch"
                    name="geofence_enabled"
                    checked={form.geofence_enabled}
                    onChange={handleToggleGeofence}
                  />
                  <label className="form-check-label fw-semibold text-xs" htmlFor="geofenceSwitch">
                    {form.geofence_enabled ? 'Geofence Active (Restricted)' : 'Geofence Disabled (Allow Anywhere)'}
                  </label>
                </div>
              </div>
              <div className="card-body p-24">
                {!form.geofence_enabled ? (
                  <div className="alert alert-warning py-8 px-12 text-xs mb-16 d-flex align-items-center gap-2" role="alert">
                    <iconify-icon icon="solar:shield-warning-bold" className="text-base text-warning-main"></iconify-icon>
                    <span><strong>Geofence is currently Disabled.</strong> Employees can Mark IN and OUT from any location. Their real GPS location is still captured for attendance records.</span>
                  </div>
                ) : (
                  <p className="text-secondary-light text-sm mb-16">
                    Employees must be within the specified radius of the office to Mark IN.
                  </p>
                )}

                {/* Real Address Search */}
                <div className="mb-20">
                  <label className="form-label fw-semibold">Search Real Office Address / Area</label>
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Type city, area, landmark, or PIN code (e.g. Dadri, Greater Noida, Sector 62, 201318...)"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleSearchLocation(e)
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-primary d-flex align-items-center gap-1"
                      onClick={handleSearchLocation}
                      disabled={searching || !searchQuery.trim()}
                    >
                      {searching ? (
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                      ) : (
                        <iconify-icon icon="solar:magnifer-linear"></iconify-icon>
                      )}
                      Search
                    </button>
                  </div>

                  {/* Search Results Dropdown */}
                  {searchResults.length > 0 && (
                    <div className="list-group mt-2 border rounded shadow-sm overflow-hidden" style={{ maxHeight: 220, overflowY: 'auto' }}>
                      {searchResults.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="list-group-item list-group-item-action text-start py-8 px-12"
                          onClick={() => selectSearchResult(item)}
                        >
                          <div className="d-flex align-items-center gap-2">
                            <iconify-icon icon="solar:map-point-bold" className="text-primary-600 text-lg flex-shrink-0"></iconify-icon>
                            <div className="overflow-hidden">
                              <span className="fw-semibold text-sm d-block text-truncate text-dark">
                                {item.name || item.display_name.split(',')[0]}
                              </span>
                              <small className="text-secondary-light d-block text-truncate text-xs">
                                {item.display_name}
                              </small>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-16">
                  <span className="text-xs text-secondary-light">Or detect your exact current spot:</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
                    onClick={handleUseCurrentGPS}
                    disabled={detectingGps}
                  >
                    {detectingGps ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-1" role="status"></span>
                        Detecting Hardware GPS...
                      </>
                    ) : (
                      <>
                        <iconify-icon icon="solar:point-on-map-bold"></iconify-icon>
                        Use Current Browser GPS
                      </>
                    )}
                  </button>
                </div>

                <div className="row gy-3">
                  <div className="col-12">
                    <label className="form-label fw-semibold">Office Name / Label</label>
                    <input
                      type="text"
                      className="form-control"
                      name="office_name"
                      placeholder="e.g. Dadri Operations Office, Greater Noida"
                      value={form.office_name}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="col-sm-6">
                    <label className="form-label fw-semibold">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      className="form-control"
                      name="office_latitude"
                      placeholder="e.g. 28.605676"
                      value={form.office_latitude}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="col-sm-6">
                    <label className="form-label fw-semibold">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      className="form-control"
                      name="office_longitude"
                      placeholder="e.g. 77.454304"
                      value={form.office_longitude}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label fw-semibold">Punch Geofence Radius (Meters)</label>
                    <select
                      className="form-select"
                      name="office_radius_meters"
                      value={form.office_radius_meters}
                      onChange={handleChange}
                    >
                      <option value="10">10 Meters (Exact office floor)</option>
                      <option value="25">25 Meters (Office unit & doorstep)</option>
                      <option value="50">50 Meters (Whole building perimeter)</option>
                      <option value="100">100 Meters (Broad block / Campus)</option>
                      <option value="200">200 Meters (Business park area)</option>
                    </select>
                    <small className="text-muted">
                      Employees outside this radius will be blocked with exact distance warning when geofence is active.
                    </small>
                  </div>

                  {form.office_latitude && form.office_longitude && (
                    <div className="col-12 mt-12">
                      <div className="p-12 radius-8 bg-neutral-100 border d-flex align-items-center justify-content-between">
                        <div className="d-flex align-items-center gap-2">
                          <iconify-icon icon="solar:map-point-bold" className="text-success-600 text-lg"></iconify-icon>
                          <div>
                            <span className="text-xs fw-semibold text-dark d-block">
                              Pin set: {form.office_name || 'Configured Location'}
                            </span>
                            <span className="text-xs text-secondary-light">
                              {Number(form.office_latitude).toFixed(6)}, {Number(form.office_longitude).toFixed(6)} • Radius: {form.office_radius_meters}m
                            </span>
                          </div>
                        </div>
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${form.office_latitude}&mlon=${form.office_longitude}#map=18/${form.office_latitude}/${form.office_longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-xs btn-outline-primary d-inline-flex align-items-center gap-1"
                        >
                          <iconify-icon icon="solar:square-top-down-outline"></iconify-icon>
                          View on Real Map
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          )}

          {/* Submit Actions */}
          <div className="col-12">
            <div className="card">
              <div className="card-body p-20 d-flex justify-content-end gap-3">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={fetchSettings}
                  disabled={saving}
                >
                  Discard Changes
                </button>
                <button type="submit" className="btn btn-primary px-32" disabled={saving || !isBreakTotalValid}>
                  {saving ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Saving Settings...
                    </>
                  ) : (
                    'Save All Settings'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
