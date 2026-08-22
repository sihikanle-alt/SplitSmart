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

    const { data: { user } } = await supabase.auth.getUser();

    // 1. Fetch group
    const { data: groupData } = await supabase
      .from('groups')
      .select('*')
      .eq('id', groupId)
      .eq('created_by', user.id)
      .maybeSingle();

    if (!groupData) {
      setGroup(null);
      setLoading(false);
      return;
    }

    // 2. Fetch members & expenses
    const { data: memberData } = await supabase.from('group_members').select('*').eq('group_id', groupId);
    const { data: expenseData } = await supabase.from('expenses').select('*').eq('group_id', groupId);

    setGroup(groupData);
    setMembers(memberData || []);
    setExpenses(expenseData || []);
    setLoading(false);
  };

  // Add custom local member to group (Without link sign-ups!)
  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;

    await supabase.from('group_members').insert([
      { group_id: groupId, name: newMemberName.trim() }
    ]);

    setNewMemberName('');
    fetchGroupData();
  };

  const getMemberName = (memberId) => {
    const member = members.find(m => (m.id || m.user_id) === memberId);
    return member?.name || member?.full_name || `Member (${String(memberId).slice(0, 4)})`;
  };

  const simplifiedDebts = calculateDebtSimplification(members, expenses);

  const handleSettleUp = async (fromUser, toUser, amount) => {
    await supabase.from('expenses').insert([
      {
        group_id: groupId,
        description: `Settlement: ${getMemberName(fromUser)} paid ${getMemberName(toUser)}`,
        amount: parseFloat(amount),
        paid_by: fromUser
      }
    ]);
    fetchGroupData();
  };

  if (loading) return <p style={{ textAlign: 'center' }}>Loading group details...</p>;
  if (!group) return <p style={{ textAlign: 'center', color: '#6b7280' }}>Please select a group from the dashboard.</p>;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <h2 style={{ textAlign: 'center' }}>{group.name}</h2>

      {/* 1. Add Group Members Form */}
      <form onSubmit={handleAddMember} style={{ display: 'flex', gap: '8px', marginBottom: '20px', justifyContent: 'center' }}>
        <input
          type="text"
          placeholder="Add member name (e.g. Rahul)"
          value={newMemberName}
          onChange={(e) => setNewMemberName(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '4px', border: '1px solid #ccc', width: '220px' }}
        />
        <button type="submit" style={{ padding: '8px 12px', backgroundColor: '#059669', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold' }}>
          + Add Member
        </button>
      </form>

      {/* 2. Path Selection Tabs (Path A / Path B) */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button
          onClick={() => setActiveTab('manual')}
          style={{
            flex: 1,
            padding: '12px',
            backgroundColor: activeTab === 'manual' ? '#2563eb' : '#e5e7eb',
            color: activeTab === 'manual' ? '#fff' : '#374151',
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
            backgroundColor: activeTab === 'scanner' ? '#2563eb' : '#e5e7eb',
            color: activeTab === 'scanner' ? '#fff' : '#374151',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 'bold',
            cursor: 'pointer'
          }}
        >
          📷 AI Receipt Scanner (Path B)
        </button>
      </div>

      {/* 3. Expense Input Component */}
      {activeTab === 'manual' ? (
        <ManualExpenseForm groupId={groupId} members={members} onExpenseAdded={fetchGroupData} />
      ) : (
        <ReceiptScanner groupId={groupId} members={members} onExpenseAdded={fetchGroupData} />
      )}

      {/* 4. Output: Debt Simplification & Balances at the Bottom */}
      <div style={{ 
        backgroundColor: '#ffffff', 
        padding: '20px', 
        borderRadius: '8px', 
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        marginTop: '30px' 
      }}>
        <h3 style={{ marginTop: 0, color: '#1e293b' }}>⚖️ Debt Simplification & Output ({members.length} Members)</h3>

        {members.length === 0 ? (
          <p style={{ color: '#64748b' }}>Add members above to start splitting expenses!</p>
        ) : simplifiedDebts.length === 0 ? (
          <p style={{ color: '#059669', fontWeight: 'bold' }}>All debts are settled up!</p>
        ) : (
          simplifiedDebts.map((debt, index) => (
            <div key={index} style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 16px',
              backgroundColor: '#f9fafb',
              borderRadius: '8px',
              marginBottom: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <span style={{ fontSize: '1rem', color: '#374151' }}>
                <strong>{getMemberName(debt.from)}</strong> owes{' '}
                <strong>{getMemberName(debt.to)}</strong>:{' '}
                <span style={{ color: '#059669', fontWeight: 'bold' }}>₹{debt.amount}</span>
              </span>

              <button
                onClick={() => handleSettleUp(debt.from, debt.to, debt.amount)}
                style={{
                  backgroundColor: '#10b981',
                  color: '#ffffff',
                  border: 'none',
                  padding: '6px 14px',
                  borderRadius: '6px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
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