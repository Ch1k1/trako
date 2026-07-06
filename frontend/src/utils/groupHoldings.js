export function groupHoldingsBySymbol(holdings) {
  const map = new Map();

  for (const holding of holdings) {
    const key = holding.symbol;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(holding);
  }

  return Array.from(map.values())
    .map((lots) => {
      const sortedLots = [...lots].sort((a, b) => {
        const dateA = a.purchaseDate || a.createdAt || '';
        const dateB = b.purchaseDate || b.createdAt || '';
        return dateA.localeCompare(dateB);
      });

      const quantity = sortedLots.reduce((sum, lot) => sum + lot.quantity, 0);
      const totalAmount = sortedLots.reduce((sum, lot) => sum + lot.totalAmount, 0);
      const bymaCommission = sortedLots.reduce(
        (sum, lot) => sum + (lot.bymaCommission ?? 0),
        0,
      );
      const brokerCommission = sortedLots.reduce(
        (sum, lot) => sum + (lot.brokerCommission ?? 0),
        0,
      );
      const invested = sortedLots.reduce((sum, lot) => sum + lot.invested, 0);
      const currentValue = sortedLots.reduce((sum, lot) => sum + lot.currentValue, 0);
      const gainLoss = currentValue - invested;
      const gainLossPercent = invested > 0 ? (gainLoss / invested) * 100 : 0;
      const first = sortedLots[0];

      return {
        symbol: first.symbol,
        name: first.name,
        ratioLabel: first.ratioLabel,
        currency: first.currency,
        currentPrice: first.currentPrice,
        quantity,
        totalAmount,
        purchasePrice: quantity > 0 ? totalAmount / quantity : 0,
        bymaCommission,
        brokerCommission,
        avgPrice: quantity > 0 ? invested / quantity : 0,
        invested,
        currentValue,
        gainLoss,
        gainLossPercent,
        lots: sortedLots,
        isGrouped: sortedLots.length > 1,
      };
    })
    .sort((a, b) => a.symbol.localeCompare(b.symbol));
}
