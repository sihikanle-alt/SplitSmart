import React, { useState } from 'react';

export default function ManualExpenseForm({ onAddExpense }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!description.trim() || !amount) return alert('Please provide description and amount.');

    onAddExpense({
      merchantName: description,
      total: parseFloat(amount),
      tax: 0,
      items: [],
      imageUrl: null,
    });

    setDescription('');
    setAmount('');
  };

  return (
    <div style={styles.card}>
      <h3>Path A: Manual Expense Entry</h3>
      <form onSubmit={handleSubmit} style={styles.form}>
        <input
          type="text"
          placeholder="Description (e.g. Dinner at Gulati)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={styles.input}
        />
        <input
          type="number"
          placeholder="Amount (₹)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={styles.input}
        />
        <button type="submit" style={styles.button}>Add Expense</button>
      </form>
    </div>
  );
}

const styles = {
  card: { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px', backgroundColor: '#fff', marginBottom: '20px' },
  form: { display: 'flex', flexDirection: 'column', gap: '10px' },
  input: { padding: '8px', borderRadius: '4px', border: '1px solid #cbd5e1' },
  button: { backgroundColor: '#2563eb', color: '#fff', border: 'none', padding: '10px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' },
};