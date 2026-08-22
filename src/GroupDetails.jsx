import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { calculateDebtSimplification } from './utils/debtSimplifier';
import ManualExpenseForm from './ManualExpenseForm';
import ReceiptScanner from './ReceiptScanner';

export default function GroupDetails({ groupId }) {
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [activeTab, setActiveTab] = useState('manual');
  const [newMemberName, setNewMemberName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (groupId) {
      fetchGroupData();
    } else {
      setLoading(false);
    }
  }, [groupId]);

  const fetchGroupData = async () => {
    setLoading(true);

    const { data: groupData } = await supabase
      .from('groups')
      .select('*')
      .eq('id', groupId)
      .maybeSingle();

    if (!groupData) {
      setGroup(null);
      setLoading(false);
      return;
    }

    const { data: memberData } = await supabase
      .from('group_members')
      .select('*')
      .eq('group_id', groupId);

    const { data: expenseData } = await supabase
      .from('expenses')
      .select('*')
      .eq('group_id', groupId);

    setGroup(groupData);
    setMembers(memberData || []);
    setExpenses(expenseData || []);
    setLoading(false);
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;

    const { error } = await supabase.from('group_members').insert([
      { group_id: groupId, name: newMemberName.trim() }
    ]);

    if (error) {
      alert('Error adding member: ' + error.message);
    } else {
      setNewMemberName('');
      fetchGroupData();
    }
  };

  const handleRemoveMember = async (memberId, memberName) => {
    if (!window.confirm(`Are you sure you want to remove ${memberName} from this group?`)) {
      return;
    }

    const { error } = await supabase
      .from('group_members')
      .delete()
      .eq('id', memberId);

    if (error) {
      alert('Error removing member: ' + error.message);
    } else {
      fetchGroupData();
    }
  };

  const getMemberName = (memberId) => {
    const member = members.find(m => String(m.id || m.user_id) === String(memberId));
    return member?.name || member?.full_name || 'You';
  };

  const simplifiedDebts = calculateDebtSimplification(members, expenses);

  const handleSettleUp = async (fromUser, toUser, amount) => {
    const fromName = getMemberName(fromUser);
    const toName = getMemberName(toUser);

    const { error } = await supabase.from('expenses').insert([
      {
        group_id: groupId,
        description: `🤝 Settlement: ${fromName} paid ${toName}`,
        amount: parseFloat(amount),
        paid_by: fromUser,
        received_by: toUser,
        is_settlement: true
      }
    ]);

    if (error) {
      alert('Error recording settlement: ' + error.message);
    } else {
      fetchGroupData();
    }
  };

  if (loading) return <p style={{ textAlign: 'center', color: '#fff' }}>Loading details...</p>;
  if (!group) return null;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '10px' }}>
      <h2 style={{ textAlign: 'center', color: '#fff' }}>{group.name}</h2>

      {/* Saved Members */}
      <div style={{ backgroundColor: '#1e293b', padding: '16px', borderRadius: '8px', marginBottom: '20px' }}>
        <h4 style={{ margin: '0 0 10px 0', color: '#94a3b8' }}>Saved Members ({members.length})</h4>
        
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          {members.length === 0 ? (
            <span style={{ fontSize: '0.85rem', color: '#64748b' }}>No members saved yet. Add below!</span>
          ) : (
            members.map((m) => {
              const displayName = m.name || m.full_name || 'You';
              return (
                <span 
                  key={m.id || m.user_id} 
                  style={{ 
                    backgroundColor: '#0f172a', 
                    color: '#38bdf8', 
                    border: '1px solid #0284c7', 
                    padding: '4px 10px', 
                    borderRadius: '16px', 
                    fontSize: '0.85rem', 
                    fontWeight: 'bold',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  👤 {displayName}
                  <button
                    onClick={() => handleRemoveMember(m.id, displayName)}
                    title={`Remove ${displayName}`}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#ef4444',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      lineHeight: '1',
                      padding: '0 2px',
                      fontWeight: 'bold'
                    }}
                  >
                    ×
                  </button>
                </span>
              );
            })
          )}
        </div>

        <form onSubmit={handleAddMember} style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            placeholder="Add member name (e.g. Rahul)"
            value={newMemberName}
            onChange={(e) => setNewMemberName(e.target.value)}
            style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #475569', backgroundColor: '#0f172a', color: '#fff' }}
          />
          <button type="submit" style={{ padding: '10px 16px', backgroundColor: '#059669', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
            + Add Member
          </button>
        </form>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button
          onClick={() => setActiveTab('manual')}
          style={{
            flex: 1,
            padding: '12px',
            backgroundColor: activeTab === 'manual' ? '#2563eb' : '#334155',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 'bold',
            cursor: 'pointer'
          }}
        >
          ✍️ Manual Entry (Path A)
        </button>

        <button
          onClick={() => setActiveTab('scanner')}
          style={{
            flex: 1,
            padding: '12px',
            backgroundColor: activeTab === 'scanner' ? '#2563eb' : '#334155',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 'bold',
            cursor: 'pointer'
          }}
        >
          📷 AI Scanner (Path B)
        </button>
      </div>

      {activeTab === 'manual' ? (
        <ManualExpenseForm groupId={groupId} members={members} onExpenseAdded={fetchGroupData} />
      ) : (
        <ReceiptScanner groupId={groupId} members={members} onExpenseAdded={fetchGroupData} />
      )}

      {/* Debt Output */}
      <div style={{ backgroundColor: '#ffffff', color: '#0f172a', padding: '20px', borderRadius: '8px', marginTop: '20px' }}>
        <h3 style={{ marginTop: 0 }}>⚖️ Debt Simplification & Output</h3>

        {members.length === 0 ? (
          <p style={{ color: '#64748b' }}>Add members above to calculate debts.</p>
        ) : simplifiedDebts.length === 0 ? (
          <p style={{ color: '#059669', fontWeight: 'bold' }}>All debts are settled up!</p>
        ) : (
          simplifiedDebts.map((debt, index) => (
            <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', backgroundColor: '#f8fafc', borderRadius: '6px', marginBottom: '8px', border: '1px solid #e2e8f0' }}>
              <span>
                <strong>{getMemberName(debt.from)}</strong> owes <strong>{getMemberName(debt.to)}</strong>: <span style={{ color: '#059669', fontWeight: 'bold' }}>₹{debt.amount}</span>
              </span>
              <button
                onClick={() => handleSettleUp(debt.from, debt.to, debt.amount)}
                style={{ backgroundColor: '#10b981', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                Settle Up
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}