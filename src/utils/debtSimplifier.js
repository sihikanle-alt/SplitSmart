export function calculateDebtSimplification(members, groupExpenses) {
  if (!members || members.length < 2) {
    return [];
  }

  const balances = {};
  members.forEach(m => { balances[m.user_id] = 0; });

  groupExpenses.forEach(exp => {
    const amount = parseFloat(exp.amount) || 0;
    const payer = exp.paid_by;
    const splitAmount = amount / members.length;

    members.forEach(m => {
      if (m.user_id === payer) {
        balances[m.user_id] += (amount - splitAmount);
      } else {
        balances[m.user_id] -= splitAmount;
      }
    });
  });

  const debtors = [];
  const creditors = [];

  Object.keys(balances).forEach(userId => {
    const bal = balances[userId];
    if (bal < -0.01) debtors.push({ userId, amount: -bal });
    else if (bal > 0.01) creditors.push({ userId, amount: bal });
  });

  const simplifiedDebts = [];
  let i = 0, j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debt = debtors[i];
    const credit = creditors[j];
    const settledAmount = Math.min(debt.amount, credit.amount);

    simplifiedDebts.push({
      from: debt.userId,
      to: credit.userId,
      amount: settledAmount.toFixed(2)
    });

    debt.amount -= settledAmount;
    credit.amount -= settledAmount;

    if (debt.amount < 0.01) i++;
    if (credit.amount < 0.01) j++;
  }

  return simplifiedDebts;
}