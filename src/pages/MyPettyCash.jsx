import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'

export default function MyPettyCash() {
  const [data, setData] = useState({ balance: 0, expenses: [], deposits: [] })
  const [itemName, setItemName] = useState('')
  const [amount, setAmount] = useState('')
  const [bill, setBill] = useState(null)

  const load = async () => {
    const res = await api.get('/petty-cash/my')
    setData(res.data)
  }

  useEffect(() => { load() }, [])

  const submit = async (e) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('item_name', itemName)
    fd.append('amount', amount)
    if (bill) fd.append('bill', bill)
    await api.post('/petty-cash', fd)
    toast.success('Expense submitted')
    setItemName('')
    setAmount('')
    setBill(null)
    load()
  }

  return (
    <div>
      <div className="card p-20 mb-24 bg-primary-50">
        <h6 className="mb-0">Current Petty Cash Balance: <strong className="text-primary-600">₹{data.balance.toFixed(2)}</strong></h6>
      </div>

      <div className="card mb-24">
        <div className="card-header"><h6 className="mb-0">Submit Expense Claim</h6></div>
        <div className="card-body">
          <form onSubmit={submit} className="row g-3">
            <div className="col-md-4"><input className="form-control" placeholder="Item Name" value={itemName} onChange={(e) => setItemName(e.target.value)} required /></div>
            <div className="col-md-3"><input type="number" step="0.01" className="form-control" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} required /></div>
            <div className="col-md-3"><input type="file" className="form-control" onChange={(e) => setBill(e.target.files[0])} /></div>
            <div className="col-md-2"><button type="submit" className="btn btn-primary-600 w-100">Submit</button></div>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h6 className="mb-0">My Expenses</h6></div>
        <div className="card-body table-responsive">
          <table className="table bordered-table mb-0">
            <thead><tr><th>Date</th><th>Item</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              {data.expenses.map((e) => (
                <tr key={e.id}><td>{e.purchase_date}</td><td>{e.item_name}</td><td>₹{Number(e.amount).toFixed(2)}</td><td>{e.status}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
