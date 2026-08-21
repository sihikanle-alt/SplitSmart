import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import Auth from './Auth';
import Dashboard from './Dashboard';
import GroupDetails from './GroupDetails';
import GroupInsights from './GroupInsights';
import ExpenseHistory from './ExpenseHistory';

export default function App() {
  const [session, setSession] = useState(null);
  const [currentView, setCurrentView] = useState('dashboard');
  const [selectedGroupId, setSelectedGroupId] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (!session) {
    return <Auth />;
  }

  return (
    <div>
      {/* Top Header Navigation */}
      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '15px 20px',
        backgroundColor: '#1f2937',
        color: '#fff'
      }}>
        <h1 style={{ margin: 0, fontSize: '1.5rem' }}>SplitSmart 💸</h1>
        
        <nav style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={() => setCurrentView('dashboard')}
            style={{
              padding: '8px 12px',
              backgroundColor: currentView === 'dashboard' ? '#3b82f6' : 'transparent',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Dashboard
          </button>
          <button 
            onClick={() => setCurrentView('history')}
            style={{
              padding: '8px 12px',
              backgroundColor: currentView === 'history' ? '#3b82f6' : 'transparent',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            📜 History
          </button>
          <button 
            onClick={() => setCurrentView('insights')}
            style={{
              padding: '8px 12px',
              backgroundColor: currentView === 'insights' ? '#3b82f6' : 'transparent',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            💡 AI Insights
          </button>
          <button 
            onClick={() => supabase.auth.signOut()}
            style={{
              padding: '8px 12px',
              backgroundColor: '#ef4444',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Logout
          </button>
        </nav>
      </header>

      {/* Main Content Area */}
      <main style={{ padding: '20px' }}>
        {currentView === 'dashboard' && (
          <>
            <Dashboard 
              onSelectGroup={(id) => setSelectedGroupId(id)} 
              selectedGroupId={selectedGroupId} 
            />
            <GroupDetails groupId={selectedGroupId} />
          </>
        )}
        {currentView === 'history' && <ExpenseHistory />}
        {currentView === 'insights' && <GroupInsights />}
      </main>
    </div>
  );
}