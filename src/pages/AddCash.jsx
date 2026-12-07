import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLES, useAuth } from '../context/AuthContext'
import { getLocalDateString } from '../utils/date'

export default function AddCash() {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [tab, setTab] = useState('expense')
  const [exp, setExp] = useState({ user_id: '', item_name: '', amount: '', purchase_date: getLocalDateString() })
  const [bill, setBill] = useState(null)
  const [dep, setDep] = useState({ user_id: '', amount: '', notes: '' })
  const [ownerExp, setOwnerExp] = useState({ item_name: '', amount: '', expense_date: getLocalDateString(), payment_mode: 'petty_cash', status: 'paid' })
  const [ownerBill, setOwnerBill] = useState(null)

  useEffect(() => {
    api.get('/users?status=1').then((res) => {
      setUsers(res.data)
      if (res.data.length) {
        setExp((p) => ({ ...p, user_id: res.data[0].user_id }))
        setDep((p) => ({ ...p, user_id: res.data[0].user_id }))
      }
    })
  }, [])

  const submitExpense = async (e) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('user_id', exp.user_id)
    fd.append('item_name', exp.item_name)
    fd.append('amount', exp.amount)
    fd.append('purchase_date', exp.purchase_date)
    if (bill) fd.append('bill', bill)
    await api.post('/petty-cash', fd)
    toast.success('Expense recorded')
    setExp({ ...exp, item_name: '', amount: '' })
    setBill(null)
  }

  const submitDeposit = async (e) => {
    e.preventDefault()
    await api.post('/petty-cash/deposit', { user_id: Number(dep.user_id), amount: Number(dep.amount), notes: dep.notes })
    toast.success('Cash deposit recorded')
    setDep({ ...dep, amount: '', notes: '' })
  }

  const submitOwner = async (e) => {
    e.preventDefault()
    const fd = new FormData()
    Object.entries(ownerExp).forEach(([k, v]) => fd.append(k, v))
    if (ownerBill) fd.append('bill', ownerBill)
    await api.post('/owner-expenses', fd)
    toast.success('Owner expense saved')
    setOwnerExp({ ...ownerExp, item_name: '', amount: '' })
    setOwnerBill(null)
  }

  return (
    <div className="card">
      <div className="card-header d-flex gap-2">
        <button className={`btn btn-sm ${tab === 'expense' ? 'btn-primary-600' : 'btn-outline-secondary'}`} onClick={() => setTab('expense')}>Add Expense</button>
        <button className={`btn btn-sm ${tab === 'deposit' ? 'btn-primary-600' : 'btn-outline-secondary'}`} onClick={() => setTab('deposit')}>Cash Deposit</button>
        {user?.user_type === ROLES.MASTER_ADMIN && (
          <button className={`btn btn-sm ${tab === 'owner' ? 'btn-primary-600' : 'btn-outline-secondary'}`} onClick={() => setTab('owner')}>Owner Expense</button>
        )}
      </div>
      <div className="card-body">
        {tab === 'expense' && (
          <form onSubmit={submitExpense} className="row g-3">
            <div className="col-md-3">
              <label className="form-label">Employee</label>
              <select className="form-select" value={exp.user_id} onChange={(e) => setExp({ ...exp, user_id: e.target.value })}>
                {users.map((u) => <option key={u.user_id} value={u.user_id}>{u.user_name}</option>)}
              </select>
            </div>
            <div className="col-md-3"><label className="form-label">Item</label><input className="form-control" value={exp.item_name} onChange={(e) => setExp({ ...exp, item_name: e.target.value })} required /></div>
            <div className="col-md-2"><label className="form-label">Amount (₹)</label><input type="number" step="0.01" className="form-control" value={exp.amount} onChange={(e) => setExp({ ...exp, amount: e.target.value })} required /></div>
            <div className="col-md-2"><label className="form-label">Date</label><input type="date" className="form-control" value={exp.purchase_date} onChange={(e) => setExp({ ...exp, purchase_date: e.target.value })} /></div>
            <div className="col-md-2"><label className="form-label">Bill</label><input type="file" className="form-control" onChange={(e) => setBill(e.target.files[0])} /></div>
            <div className="col-12"><button type="submit" className="btn btn-primary-600">Save Expense</button></div>
          </form>
        )}

        {tab === 'deposit' && (
          <form onSubmit={submitDeposit} className="row g-3">
            <div className="col-md-4">
              <label className="form-label">Employee</label>
              <select className="form-select" value={dep.user_id} onChange={(e) => setDep({ ...dep, user_id: e.target.value })}>
                {users.map((u) => <option key={u.user_id} value={u.user_id}>{u.user_name}</option>)}
              </select>
            </div>
            <div className="col-md-3"><label className="form-label">Amount (₹)</label><input type="number" step="0.01" className="form-control" value={dep.amount} onChange={(e) => setDep({ ...dep, amount: e.target.value })} required /></div>
            <div className="col-md-5"><label className="form-label">Notes</label><input className="form-control" value={dep.notes} onChange={(e) => setDep({ ...dep, notes: e.target.value })} /></div>
            <div className="col-12"><button type="submit" className="btn btn-success-600">Add Deposit</button></div>
          </form>
        )}

        {tab === 'owner' && (
          <form onSubmit={submitOwner} className="row g-3">
            <div className="col-md-4"><label className="form-label">Item</label><input className="form-control" value={ownerExp.item_name} onChange={(e) => setOwnerExp({ ...ownerExp, item_name: e.target.value })} required /></div>
            <div className="col-md-2"><label className="form-label">Amount</label><input type="number" step="0.01" className="form-control" value={ownerExp.amount} onChange={(e) => setOwnerExp({ ...ownerExp, amount: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label">Date</label><input type="date" className="form-control" value={ownerExp.expense_date} onChange={(e) => setOwnerExp({ ...ownerExp, expense_date: e.target.value })} required /></div>
            <div className="col-md-3">
              <label className="form-label">Mode</label>
              <select className="form-select" value={ownerExp.payment_mode} onChange={(e) => setOwnerExp({ ...ownerExp, payment_mode: e.target.value })}>
                <option value="petty_cash">Petty Cash</option>
                <option value="direct_paid_by_sir">Direct Paid</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Bill Proof (Optional)</label>
              <input type="file" accept="image/*,.pdf,.doc,.docx" className="form-control" onChange={(e) => setOwnerBill(e.target.files?.[0] || null)} />
            </div>
            <div className="col-12"><button type="submit" className="btn btn-primary-600">Save Owner Expense</button></div>
          </form>
        )}
      </div>
    </div>
  )
}
