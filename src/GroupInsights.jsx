import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';

export default function GroupInsights({ expenses }) {
  const [insight, setInsight] = useState('');
  const [loading, setLoading] = useState(false);

  const generateInsights = async () => {
    if (!expenses || expenses.length === 0) {
      alert('No expense data available to generate insights.');
      return;
    }

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      alert('Missing VITE_GEMINI_API_KEY in .env file.');
      return;
    }

    try {
      setLoading(true);
      const ai = new GoogleGenAI({ apiKey });

      const expenseSummary = expenses.map((exp) => ({
        merchant: exp.merchant_name || exp.description || 'Expense',
        amount: exp.amount || exp.total_amount || 0,
        date: exp.created_at ? exp.created_at.split('T')[0] : 'N/A',
        items: exp.receipt_items ? exp.receipt_items.map((i) => i.item_name) : [],
      }));

      const prompt = `
        You are a financial advisor assistant for a group expense sharing app called SplitSmart.
        Analyze the following group expense data formatted in Indian Rupees (₹):
        ${JSON.stringify(expenseSummary, null, 2)}

        Provide a concise summary in exactly 3 separate lines. Do NOT use asterisk characters, bold syntax, or markdown symbols anywhere in your response.
        Line 1: Total spending recap.
        Line 2: Key categories or patterns noticed.
        Line 3: A practical budgeting tip for the group.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
      });

      setInsight(response.text);
    } catch (err) {
      console.error('Error generating insights:', err);
      alert(`API Error: ${err.message || 'Failed to generate insights'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <h3>✨ AI Group Insights</h3>
        <button onClick={generateInsights} disabled={loading} style={styles.button}>
          {loading ? 'Analyzing Data...' : 'Generate Monthly Recap'}
        </button>
      </div>

      {insight && (
        <div style={styles.insightBox}>
          {insight.split('\n').filter(Boolean).map((line, idx) => (
            <p key={idx} style={styles.line}>{line}</p>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  card: {
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '20px',
    backgroundColor: '#f8fafc',
    marginBottom: '20px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  button: {
    backgroundColor: '#8b5cf6',
    color: '#fff',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '6px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  insightBox: {
    marginTop: '15px',
    padding: '12px',
    backgroundColor: '#ffffff',
    borderRadius: '6px',
    border: '1px solid #e2e8f0',
  },
  line: {
    margin: '0 0 8px 0',
    fontSize: '14px',
    color: '#334155',
    lineHeight: '1.5',
  },
};