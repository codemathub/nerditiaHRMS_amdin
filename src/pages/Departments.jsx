import React, { useState, useEffect } from 'react'
import api from '../api/client'
import PageHeader from '../components/common/PageHeader'
import LoadingState from '../components/common/LoadingState'

export default function Departments() {
  const [departments, setDepartments] = useState([])
  const [selectedDept, setSelectedDept] = useState(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState({ type: '', text: '' })

  // New dept form
  const [newDeptName, setNewDeptName] = useState('')
  const [newDeptDesc, setNewDeptDesc] = useState('')
  const [addingDept, setAddingDept] = useState(false)

  // New desig form
  const [newDesigName, setNewDesigName] = useState('')
  const [addingDesig, setAddingDesig] = useState(false)

  useEffect(() => {
    fetchDepartments()
  }, [])

  const fetchDepartments = async () => {
    setLoading(true)
    try {
      const res = await api.get('/departments')
      const data = res.data || []
      setDepartments(data)
      if (data.length > 0) {
        // preserve currently selected if exists, else first
        setSelectedDept((prev) => {
          if (!prev) return data[0]
          const found = data.find((d) => d.id === prev.id)
          return found || data[0]
        })
      } else {
        setSelectedDept(null)
      }
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.detail || 'Failed to load departments' })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateDept = async (e) => {
    e.preventDefault()
    if (!newDeptName.trim()) return
    setAddingDept(true)
    setMsg({ type: '', text: '' })
    try {
      const res = await api.post('/departments', {
        name: newDeptName.trim(),
        description: newDeptDesc.trim() || null,
      })
      setNewDeptName('')
      setNewDeptDesc('')
      setMsg({ type: 'success', text: `Department "${res.data.name}" created successfully!` })
      await fetchDepartments()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.detail || 'Failed to create department' })
    } finally {
      setAddingDept(false)
    }
  }

  const handleDeleteDept = async (dept) => {
    if (!window.confirm(`Are you sure you want to delete department "${dept.name}" and all its designations?`)) {
      return
    }
    try {
      await api.delete(`/departments/${dept.id}`)
      setMsg({ type: 'success', text: `Department "${dept.name}" deleted.` })
      await fetchDepartments()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.detail || 'Failed to delete department' })
    }
  }

  const handleCreateDesig = async (e) => {
    e.preventDefault()
    if (!selectedDept || !newDesigName.trim()) return
    setAddingDesig(true)
    setMsg({ type: '', text: '' })
    try {
      await api.post('/designations', {
        department_id: selectedDept.id,
        name: newDesigName.trim(),
      })
      setNewDesigName('')
      setMsg({ type: 'success', text: `Designation added to ${selectedDept.name}!` })
      await fetchDepartments()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.detail || 'Failed to create designation' })
    } finally {
      setAddingDesig(false)
    }
  }

  const handleDeleteDesig = async (desig) => {
    if (!window.confirm(`Delete designation "${desig.name}"?`)) return
    try {
      await api.delete(`/designations/${desig.id}`)
      setMsg({ type: 'success', text: `Designation "${desig.name}" removed.` })
      await fetchDepartments()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.detail || 'Failed to delete designation' })
    }
  }

  if (loading && departments.length === 0) return <LoadingState />

  return (
    <div className="dashboard-main-body">
      <PageHeader
        title="Departments & Designations"
        breadcrumb={[{ label: 'Administration' }, { label: 'Departments & Designations', active: true }]}
      />

      {msg.text && (
        <div className={`alert alert-${msg.type} alert-dismissible fade show`} role="alert">
          {msg.text}
          <button type="button" className="btn-close" onClick={() => setMsg({ type: '', text: '' })}></button>
        </div>
      )}

      <div className="row gy-4">
        {/* Left Column: Departments */}
        <div className="col-lg-5">
          {/* Add Department Card */}
          <div className="card mb-24">
            <div className="card-header border-bottom bg-base py-16 px-24 d-flex align-items-center gap-2">
              <iconify-icon icon="solar:folder-with-files-bold-duotone" className="text-primary-600 text-xl"></iconify-icon>
              <h6 className="text-lg fw-semibold mb-0">Create Department</h6>
            </div>
            <div className="card-body p-24">
              <form onSubmit={handleCreateDept}>
                <div className="mb-16">
                  <label className="form-label fw-semibold">Department Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Engineering & Development"
                    value={newDeptName}
                    onChange={(e) => setNewDeptName(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-16">
                  <label className="form-label fw-semibold">Description (Optional)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Brief description of department scope"
                    value={newDeptDesc}
                    onChange={(e) => setNewDeptDesc(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary w-100" disabled={addingDept}>
                  {addingDept ? 'Creating...' : '+ Add Department'}
                </button>
              </form>
            </div>
          </div>

          {/* Department List Card */}
          <div className="card">
            <div className="card-header border-bottom bg-base py-16 px-24 d-flex align-items-center justify-content-between">
              <h6 className="text-lg fw-semibold mb-0">All Departments ({departments.length})</h6>
            </div>
            <div className="card-body p-0">
              {departments.length === 0 ? (
                <div className="p-24 text-center text-muted">No departments created yet.</div>
              ) : (
                <div className="list-group list-group-flush">
                  {departments.map((dept) => {
                    const isSelected = selectedDept?.id === dept.id
                    return (
                      <div
                        key={dept.id}
                        className={`list-group-item list-group-item-action d-flex align-items-center justify-content-between p-16 cursor-pointer ${
                          isSelected ? 'bg-primary-50 border-start border-primary border-4' : ''
                        }`}
                        onClick={() => setSelectedDept(dept)}
                      >
                        <div>
                          <div className="fw-semibold text-dark">{dept.name}</div>
                          {dept.description && (
                            <div className="text-xs text-muted mt-1">{dept.description}</div>
                          )}
                          <span className="badge bg-secondary-subtle text-secondary mt-1">
                            {dept.designations?.length || 0} designations
                          </span>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-icon btn-outline-danger"
                            title="Delete Department"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteDept(dept)
                            }}
                          >
                            <iconify-icon icon="solar:trash-bin-minimalistic-outline"></iconify-icon>
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Designations inside Selected Department */}
        <div className="col-lg-7">
          {selectedDept ? (
            <div className="card">
              <div className="card-header border-bottom bg-base py-16 px-24 d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div>
                  <span className="text-xs text-muted text-uppercase fw-bold">Department Designations</span>
                  <h6 className="text-lg fw-semibold mb-0">{selectedDept.name}</h6>
                </div>
                <span className="badge bg-primary text-white">
                  {selectedDept.designations?.length || 0} Active Titles
                </span>
              </div>
              <div className="card-body p-24">
                {/* Add Designation Input */}
                <form onSubmit={handleCreateDesig} className="mb-24">
                  <label className="form-label fw-semibold">Add New Designation / Job Title *</label>
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control"
                      placeholder={`e.g. Senior ${selectedDept.name.split(' ')[0]} Specialist`}
                      value={newDesigName}
                      onChange={(e) => setNewDesigName(e.target.value)}
                      required
                    />
                    <button type="submit" className="btn btn-success px-24" disabled={addingDesig}>
                      {addingDesig ? 'Adding...' : '+ Add'}
                    </button>
                  </div>
                </form>

                <h6 className="text-sm fw-semibold mb-12 text-secondary-light">
                  Designations in {selectedDept.name}
                </h6>

                {(!selectedDept.designations || selectedDept.designations.length === 0) ? (
                  <div className="alert alert-light border text-center py-20 text-muted">
                    No designations added yet for this department. Use the form above to add job titles.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-bordered table-hover align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th style={{ width: 60 }}>#</th>
                          <th>Designation / Role Title</th>
                          <th style={{ width: 100 }} className="text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedDept.designations.map((desig, idx) => (
                          <tr key={desig.id}>
                            <td>{idx + 1}</td>
                            <td className="fw-semibold text-dark">{desig.name}</td>
                            <td className="text-center">
                              <button
                                type="button"
                                className="btn btn-sm btn-icon btn-outline-danger"
                                title="Remove Designation"
                                onClick={() => handleDeleteDesig(desig)}
                              >
                                <iconify-icon icon="solar:trash-bin-minimalistic-outline"></iconify-icon>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="card-body p-32 text-center text-muted">
                <iconify-icon icon="solar:layers-minimalistic-bold-duotone" className="text-6xl text-secondary-light mb-16"></iconify-icon>
                <h5>No Department Selected</h5>
                <p>Select or create a department on the left to manage designations.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
