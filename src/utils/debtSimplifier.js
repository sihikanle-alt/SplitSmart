export function calculateDebtSimplification(members, expenses) {
  if (!members || members.length === 0 || !expenses || expenses.length === 0) {
    return [];
  }

  const memberIds = members.map((m) => String(m.id || m.user_id)).filter(Boolean);
  const totalMemberCount = memberIds.length;

  if (totalMemberCount === 0) return [];

  // Map to hold pair balances: pairwiseDebts[fromId][toId] = amount
  const pairwiseDebts = {};
  memberIds.forEach((id1) => {
    pairwiseDebts[id1] = {};
    memberIds.forEach((id2) => {
      pairwiseDebts[id1][id2] = 0;
    });
  });

  expenses.forEach((expense) => {
    const payerId = String(expense.paid_by);
    const totalAmount = parseFloat(expense.amount || 0);

    if (expense.is_settlement) {
      const receiverId = String(expense.received_by);
      // Settlement reduces debt directly from payer to receiver
      if (pairwiseDebts[payerId] && pairwiseDebts[payerId][receiverId] !== undefined) {
        pairwiseDebts[payerId][receiverId] -= totalAmount;
      }
    } else {
      // Normal expense: Each member owes their share directly to the payer
      const share = totalAmount / totalMemberCount;
      memberIds.forEach((mId) => {
        if (mId !== payerId && pairwiseDebts[mId] && pairwiseDebts[mId][payerId] !== undefined) {
          pairwiseDebts[mId][payerId] += share;
        }
      });
    }
  });

  // Net out debts directly between pairs (e.g., if S owes A 500 and A owes S 250 -> S owes A 250)
  const transactions = [];

  for (let i = 0; i < memberIds.length; i++) {
    for (let j = i + 1; j < memberIds.length; j++) {
      const p1 = memberIds[i];
      const p2 = memberIds[j];

      const p1OwesP2 = pairwiseDebts[p1][p2];
      const p2OwesP1 = pairwiseDebts[p2][p1];

      const netAmount = p1OwesP2 - p2OwesP1;

      if (netAmount > 0.01) {
        transactions.push({
          from: p1,
          to: p2,
          amount: netAmount.toFixed(2),
        });
      } else if (netAmount < -0.01) {
        transactions.push({
          from: p2,
          to: p1,
          amount: Math.abs(netAmount).toFixed(2),
        });
      }
    }
  }

  return transactions;
}