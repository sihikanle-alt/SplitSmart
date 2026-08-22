import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

export default function ExpenseHistory({ groupId }) {
  const [expenses, setExpenses] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (groupId) {
      fetchHistoryData();
    } else {
      setLoading(false);
    }
  }, [groupId]);

  const fetchHistoryData = async () => {
    setLoading(true);

    const { data: memberData } = await supabase
      .from('group_members')
      .select('*')
      .eq('group_id', groupId);

    const { data: expenseData } = await supabase
      .from('expenses')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false });

    setMembers(memberData || []);
    setExpenses(expenseData || []);
    setLoading(false);
  };

  const getMemberName = (memberId) => {
    const member = members.find((m) => (m.id || m.user_id) === memberId);
    return member?.name || member?.full_name || 'Member';
  };

  if (loading) return <p style={{ textAlign: 'center', color: '#fff' }}>Loading history...</p>;
  if (!groupId) return <p style={{ textAlign: 'center', color: '#94a3b8' }}>Please select a group first.</p>;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '10px' }}>
      <h2 style={{ textAlign: 'center', color: '#fff' }}>📜 Expense History</h2>

      {expenses.length === 0 ? (
        <div style={{ backgroundColor: '#1e293b', color: '#94a3b8', padding: '20px', borderRadius: '8px', textAlign: 'center' }}>
          No expenses recorded yet for this group.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {expenses.map((exp) => (
            <div
              key={exp.id}
              style={{
                backgroundColor: '#1e293b',
                color: '#fff',
                padding: '16px',
                borderRadius: '8px',
                borderLeft: '4px solid #2563eb',
                display: 'flex',
                justify: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '1.1rem' }}>{exp.description}</h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>
                  Paid by <strong style={{ color: '#38bdf8' }}>{getMemberName(exp.paid_by)}</strong>
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#10b981' }}>
                  ₹{exp.amount}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}