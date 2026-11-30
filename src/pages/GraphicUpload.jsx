import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'

export default function GraphicUpload() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [remark, setRemark] = useState('')
  const [files, setFiles] = useState([])

  const submit = async (e) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('title', title)
    fd.append('remark', remark)
    for (const f of files) fd.append('files', f)
    await api.post('/graphics/upload', fd)
    toast.success('Creative uploaded!')
    navigate('/graphics')
  }

  return (
    <div className="card">
      <div className="card-header"><h6 className="mb-0">Upload Graphic Creatives</h6></div>
      <div className="card-body">
        <form onSubmit={submit} className="row g-3">
          <div className="col-md-6"><label className="form-label">Title</label><input className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
          <div className="col-md-6"><label className="form-label">Files</label><input type="file" multiple className="form-control" onChange={(e) => setFiles(Array.from(e.target.files))} required /></div>
          <div className="col-12"><label className="form-label">Remark</label><textarea className="form-control" rows="2" value={remark} onChange={(e) => setRemark(e.target.value)} /></div>
          <div className="col-12"><button type="submit" className="btn btn-primary-600">Upload</button></div>
        </form>
      </div>
    </div>
  )
}
