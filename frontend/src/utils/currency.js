export function toDisplayCurrency(amount, fromCurrency, displayCurrency, mepRate) {
  if (fromCurrency === displayCurrency) return amount;
  if (!mepRate || mepRate <= 0) return amount;

  if (fromCurrency === 'USD' && displayCurrency === 'ARS') {
    return amount * mepRate;
  }

  if (fromCurrency === 'ARS' && displayCurrency === 'USD') {
    return amount / mepRate;
  }

  return amount;
}

export function convertSale(sale, displayCurrency, mepRate) {
  const convertArs = (value) => toDisplayCurrency(value ?? 0, 'ARS', displayCurrency, mepRate);
  const grossProceeds = sale.quantity * sale.price;
  const netProceeds = grossProceeds - (sale.bymaCommission ?? 0) - (sale.brokerCommission ?? 0);
  const costBasisSold =
    sale.realizedGainLoss != null ? netProceeds - sale.realizedGainLoss : 0;

  return {
    ...sale,
    price: convertArs(sale.price),
    bymaCommission: convertArs(sale.bymaCommission),
    brokerCommission: convertArs(sale.brokerCommission),
    realizedGainLoss: convertArs(sale.realizedGainLoss),
    grossProceeds: convertArs(grossProceeds),
    netProceeds: convertArs(netProceeds),
    costBasisSold: convertArs(costBasisSold),
    displayCurrency,
  };
}

export function convertHolding(holding, displayCurrency, mepRate) {
  const convert = (value) =>
    toDisplayCurrency(value, holding.currency, displayCurrency, mepRate);
  const convertCommission = (value) =>
    toDisplayCurrency(value, 'ARS', displayCurrency, mepRate);

  return {
    ...holding,
    totalAmount: convert(holding.totalAmount),
    commissions: convertCommission(holding.commissions),
    purchasePrice: convert(holding.purchasePrice),
    bymaCommission: convertCommission(holding.bymaCommission),
    brokerCommission: convertCommission(holding.brokerCommission),
    avgPrice: convert(holding.avgPrice),
    currentPrice: convert(holding.currentPrice),
    invested: convert(holding.invested),
    currentValue: convert(holding.currentValue),
    gainLoss: convert(holding.gainLoss),
    displayCurrency,
  };
}

export function buildDisplaySummary(holdings, displayCurrency, mepRate) {
  if (holdings.length === 0) {
    return {
      currency: displayCurrency,
      totalInvested: 0,
      totalValue: 0,
      totalGainLoss: 0,
      totalGainLossPercent: 0,
      holdingsCount: 0,
    };
  }

  const converted = holdings.map((h) => convertHolding(h, displayCurrency, mepRate));

  const totalInvested = converted.reduce((sum, h) => sum + h.invested, 0);
  const totalValue = converted.reduce((sum, h) => sum + h.currentValue, 0);
  const totalGainLoss = totalValue - totalInvested;

  return {
    currency: displayCurrency,
    totalInvested,
    totalValue,
    totalGainLoss,
    totalGainLossPercent: totalInvested > 0 ? (totalGainLoss / totalInvested) * 100 : 0,
    holdingsCount: holdings.length,
  };
}
