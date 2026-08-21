import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { calculateDebtSimplification } from './utils/debtSimplifier';
import ManualExpenseForm from './ManualExpenseForm';
import ReceiptScanner from './ReceiptScanner';

export default function GroupDetails({ groupId }) {
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('manual');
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
    setCurrentUser(user);

    if (!user) {
      setLoading(false);
      return;
    }

    // Fetch group ONLY if created by current logged-in user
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

    const { data: memberData } = await supabase
      .from('group_members')
      .select('*')
      .eq('group_id', groupId);

    const { data: expenseData } = await supabase
      .from('expenses')
      .select('*')
      .eq('group_id', groupId);

    const { data: profileData } = await supabase
      .from('profiles')
      .select('*');

    const profileMap = {};
    if (profileData) {
      profileData.forEach(p => {
        profileMap[p.id || p.user_id] = p.full_name || p.name || p.email;
      });
    }

    setGroup(groupData);
    setMembers(memberData || []);
    setExpenses(expenseData || []);
    setProfiles(profileMap);
    setLoading(false);
  };

  // Format display name to strip email domain suffixes
  const formatDisplayName = (rawName) => {
    if (!rawName) return '';
    return rawName.split('@')[0];
  };

  const getMemberName = (userId) => {
    let name = '';

    // 1. Check active user
    if (currentUser && currentUser.id === userId) {
      name = currentUser.user_metadata?.full_name || currentUser.email || 'You';
    } 
    // 2. Check profiles
    else if (profiles[userId]) {
      name = profiles[userId];
    } 
    // 3. Check group members
    else {
      const member = members.find(m => m.user_id === userId || m.id === userId);
      if (member) {
        name = member.full_name || member.name || member.email || '';
      }
    }

    return name ? formatDisplayName(name) : `Member (${userId ? userId.slice(0, 6) : 'Unknown'})`;
  };

  const simplifiedDebts = calculateDebtSimplification(members, expenses);

  const handleSettleUp = async (fromUser, toUser, amount) => {
    const { error } = await supabase.from('expenses').insert([
      {
        group_id: groupId,
        description: `Settlement: ${getMemberName(fromUser)} paid ${getMemberName(toUser)}`,
        amount: parseFloat(amount),
        paid_by: fromUser
      }
    ]);

    if (!error) {
      fetchGroupData();
    }
  };

  if (loading) return <p style={{ textAlign: 'center' }}>Loading group details...</p>;
  if (!group) return <p style={{ textAlign: 'center', color: '#6b7280' }}>No group selected or you do not have permission to view this group.</p>;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <h2 style={{ textAlign: 'center' }}>{group.name}</h2>
      
      {/* Debt Simplification & Balances */}
      <div style={{ 
        backgroundColor: '#ffffff', 
        padding: '20px', 
        borderRadius: '8px', 
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        marginBottom: '20px' 
      }}>
        <h3 style={{ marginTop: 0 }}>⚖️ Debt Simplification & Settlement ({members.length} Members)</h3>

        {simplifiedDebts.length === 0 ? (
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

      {/* Tab Switcher */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button
          onClick={() => setActiveTab('manual')}
          style={{
            flex: 1,
            padding: '10px',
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
            padding: '10px',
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

      {activeTab === 'manual' ? (
        <ManualExpenseForm groupId={groupId} members={members} onExpenseAdded={fetchGroupData} />
      ) : (
        <ReceiptScanner groupId={groupId} members={members} onExpenseAdded={fetchGroupData} />
      )}
    </div>
  );
}