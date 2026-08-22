import React, { useState } from 'react';
import { supabase } from './supabaseClient';

export default function ManualExpenseForm({ groupId, members, onExpenseAdded }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [splitType, setSplitType] = useState('equal'); // 'equal' | 'exact' | 'percentage'
  const [customSplits, setCustomSplits] = useState({});

  const handleCustomSplitChange = (memberId, value) => {
    setCustomSplits(prev => ({ ...prev, [memberId]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!description || !amount || !paidBy) {
      alert('Please fill description, amount, and paid by fields!');
      return;
    }

    const numericAmount = parseFloat(amount);

    // Save expense to Supabase
    const { data: expense, error } = await supabase
      .from('expenses')
      .insert([
        {
          group_id: groupId,
          description,
          amount: numericAmount,
          paid_by: paidBy,
          split_type: splitType
        }
      ])
      .select()
      .single();

    if (error) {
      alert('Error adding expense: ' + error.message);
      return;
    }

    // Save individual splits if splitType is exact or percentage
    if (splitType !== 'equal' && expense) {
      const splitsToInsert = members.map(m => ({
        expense_id: expense.id,
        user_id: m.id || m.user_id,
        amount: splitType === 'exact' 
          ? parseFloat(customSplits[m.id || m.user_id] || 0)
          : (numericAmount * parseFloat(customSplits[m.id || m.user_id] || 0)) / 100
      }));

      await supabase.from('expense_splits').insert(splitsToInsert);
    }

    // Reset Form
    setDescription('');
    setAmount('');
    setPaidBy('');
    setCustomSplits({});
    onExpenseAdded();
  };

  return (
    <div style={{ backgroundColor: '#1e293b', color: '#fff', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
      <h3 style={{ marginTop: 0 }}>✍️ Path A: Manual Expense Entry</h3>
      
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <input
          type="text"
          placeholder="Description (e.g. Dinner, Taxi)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={{ padding: '10px', borderRadius: '6px', border: '1px solid #475569', backgroundColor: '#334155', color: '#fff' }}
        />

        <input
          type="number"
          placeholder="Amount (₹)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={{ padding: '10px', borderRadius: '6px', border: '1px solid #475569', backgroundColor: '#334155', color: '#fff' }}
        />

        {/* Who Paid Dropdown */}
        <div>
          <label style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>Who Paid?</label>
          <select
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #475569', backgroundColor: '#334155', color: '#fff', marginTop: '4px' }}
          >
            <option value="">Select Member</option>
            {members.map((m) => (
              <option key={m.id || m.user_id} value={m.id || m.user_id}>
                {m.name || m.full_name || m.email || `Member ${m.id?.slice(0, 4)}`}
              </option>
            ))}
          </select>
        </div>

        {/* How to Split Dropdown */}
        <div>
          <label style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>Split Method</label>
          <select
            value={splitType}
            onChange={(e) => setSplitType(e.target.value)}
            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #475569', backgroundColor: '#334155', color: '#fff', marginTop: '4px' }}
          >
            <option value="equal">Split Equally</option>
            <option value="exact">By Exact Amount (₹)</option>
            <option value="percentage">By Percentage (%)</option>
          </select>
        </div>

        {/* Custom Split Inputs (If Exact or Percentage) */}
        {splitType !== 'equal' && (
          <div style={{ backgroundColor: '#0f172a', padding: '12px', borderRadius: '6px', marginTop: '8px' }}>
            <p style={{ margin: '0 0 8px 0', fontSize: '0.85rem', color: '#94a3b8' }}>
              Enter {splitType === 'exact' ? 'Amount (₹)' : 'Percentage (%)'} for each member:
            </p>
            {members.map((m) => {
              const mId = m.id || m.user_id;
              return (
                <div key={mId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.9rem' }}>{m.name || m.full_name || 'Member'}</span>
                  <input
                    type="number"
                    placeholder={splitType === 'exact' ? '₹' : '%'}
                    value={customSplits[mId] || ''}
                    onChange={(e) => handleCustomSplitChange(mId, e.target.value)}
                    style={{ width: '100px', padding: '6px', borderRadius: '4px', border: '1px solid #475569', backgroundColor: '#334155', color: '#fff' }}
                  />
                </div>
              );
            })}
          </div>
        )}

        <button
          type="submit"
          style={{ padding: '12px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', marginTop: '8px' }}
        >
          Add Expense
        </button>
      </form>
    </div>
  );
}