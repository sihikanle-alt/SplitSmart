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

    if (!user) {
      setLoading(false);
      return;
    }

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
      alert("Error adding member: " + error.message);
    } else {
      setNewMemberName('');
      fetchGroupData();
    }
  };

  const getMemberName = (memberId) => {
    const member = members.find(m => (m.id || m.user_id) === memberId);
    if (member) {
      return member.name || member.full_name || member.email || `Member ${String(member.id).slice(0, 4)}`;
    }
    return `Member (${String(memberId).slice(0, 4)})`;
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

  if (loading) return <p style={{ textAlign: 'center', color: '#fff' }}>Loading group details...</p>;
  if (!group) return <p style={{ textAlign: 'center', color: '#94a3b8' }}>Please select or create a group above.</p>;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '10px', color: '#fff' }}>
      <h2 style={{ textAlign: 'center', margin: '10px 0 20px 0' }}>{group.name}</h2>

      {/* 1. Add Group Members */}
      <div style={{ backgroundColor: '#1e293b', padding: '16px', borderRadius: '8px', marginBottom: '20px' }}>
        <h4 style={{ margin: '0 0 10px 0', color: '#cbd5e1' }}>👥 Group Members ({members.length})</h4>
        
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          {members.map((m) => (
            <span key={m.id || m.user_id} style={{ backgroundColor: '#334155', padding: '6px 12px', borderRadius: '16px', fontSize: '0.85rem' }}>
              {m.name || m.full_name || m.email || `Member (${String(m.id).slice(0, 4)})`}
            </span>
          ))}
        </div>

        <form onSubmit={handleAddMember} style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            placeholder="Enter member name (e.g. Rahul)"
            value={newMemberName}
            onChange={(e) => setNewMemberName(e.target.value)}
            style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #475569', backgroundColor: '#0f172a', color: '#fff' }}
          />
          <button type="submit" style={{ padding: '10px 16px', backgroundColor: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
            + Add
          </button>
        </form>
      </div>

      {/* 2. Path Selection Tabs */}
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

      {/* 3. Expense Input */}
      {activeTab === 'manual' ? (
        <ManualExpenseForm groupId={groupId} members={members} onExpenseAdded={fetchGroupData} />
      ) : (
        <ReceiptScanner groupId={groupId} members={members} onExpenseAdded={fetchGroupData} />
      )}

      {/* 4. Debt Simplification & Output Box */}
      <div style={{ backgroundColor: '#ffffff', color: '#0f172a', padding: '20px', borderRadius: '8px', marginTop: '20px' }}>
        <h3 style={{ marginTop: 0 }}>⚖️ Debt Simplification & Output</h3>

        {members.length === 0 ? (
          <p style={{ color: '#64748b' }}>Please add members above to start splitting expenses.</p>
        ) : simplifiedDebts.length === 0 ? (
          <p style={{ color: '#059669', fontWeight: 'bold' }}>All debts are settled up!</p>
        ) : (
          simplifiedDebts.map((debt, index) => (
            <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', backgroundColor: '#f8fafc', borderRadius: '6px', marginBottom: '8px', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '0.95rem' }}>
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