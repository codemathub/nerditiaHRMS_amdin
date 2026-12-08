import React, { useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLE_LABELS, useAuth } from '../context/AuthContext'
import PageHeader from '../components/common/PageHeader'

export default function ViewProfile() {
  const { user, refreshUser } = useAuth()
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingImg, setUploadingImg] = useState(false)
  const fileInputRef = React.useRef(null)
  const [formData, setFormData] = useState({
    user_name: user?.user_name || '',
    user_email: user?.user_email || '',
    phone_no: user?.phone_no || '',
  })

  if (!user) return null

  const resolveAvatarUrl = (p) => {
    if (!p) return ''
    if (p.startsWith('http://') || p.startsWith('https://')) return p
    return `/uploads/${p.replace(/^\/?uploads\//, '')}`
  }

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingImg(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      await api.post('/auth/profile/upload-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      await refreshUser()
      toast.success('Profile photo updated!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to upload profile photo')
    } finally {
      setUploadingImg(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleStartEdit = () => {
    setFormData({
      user_name: user.user_name || '',
      user_email: user.user_email || '',
      phone_no: user.phone_no || '',
    })
    setEditing(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!formData.user_name.trim() || !formData.user_email.trim()) {
      toast.error('Name and Email are required.')
      return
    }
    setSaving(true)
    try {
      await api.put('/auth/profile', {
        user_name: formData.user_name.trim(),
        user_email: formData.user_email.trim(),
        phone_no: formData.phone_no.trim() || null,
      })
      await refreshUser()
      toast.success('Profile updated successfully!')
      setEditing(false)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="dashboard-main-body">
      <PageHeader
        title="My Profile"
        breadcrumb="My Profile"
        actions={
          <div>
            {!editing ? (
              <button
                type="button"
                className="btn btn-primary d-inline-flex align-items-center gap-1 radius-8 px-16 py-8"
                onClick={handleStartEdit}
              >
                <iconify-icon icon="solar:pen-new-square-linear" className="text-base"></iconify-icon>
                <span>Edit Profile</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-outline-secondary radius-8 px-16 py-8"
                onClick={() => setEditing(false)}
                disabled={saving}
              >
                Cancel
              </button>
            )}
          </div>
        }
      />

      <div className="row gy-4">
        {/* Left Profile Summary Card */}
        <div className="col-lg-4">
          <div className="card h-100 text-center p-24">
            <div className="position-relative d-inline-block mx-auto mb-16">
              {user.profile_image ? (
                <img
                  src={resolveAvatarUrl(user.profile_image)}
                  alt={user.user_name}
                  className="w-80-px h-80-px rounded-circle object-fit-cover mx-auto"
                  style={{ border: '2px solid #C7D2FE' }}
                />
              ) : (
                <div
                  className="w-80-px h-80-px rounded-circle bg-primary-50 text-primary-600 d-flex align-items-center justify-content-center fw-bold fs-3 mx-auto"
                  style={{ border: '2px solid #C7D2FE' }}
                >
                  {(user.user_name || 'U').substring(0, 2).toUpperCase()}
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="d-none"
                onChange={handlePhotoUpload}
              />
              <button
                type="button"
                className="btn btn-sm btn-primary rounded-circle position-absolute bottom-0 end-0 d-flex align-items-center justify-content-center"
                style={{ width: 28, height: 28, padding: 0 }}
                title="Upload / Change Profile Photo"
                disabled={uploadingImg}
                onClick={() => fileInputRef.current?.click()}
              >
                <iconify-icon icon="solar:camera-bold" className="text-sm"></iconify-icon>
              </button>
            </div>
            <h5 className="fw-bold mb-4" style={{ color: '#0F172A' }}>{user.user_name}</h5>
            <p className="text-secondary-light text-sm mb-12">{user.designation || 'Staff Member'}</p>
            <div className="d-flex justify-content-center mb-24">
              <span className="badge bg-primary-50 text-primary-600 border border-primary-200 px-12 py-6 radius-8 fw-semibold">
                {ROLE_LABELS[user.user_type] || 'Employee'}
              </span>
            </div>

            <div className="border-top pt-16 text-start">
              <div className="d-flex justify-content-between mb-10 text-sm">
                <span className="text-secondary-light">Employee ID:</span>
                <span className="fw-semibold" style={{ color: '#0F172A' }}>{user.employee_id}</span>
              </div>
              <div className="d-flex justify-content-between mb-10 text-sm">
                <span className="text-secondary-light">Target Hours:</span>
                <span className="fw-semibold" style={{ color: '#0F172A' }}>{user.productive_time}h / day</span>
              </div>
              <div className="d-flex justify-content-between mb-10 text-sm">
                <span className="text-secondary-light">Paid Leave:</span>
                <span className="fw-semibold" style={{ color: '#0F172A' }}>{user.paid_leave_balance} days</span>
              </div>
              <div className="d-flex justify-content-between text-sm">
                <span className="text-secondary-light">Petty Cash:</span>
                <span className="fw-semibold" style={{ color: '#0F172A' }}>₹{user.petty_cash_balance}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Details & Edit Form */}
        <div className="col-lg-8">
          <div className="card h-100">
            <div className="card-header border-bottom">
              <h6 className="card-title mb-0 d-flex align-items-center gap-2">
                <iconify-icon icon="solar:user-bold" className="text-primary-600 text-xl"></iconify-icon>
                {editing ? 'Edit Personal Information' : 'Personal Details & Contact'}
              </h6>
            </div>
            <div className="card-body p-24">
              {editing ? (
                <form onSubmit={handleSave}>
                  <div className="row gy-3">
                    <div className="col-sm-6">
                      <label className="form-label fw-semibold">Full Name *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.user_name}
                        onChange={(e) => setFormData({ ...formData, user_name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="col-sm-6">
                      <label className="form-label fw-semibold">Email Address *</label>
                      <input
                        type="email"
                        className="form-control"
                        value={formData.user_email}
                        onChange={(e) => setFormData({ ...formData, user_email: e.target.value })}
                        required
                      />
                    </div>

                    <div className="col-sm-6">
                      <label className="form-label fw-semibold">Phone Number</label>
                      <input
                        type="tel"
                        className="form-control"
                        placeholder="e.g. 9876543210"
                        value={formData.phone_no}
                        onChange={(e) => setFormData({ ...formData, phone_no: e.target.value })}
                      />
                    </div>

                    <div className="col-sm-6">
                      <label className="form-label fw-semibold">Username / Login ID</label>
                      <input
                        type="text"
                        className="form-control bg-neutral-100 text-muted"
                        value={user.login_user_name}
                        disabled
                        readOnly
                      />
                    </div>

                    <div className="col-12 mt-20 d-flex justify-content-end gap-2">
                      <button
                        type="button"
                        className="btn btn-outline-secondary px-20 radius-8"
                        onClick={() => setEditing(false)}
                        disabled={saving}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn btn-primary px-24 radius-8"
                        disabled={saving}
                      >
                        {saving ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                            Saving...
                          </>
                        ) : (
                          'Save Changes'
                        )}
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="row gy-4">
                  <div className="col-sm-6">
                    <label className="text-xs text-secondary-light d-block text-uppercase fw-semibold mb-1">
                      Full Name
                    </label>
                    <span className="fw-semibold fs-6" style={{ color: '#0F172A' }}>
                      {user.user_name || '—'}
                    </span>
                  </div>

                  <div className="col-sm-6">
                    <label className="text-xs text-secondary-light d-block text-uppercase fw-semibold mb-1">
                      Email Address
                    </label>
                    <span className="fw-semibold fs-6" style={{ color: '#0F172A' }}>
                      {user.user_email || '—'}
                    </span>
                  </div>

                  <div className="col-sm-6">
                    <label className="text-xs text-secondary-light d-block text-uppercase fw-semibold mb-1">
                      Phone Number
                    </label>
                    <span className="fw-semibold fs-6" style={{ color: '#0F172A' }}>
                      {user.phone_no || 'Not provided'}
                    </span>
                  </div>

                  <div className="col-sm-6">
                    <label className="text-xs text-secondary-light d-block text-uppercase fw-semibold mb-1">
                      Username / Login ID
                    </label>
                    <span className="fw-semibold fs-6" style={{ color: '#0F172A' }}>
                      {user.login_user_name}
                    </span>
                  </div>

                  <div className="col-sm-6">
                    <label className="text-xs text-secondary-light d-block text-uppercase fw-semibold mb-1">
                      Designation
                    </label>
                    <span className="fw-semibold fs-6" style={{ color: '#0F172A' }}>
                      {user.designation || 'Not assigned'}
                    </span>
                  </div>

                  <div className="col-sm-6">
                    <label className="text-xs text-secondary-light d-block text-uppercase fw-semibold mb-1">
                      System Role
                    </label>
                    <span className="fw-semibold fs-6" style={{ color: '#0F172A' }}>
                      {ROLE_LABELS[user.user_type] || 'Employee'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
