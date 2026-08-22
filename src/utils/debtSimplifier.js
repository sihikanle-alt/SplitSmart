export function calculateDebtSimplification(members, expenses) {
  if (!members || members.length === 0 || !expenses || expenses.length === 0) {
    return [];
  }

  const netBalances = {};

  // Initialize net balance for each member
  members.forEach((m) => {
    const id = String(m.id || m.user_id);
    if (id) netBalances[id] = 0;
  });

  const memberIds = Object.keys(netBalances);
  if (memberIds.length === 0) return [];

  expenses.forEach((expense) => {
    const payerId = String(expense.paid_by);
    const totalAmount = parseFloat(expense.amount || 0);

    if (expense.is_settlement) {
      const receiverId = String(expense.received_by);
      // Payer's balance increases (they paid off their debt)
      if (netBalances[payerId] !== undefined) {
        netBalances[payerId] += totalAmount;
      }
      // Receiver's balance decreases (they were paid back)
      if (netBalances[receiverId] !== undefined) {
        netBalances[receiverId] -= totalAmount;
      }
    } else {
      // Normal shared expense: Payer gets credited full amount
      if (netBalances[payerId] !== undefined) {
        netBalances[payerId] += totalAmount;
      }

      // Everyone pays an equal share
      const share = totalAmount / memberIds.length;
      memberIds.forEach((mId) => {
        netBalances[mId] -= share;
      });
    }
  });

  const debtors = [];
  const creditors = [];

  Object.keys(netBalances).forEach((id) => {
    const bal = netBalances[id];
    if (bal < -0.01) debtors.push({ id, amount: -bal });
    else if (bal > 0.01) creditors.push({ id, amount: bal });
  });

  const transactions = [];
  let i = 0, j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debt = debtors[i];
    const cred = creditors[j];
    const minAmount = Math.min(debt.amount, cred.amount);

    transactions.push({
      from: debt.id,
      to: cred.id,
      amount: minAmount.toFixed(2),
    });

    debt.amount -= minAmount;
    cred.amount -= minAmount;

    if (debt.amount < 0.01) i++;
    if (cred.amount < 0.01) j++;
  }

  return transactions;
}