import React from 'react'

export function isImageFile(url = '') {
  if (!url || typeof url !== 'string') return false
  return /\.(jpg|jpeg|png|webp|gif|bmp)(\?.*)?$/i.test(url.trim())
}

export default function ImagePreviewModal({ imageUrl, title = 'Attachment Preview', onClose }) {
  if (!imageUrl) return null

  return (
    <div
      className="modal fade show d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.72)', zIndex: 1060 }}
      onClick={onClose}
    >
      <div
        className="modal-dialog modal-dialog-centered modal-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-content radius-16 overflow-hidden">
          <div className="modal-header py-12 px-20 border-bottom">
            <h6 className="modal-title fw-semibold mb-0">{title}</h6>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          <div className="modal-body p-16 text-center bg-neutral-100">
            <img
              src={imageUrl}
              alt={title}
              className="img-fluid radius-12 shadow"
              style={{ maxHeight: '78vh', objectFit: 'contain' }}
            />
          </div>
          <div className="modal-footer py-10 px-20 border-top justify-content-end">
            <button type="button" className="btn btn-sm btn-secondary radius-8" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
