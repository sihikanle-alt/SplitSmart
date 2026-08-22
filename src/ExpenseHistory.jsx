import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

export default function ExpenseHistory({ groupId: initialGroupId }) {
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(initialGroupId || '');
  const [expenses, setExpenses] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGroups();
  }, []);

  useEffect(() => {
    if (selectedGroupId) {
      fetchHistoryData(selectedGroupId);
    }
  }, [selectedGroupId]);

  const fetchGroups = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase.from('groups').select('*').eq('created_by', user.id);
    if (data && data.length > 0) {
      setGroups(data);
      if (!selectedGroupId) {
        setSelectedGroupId(data[0].id);
      }
    }
  };

  const fetchHistoryData = async (gId) => {
    setLoading(true);

    const { data: memberData } = await supabase
      .from('group_members')
      .select('*')
      .eq('group_id', gId);

    const { data: expenseData } = await supabase
      .from('expenses')
      .select('*')
      .eq('group_id', gId)
      .order('created_at', { ascending: false });

    setMembers(memberData || []);
    setExpenses(expenseData || []);
    setLoading(false);
  };

  const getMemberName = (memberId) => {
    const member = members.find((m) => String(m.id || m.user_id) === String(memberId));
    return member?.name || member?.full_name || 'Gemini';
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '10px' }}>
      <h2 style={{ textAlign: 'center', color: '#fff' }}>📜 Expense History</h2>

      {/* Group Selector Dropdown */}
      {groups.length > 0 && (
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <label style={{ fontWeight: 'bold', marginRight: '10px', color: '#cbd5e1' }}>Select Group:</label>
          <select 
            value={selectedGroupId} 
            onChange={(e) => setSelectedGroupId(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '6px', backgroundColor: '#1e293b', color: '#fff', border: '1px solid #475569' }}
          >
            {groups.map(g => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <p style={{ textAlign: 'center', color: '#fff' }}>Loading history...</p>
      ) : expenses.length === 0 ? (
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
                borderLeft: exp.is_settlement ? '4px solid #10b981' : '4px solid #2563eb',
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
                <span style={{ fontSize: '1.2rem', fontWeight: 'bold', color: exp.is_settlement ? '#10b981' : '#f59e0b' }}>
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