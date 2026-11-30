import React, { useState, useEffect } from 'react'
import api from '../api/client'
import PageHeader from '../components/common/PageHeader'
import LoadingState from '../components/common/LoadingState'

export default function AdminSettings() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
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
    geofence_enabled: true,
    office_name: '',
    office_latitude: '',
    office_longitude: '',
    office_radius_meters: 10,
  })

  // Location search states
  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchResults, setSearchResults] = useState([])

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
          geofence_enabled: Boolean(res.data.geofence_enabled ?? true),
          office_name: res.data.office_name || '',
          office_latitude: res.data.office_latitude !== null && res.data.office_latitude !== undefined ? res.data.office_latitude : '',
          office_longitude: res.data.office_longitude !== null && res.data.office_longitude !== undefined ? res.data.office_longitude : '',
          office_radius_meters: res.data.office_radius_meters ?? 10,
        })
      }
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.detail || 'Failed to load settings' })
    } finally {
      setLoading(false)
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
    e.preventDefault()
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return
    setSearching(true)
    try {
      const res = await api.get('/admin/settings/search-location', {
        params: { q: searchQuery.trim() },
      })
      setSearchResults(res.data || [])
    } catch {
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }

  const selectSearchResult = (item) => {
    setForm((prev) => ({
      ...prev,
      office_name: item.display_name.split(',')[0],
      office_latitude: item.latitude,
      office_longitude: item.longitude,
    }))
    setSearchResults([])
    setSearchQuery('')
  }

  const handleUseCurrentGPS = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          office_latitude: parseFloat(pos.coords.latitude.toFixed(6)),
          office_longitude: parseFloat(pos.coords.longitude.toFixed(6)),
        }))
        setMsg({ type: 'info', text: 'Captured current browser GPS coordinates!' })
      },
      (err) => {
        alert(`Location access denied or unavailable: ${err.message}`)
      },
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMsg({ type: '', text: '' })
    try {
      const payload = {
        ...form,
        grace_minutes: parseInt(form.grace_minutes, 10) || 0,
        total_productive_hours: parseFloat(form.total_productive_hours) || 8.0,
        break_min_worked_hours: parseFloat(form.break_min_worked_hours) || 4.0,
        lunch_minutes: parseInt(form.lunch_minutes, 10) || 30,
        power1_minutes: parseInt(form.power1_minutes, 10) || 15,
        power2_minutes: parseInt(form.power2_minutes, 10) || 15,
        ot_buffer_hours: parseFloat(form.ot_buffer_hours) || 1.0,
        geofence_enabled: Boolean(form.geofence_enabled),
        office_latitude: form.office_latitude !== '' ? parseFloat(form.office_latitude) : null,
        office_longitude: form.office_longitude !== '' ? parseFloat(form.office_longitude) : null,
        office_radius_meters: parseFloat(form.office_radius_meters) || 10.0,
      }
      await api.put('/admin/settings', payload)
      setMsg({ type: 'success', text: 'Office & Attendance settings saved and activated successfully!' })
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
        title="Attendance &amp; Office Settings"
        breadcrumb="Office Settings"
      />

      {msg.text && (
        <div className={`alert alert-${msg.type} alert-dismissible fade show`} role="alert">
          {msg.text}
          <button type="button" className="btn-close" onClick={() => setMsg({ type: '', text: '' })}></button>
        </div>
      )}

      <form onSubmit={handleSave}>
        <div className="row gy-4">
          {/* Card 1: Shift & Attendance Timings */}
          <div className="col-lg-6">
            <div className="card h-100">
              <div className="card-header border-bottom bg-base py-16 px-24 d-flex align-items-center gap-2">
                <iconify-icon icon="solar:clock-circle-bold-duotone" className="text-primary-600 text-xl"></iconify-icon>
                <h6 className="text-lg fw-semibold mb-0">Daily Shift &amp; Working Hours</h6>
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
                    <small className="text-muted">Net worked hours required daily (e.g. 8.0)</small>
                  </div>

                  <div className="col-sm-12">
                    <label className="form-label fw-semibold">Overtime (OT) Buffer (Hours)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="4"
                      className="form-control"
                      name="ot_buffer_hours"
                      value={form.ot_buffer_hours}
                      onChange={handleChange}
                      required
                    />
                    <small className="text-muted">Unpaid buffer after shift before Auto-OT and manual OT unlock</small>
                  </div>
                </div>

                <hr className="my-20" />

                {/* Card 1b: Break Unlock Rule Configuration */}
                <h6 className="text-md fw-semibold mb-12 text-primary-600 d-flex align-items-center gap-2">
                  <iconify-icon icon="solar:cup-hot-bold-duotone"></iconify-icon>
                  Break Timing &amp; Unlock Rules
                </h6>
                <div className="mb-16">
                  <label className="form-label fw-semibold">When Can Employees Take Breaks?</label>
                  <div className="d-flex flex-column gap-2">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="break_unlock_mode"
                        id="mode_after_hours"
                        value="after_hours"
                        checked={form.break_unlock_mode === 'after_hours'}
                        onChange={handleChange}
                      />
                      <label className="form-check-label fw-medium" htmlFor="mode_after_hours">
                        After Working Minimum Shift Hours (e.g. after working 4 hours)
                      </label>
                    </div>
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="break_unlock_mode"
                        id="mode_fixed_time"
                        value="fixed_time"
                        checked={form.break_unlock_mode === 'fixed_time'}
                        onChange={handleChange}
                      />
                      <label className="form-check-label fw-medium" htmlFor="mode_fixed_time">
                        Fixed Clock Time (e.g. after 01:45 PM)
                      </label>
                    </div>
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="break_unlock_mode"
                        id="mode_anytime"
                        value="anytime"
                        checked={form.break_unlock_mode === 'anytime'}
                        onChange={handleChange}
                      />
                      <label className="form-check-label fw-medium" htmlFor="mode_anytime">
                        Flexible / Anytime (Employees can take break anytime after Clocking IN)
                      </label>
                    </div>
                  </div>
                </div>

                {form.break_unlock_mode === 'after_hours' && (
                  <div className="mb-16 bg-light p-12 radius-8 border">
                    <label className="form-label fw-semibold text-xs text-secondary-light">
                      Minimum Hours Worked Before Break Unlocks:
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      max="8"
                      className="form-control"
                      name="break_min_worked_hours"
                      value={form.break_min_worked_hours}
                      onChange={handleChange}
                    />
                    <small className="text-muted">
                      Employees can take Lunch or Power Breaks after working this many hours (e.g. 4.0h)
                    </small>
                  </div>
                )}

                {form.break_unlock_mode === 'fixed_time' && (
                  <div className="mb-16 bg-light p-12 radius-8 border">
                    <label className="form-label fw-semibold text-xs text-secondary-light">
                      Fixed Break Unlock Time (Daily):
                    </label>
                    <input
                      type="time"
                      className="form-control"
                      name="break_unlock_time"
                      value={form.break_unlock_time}
                      onChange={handleChange}
                    />
                  </div>
                )}

                <h6 className="text-sm fw-semibold mb-12 text-secondary-light">Break Durations (Minutes)</h6>
                <div className="row gy-3">
                  <div className="col-4">
                    <label className="form-label text-xs">Lunch Break</label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      className="form-control"
                      name="lunch_minutes"
                      value={form.lunch_minutes}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="col-4">
                    <label className="form-label text-xs">Power Break 1</label>
                    <input
                      type="number"
                      min="1"
                      max="60"
                      className="form-control"
                      name="power1_minutes"
                      value={form.power1_minutes}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="col-4">
                    <label className="form-label text-xs">Power Break 2</label>
                    <input
                      type="number"
                      min="1"
                      max="60"
                      className="form-control"
                      name="power2_minutes"
                      value={form.power2_minutes}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Office Geofencing & Location */}
          <div className="col-lg-6">
            <div className="card h-100">
              <div className="card-header border-bottom bg-base py-16 px-24 d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div className="d-flex align-items-center gap-2">
                  <iconify-icon icon="solar:map-point-wave-bold-duotone" className="text-success-main text-xl"></iconify-icon>
                  <h6 className="text-lg fw-semibold mb-0">Office Location &amp; Geofencing</h6>
                </div>
                <div className="form-check form-switch mb-0">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    role="switch"
                    id="geofence_switch"
                    name="geofence_enabled"
                    checked={form.geofence_enabled}
                    onChange={handleChange}
                  />
                  <label className="form-check-label fw-semibold text-xs" htmlFor="geofence_switch">
                    {form.geofence_enabled ? 'Geofence Active' : 'Geofence Disabled'}
                  </label>
                </div>
              </div>
              <div className="card-body p-24">
                <p className="text-muted text-sm mb-16">
                  {form.geofence_enabled
                    ? 'Employees must be within the specified radius of the office to Mark IN.'
                    : 'Geofence is currently disabled. Employees can Mark IN from anywhere with GPS captured.'}
                </p>

                {/* Address Search via Nominatim */}
                <div className="mb-16">
                  <label className="form-label fw-semibold">Search Office Address</label>
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Nerditia Technologies, Mohali, Punjab"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      onClick={handleSearchLocation}
                      disabled={searching}
                    >
                      {searching ? 'Searching...' : 'Search'}
                    </button>
                  </div>
                  {searchResults.length > 0 && (
                    <ul className="list-group mt-2 border rounded shadow-sm">
                      {searchResults.map((item, idx) => (
                        <li
                          key={idx}
                          className="list-group-item list-group-item-action cursor-pointer text-sm py-8"
                          onClick={() => selectSearchResult(item)}
                        >
                          <i className="ri-map-pin-2-fill text-primary me-2"></i>
                          {item.display_name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="d-flex justify-content-end mb-16">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
                    onClick={handleUseCurrentGPS}
                  >
                    <iconify-icon icon="solar:point-on-map-bold"></iconify-icon>
                    Use Current Browser GPS
                  </button>
                </div>

                <div className="row gy-3">
                  <div className="col-12">
                    <label className="form-label fw-semibold">Office Name / Label</label>
                    <input
                      type="text"
                      className="form-control"
                      name="office_name"
                      placeholder="e.g. Nerditia Technologies Head Office"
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
                      placeholder="e.g. 30.7046"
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
                      placeholder="e.g. 76.7179"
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
                      <option value="15">15 Meters (Office unit &amp; doorstep)</option>
                      <option value="30">30 Meters (Whole building perimeter)</option>
                      <option value="50">50 Meters (Campus / Parking lot)</option>
                      <option value="100">100 Meters (Broad block)</option>
                    </select>
                    <small className="text-muted">
                      Employees outside this radius will be blocked with exact distance warning when geofence is active.
                    </small>
                  </div>
                </div>
              </div>
            </div>
          </div>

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
                <button type="submit" className="btn btn-primary px-32" disabled={saving}>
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
