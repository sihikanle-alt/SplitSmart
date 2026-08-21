import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

export default function ExpenseHistory() {
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [expenses, setExpenses] = useState([]);
  const [members, setMembers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedPayer, setSelectedPayer] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGroupsAndUser();
  }, []);

  useEffect(() => {
    if (selectedGroupId) {
      fetchExpensesAndMembers(selectedGroupId);
    }
  }, [selectedGroupId]);

  const fetchGroupsAndUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUser(user);

    if (!user) {
      setLoading(false);
      return;
    }

    // Fetch ONLY groups created by the current user
    const { data } = await supabase
      .from('groups')
      .select('*')
      .eq('created_by', user.id);

    if (data && data.length > 0) {
      setGroups(data);
      setSelectedGroupId(data[0].id);
    } else {
      setGroups([]);
      setSelectedGroupId('');
      setLoading(false);
    }
  };

  const fetchExpensesAndMembers = async (groupId) => {
    setLoading(true);

    // Fetch expenses
    const { data: expenseData } = await supabase
      .from('expenses')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false });

    // Fetch group members
    const { data: memberData } = await supabase
      .from('group_members')
      .select('*')
      .eq('group_id', groupId);

    setExpenses(expenseData || []);
    setMembers(memberData || []);
    setLoading(false);
  };

  const getPayerName = (userId) => {
    // 1. If it's the logged-in user, use metadata full_name or email prefix
    if (currentUser && currentUser.id === userId) {
      return currentUser.user_metadata?.full_name || currentUser.email?.split('@')[0] || 'You';
    }

    // 2. Check if name/email exists in group_members table
    const member = members.find(m => m.user_id === userId || m.id === userId);
    if (member && (member.full_name || member.name || member.email)) {
      return member.full_name || member.name || member.email;
    }

    // Fallback display format
    return `User (${userId ? userId.slice(0, 6) : 'Unknown'})`;
  };

  const filteredExpenses = expenses.filter(exp => {
    if (selectedPayer === 'all') return true;
    return exp.paid_by === selectedPayer;
  });

  // Calculate total expense amount for the filtered list
  const totalAmount = filteredExpenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0);

  // Extract unique payers for the dropdown filter
  const uniquePayers = [...new Set(expenses.map(e => e.paid_by))];

  return (
    <div style={{ maxWidth: '700px', margin: '0 auto', padding: '20px' }}>
      <h2 style={{ textAlign: 'center' }}>📜 Expense History & Activity Feed</h2>

      {/* Group & Payer Filters */}
      <div style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
        <div style={{ flex: 1 }}>
          <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>Select Group:</label>
          <select
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
            style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }}
          >
            {groups.map(g => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </div>

        <div style={{ flex: 1 }}>
          <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>Filter by Payer:</label>
          <select
            value={selectedPayer}
            onChange={(e) => setSelectedPayer(e.target.value)}
            style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }}
          >
            <option value="all">All Members</option>
            {uniquePayers.map((payerId) => (
              <option key={payerId} value={payerId}>
                {getPayerName(payerId)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Total Banner */}
      <div style={{
        backgroundColor: '#eff6ff',
        border: '1px solid #bfdbfe',
        padding: '12px 20px',
        borderRadius: '8px',
        marginBottom: '20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <span style={{ fontSize: '1.05rem', fontWeight: 'bold', color: '#1e40af' }}>
          Total Group Expenses:
        </span>
        <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#1d4ed8' }}>
          ₹{totalAmount.toFixed(2)}
        </span>
      </div>

      {/* Expense Items List */}
      {loading ? (
        <p style={{ textAlign: 'center' }}>Loading expenses...</p>
      ) : filteredExpenses.length === 0 ? (
        <p style={{ textAlign: 'center', color: '#6b7280' }}>No expenses found for this selection.</p>
      ) : (
        filteredExpenses.map((exp) => (
          <div key={exp.id} style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px',
            marginBottom: '12px',
            backgroundColor: '#f8fafc',
            borderLeft: '4px solid #2563eb',
            borderRadius: '6px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}>
            <div>
              <h4 style={{ margin: '0 0 4px 0', fontSize: '1.1rem', color: '#1e293b' }}>
                {exp.description}
              </h4>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
                Paid by <strong>{getPayerName(exp.paid_by)}</strong> • {new Date(exp.created_at).toLocaleDateString()}
              </p>
            </div>
            <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#059669' }}>
              ₹{Number(exp.amount).toFixed(2)}
            </div>
          </div>
        ))
      )}
    </div>
  );
}