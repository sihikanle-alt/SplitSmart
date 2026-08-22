export function calculateDebtSimplification(members, expenses) {
  if (!members || members.length === 0 || !expenses || expenses.length === 0) {
    return [];
  }

  const netBalances = {};

  members.forEach((m) => {
    const id = m.id || m.user_id;
    if (id) netBalances[id] = 0;
  });

  expenses.forEach((expense) => {
    const payerId = expense.paid_by;
    const totalAmount = parseFloat(expense.amount || 0);

    // If it's a settlement, apply direct credit without re-splitting
    if (expense.is_settlement) {
      if (netBalances[payerId] !== undefined) {
        netBalances[payerId] += totalAmount;
      }
    } else {
      // Regular shared expense split equally
      if (netBalances[payerId] !== undefined) {
        netBalances[payerId] += totalAmount;
      }

      const share = totalAmount / members.length;
      members.forEach((m) => {
        const mId = m.id || m.user_id;
        if (netBalances[mId] !== undefined) {
          netBalances[mId] -= share;
        }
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