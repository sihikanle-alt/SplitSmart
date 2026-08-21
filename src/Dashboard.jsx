import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

export default function Dashboard({ onSelectGroup, selectedGroupId }) {
  const [groups, setGroups] = useState([]);
  const [newGroupName, setNewGroupName] = useState('');

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    // 1. Get current logged-in user
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return;

    // 2. Fetch ONLY groups created by this user
    const { data } = await supabase
      .from('groups')
      .select('*')
      .eq('created_by', user.id);

    if (data && data.length > 0) {
      setGroups(data);
      if (!selectedGroupId) {
        onSelectGroup(data[0].id); // Select first group by default
      }
    } else {
      setGroups([]); // Set empty array if user has no groups
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    const { data: { user } } = await supabase.auth.getUser();
    
    const { data, error } = await supabase
      .from('groups')
      .insert([{ name: newGroupName, created_by: user.id }])
      .select()
      .single();

    if (!error && data) {
      await supabase.from('group_members').insert([{ group_id: data.id, user_id: user.id }]);
      setNewGroupName('');
      fetchGroups();
      onSelectGroup(data.id);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto 20px auto', textAlign: 'center' }}>
      <h1>SplitSmart Dashboard</h1>
      
      {/* Create Group Form */}
      <form onSubmit={handleCreateGroup} style={{ marginBottom: '20px', display: 'flex', gap: '10px', justifyContent: 'center' }}>
        <input
          type="text"
          placeholder="New Group Name"
          value={newGroupName}
          onChange={(e) => setNewGroupName(e.target.value)}
          style={{ padding: '8px 12px', width: '250px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
        <button type="submit" style={{ padding: '8px 16px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold' }}>
          Create Group
        </button>
      </form>

      {/* Select Existing Group */}
      {groups.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <label style={{ fontWeight: 'bold', marginRight: '10px' }}>Current Group:</label>
          <select 
            value={selectedGroupId || ''} 
            onChange={(e) => onSelectGroup(e.target.value)}
            style={{ padding: '8px', borderRadius: '4px' }}
          >
            {groups.map(g => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}