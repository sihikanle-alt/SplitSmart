import React, { useState } from 'react';
import { supabase } from './supabaseClient';

export default function ManualExpenseForm({ groupId, members, onExpenseAdded }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [splitType, setSplitType] = useState('equal');
  const [customSplits, setCustomSplits] = useState({});

  const handleCustomSplitChange = (memberId, val) => {
    setCustomSplits(prev => ({ ...prev, [memberId]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!description || !amount || !paidBy) {
      alert('Please fill out Description, Amount, and Who Paid!');
      return;
    }

    const numAmount = parseFloat(amount);

    // Save expense
    const { data: expense, error } = await supabase
      .from('expenses')
      .insert([
        {
          group_id: groupId,
          description,
          amount: numAmount,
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

    // Save split calculations across saved members
    if (expense && members.length > 0) {
      const splitsToInsert = members.map(m => {
        const mId = m.id || m.user_id;
        let splitVal = 0;

        if (splitType === 'equal') {
          // Requirement 3: Split amount equally among total saved members
          splitVal = numAmount / members.length;
        } else if (splitType === 'exact') {
          splitVal = parseFloat(customSplits[mId] || 0);
        } else if (splitType === 'percentage') {
          splitVal = (numAmount * parseFloat(customSplits[mId] || 0)) / 100;
        }

        return {
          expense_id: expense.id,
          user_id: mId,
          amount: splitVal
        };
      });

      await supabase.from('expense_splits').insert(splitsToInsert);
    }

    // Reset Form
    setDescription('');
    setAmount('');
    setPaidBy('');
    setCustomSplits({});
    onExpenseAdded();
  };

  // Requirement 3: Calculate equal share display preview
  const equalShare = amount && members.length > 0 ? (parseFloat(amount) / members.length).toFixed(2) : 0;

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

        {/* Requirement 2: Shows saved member names inside 'Who Paid?' dropdown */}
        <div>
          <label style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>Who Paid?</label>
          <select
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #475569', backgroundColor: '#334155', color: '#fff', marginTop: '4px' }}
          >
            <option value="">Select Member</option>
            {members.map((m) => {
              const mId = m.id || m.user_id;
              return (
                <option key={mId} value={mId}>
                  {m.name || m.full_name || 'Member'}
                </option>
              );
            })}
          </select>
        </div>

        {/* Split Method */}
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

        {/* Requirement 3: Equal split display indicator */}
        {splitType === 'equal' && amount > 0 && members.length > 0 && (
          <p style={{ margin: '0', fontSize: '0.85rem', color: '#38bdf8' }}>
            💡 ₹{amount} divided equally across {members.length} members = <strong>₹{equalShare} per person</strong>
          </p>
        )}

        {/* Exact or Percentage custom fields */}
        {splitType !== 'equal' && (
          <div style={{ backgroundColor: '#0f172a', padding: '12px', borderRadius: '6px' }}>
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