import { v4 as uuid } from 'uuid';
import { query } from './db.js';
import { fetchMepRate } from './services/mep.js';
import { fetchQuotesForHoldings } from './services/quotes.js';

function toNumber(value) {
  return value == null ? null : Number(value);
}

function rowToHolding(row) {
  return {
    id: row.id,
    symbol: row.symbol,
    name: row.name,
    quantity: toNumber(row.quantity),
    avgPrice: toNumber(row.avg_price),
    currentPrice: toNumber(row.current_price),
    totalAmount: toNumber(row.total_amount),
    commissions: toNumber(row.commissions),
    currency: row.currency,
    assetType: row.asset_type,
    cedearRatio: toNumber(row.cedear_ratio),
    ratioLabel: row.ratio_label,
    underlyingPrice: toNumber(row.underlying_price),
    purchaseDate: row.purchase_date,
    purchasePrice: toNumber(row.purchase_price),
    bymaCommission: toNumber(row.byma_commission),
    brokerCommission: toNumber(row.broker_commission),
    purchaseMepRate: toNumber(row.purchase_mep_rate),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToTransaction(row) {
  return {
    id: row.id,
    holdingId: row.holding_id,
    symbol: row.symbol,
    name: row.name,
    type: row.type,
    quantity: toNumber(row.quantity),
    price: toNumber(row.price),
    bymaCommission: toNumber(row.byma_commission),
    brokerCommission: toNumber(row.broker_commission),
    saleMepRate: toNumber(row.sale_mep_rate),
    realizedGainLoss: toNumber(row.realized_gain_loss),
    currency: row.currency,
    date: row.date,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

export async function getHoldings(userId) {
  const result = await query(
    `
      SELECT *
      FROM holdings
      WHERE user_id = $1
      ORDER BY symbol ASC, purchase_date DESC, created_at DESC
    `,
    [userId],
  );

  return result.rows.map(rowToHolding);
}

export async function getHoldingById(userId, id) {
  const result = await query(
    `
      SELECT *
      FROM holdings
      WHERE user_id = $1 AND id = $2
    `,
    [userId, id],
  );

  return result.rows[0] ? rowToHolding(result.rows[0]) : null;
}

export async function saveHolding(userId, holding) {
  const existing = await getHoldingById(userId, holding.id);

  const params = [
    holding.id,
    userId,
    holding.symbol,
    holding.name,
    holding.quantity,
    holding.avgPrice,
    holding.currentPrice,
    holding.totalAmount,
    holding.commissions,
    holding.currency,
    holding.assetType,
    holding.cedearRatio,
    holding.ratioLabel,
    holding.underlyingPrice,
    holding.purchaseDate,
    holding.purchasePrice,
    holding.bymaCommission,
    holding.brokerCommission,
    holding.purchaseMepRate,
    holding.createdAt,
    holding.updatedAt,
  ];

  if (existing) {
    await query(
      `
        UPDATE holdings
        SET symbol = $3,
            name = $4,
            quantity = $5,
            avg_price = $6,
            current_price = $7,
            total_amount = $8,
            commissions = $9,
            currency = $10,
            asset_type = $11,
            cedear_ratio = $12,
            ratio_label = $13,
            underlying_price = $14,
            purchase_date = $15,
            purchase_price = $16,
            byma_commission = $17,
            broker_commission = $18,
            purchase_mep_rate = $19,
            created_at = $20,
            updated_at = $21
        WHERE id = $1 AND user_id = $2
      `,
      params,
    );
  } else {
    await query(
      `
        INSERT INTO holdings (
          id, user_id, symbol, name, quantity, avg_price, current_price,
          total_amount, commissions, currency, asset_type, cedear_ratio,
          ratio_label, underlying_price, purchase_date, purchase_price,
          byma_commission, broker_commission, purchase_mep_rate, created_at, updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12,
          $13, $14, $15, $16,
          $17, $18, $19, $20, $21
        )
      `,
      params,
    );
  }

  return holding;
}

export async function deleteHolding(userId, id) {
  const result = await query(
    `
      DELETE FROM holdings
      WHERE user_id = $1 AND id = $2
    `,
    [userId, id],
  );

  return result.rowCount > 0;
}

export async function getTransactions(userId) {
  const result = await query(
    `
      SELECT *
      FROM transactions
      WHERE user_id = $1
      ORDER BY date DESC, created_at DESC
    `,
    [userId],
  );

  return result.rows.map(rowToTransaction);
}

export async function getSellTransactions(userId) {
  const result = await query(
    `
      SELECT *
      FROM transactions
      WHERE user_id = $1 AND type = 'sell'
      ORDER BY date DESC, created_at DESC
    `,
    [userId],
  );

  return result.rows.map(rowToTransaction);
}

export async function saveTransaction(userId, transaction) {
  await query(
    `
      INSERT INTO transactions (
        id, user_id, holding_id, symbol, name, type, quantity, price,
        byma_commission, broker_commission, sale_mep_rate, realized_gain_loss,
        currency, date, notes, created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
    `,
    [
      transaction.id,
      userId,
      transaction.holdingId ?? null,
      transaction.symbol ?? '',
      transaction.name ?? '',
      transaction.type,
      transaction.quantity,
      transaction.price,
      transaction.bymaCommission ?? 0,
      transaction.brokerCommission ?? 0,
      transaction.saleMepRate ?? null,
      transaction.realizedGainLoss ?? null,
      transaction.currency ?? 'ARS',
      transaction.date,
      transaction.notes ?? '',
      transaction.createdAt,
    ],
  );

  return transaction;
}

export async function sellPartialHolding(userId, holdingId, input) {
  const holding = await getHoldingById(userId, holdingId);
  if (!holding) {
    return { error: 'Activo no encontrado' };
  }

  const {
    saleDate,
    quantity,
    salePrice,
    bymaCommission = 0,
    brokerCommission = 0,
  } = input;

  const qty = Number(quantity);
  const price = Number(salePrice);
  const byma = Number(bymaCommission) || 0;
  const broker = Number(brokerCommission) || 0;

  if (qty <= 0) {
    return { error: 'La cantidad vendida debe ser mayor a 0' };
  }

  if (qty > holding.quantity) {
    return { error: 'No podés vender más CEDEARs de los que tenés en esta compra' };
  }

  if (price < 0 || byma < 0 || broker < 0) {
    return { error: 'Precio y comisiones no pueden ser negativos' };
  }

  const costBasisSold = holding.avgPrice * qty;
  const grossProceeds = qty * price;
  const netProceeds = grossProceeds - byma - broker;
  const realizedGainLoss = netProceeds - costBasisSold;

  let saleMepRate = null;
  try {
    saleMepRate = (await fetchMepRate()).rate;
  } catch {
    saleMepRate = null;
  }

  const transaction = {
    id: uuid(),
    holdingId,
    symbol: holding.symbol,
    name: holding.name,
    type: 'sell',
    quantity: qty,
    price,
    bymaCommission: byma,
    brokerCommission: broker,
    saleMepRate,
    realizedGainLoss,
    currency: 'ARS',
    date: saleDate,
    notes: '',
    createdAt: new Date().toISOString(),
  };

  await saveTransaction(userId, transaction);

  const remainingQty = holding.quantity - qty;
  let updatedHolding = null;

  if (remainingQty <= 0) {
    await deleteHolding(userId, holdingId);
  } else {
    const ratio = remainingQty / holding.quantity;
    updatedHolding = {
      ...holding,
      quantity: remainingQty,
      totalAmount: holding.purchasePrice * remainingQty,
      bymaCommission: holding.bymaCommission * ratio,
      brokerCommission: holding.brokerCommission * ratio,
      commissions: (holding.bymaCommission + holding.brokerCommission) * ratio,
      updatedAt: new Date().toISOString(),
    };
    await saveHolding(userId, updatedHolding);
  }

  return {
    transaction,
    holding: updatedHolding,
    realizedGainLoss,
  };
}

function currentPriceInHoldingCurrency(holding, mepRate) {
  const cedearPriceArs = holding.currentPrice;
  if (holding.currency === 'USD' && mepRate) {
    return cedearPriceArs / mepRate;
  }
  return cedearPriceArs;
}

function enrichHolding(holding, mepRate) {
  const totalCommissions = (holding.bymaCommission ?? 0) + (holding.brokerCommission ?? 0);
  const invested = holding.totalAmount + totalCommissions;
  const price = currentPriceInHoldingCurrency(holding, mepRate?.rate);
  const currentValue = holding.quantity * price;
  const gainLoss = currentValue - invested;
  const gainLossPercent = invested > 0 ? (gainLoss / invested) * 100 : 0;
  const underlyingShares = holding.cedearRatio ? holding.quantity / holding.cedearRatio : null;

  return {
    ...holding,
    commissions: totalCommissions,
    currentPrice: price,
    costBasis: invested,
    invested,
    currentValue,
    gainLoss,
    gainLossPercent,
    underlyingShares,
  };
}

async function refreshMarketPrices(userId, holdings) {
  if (holdings.length === 0) return holdings;

  const quotes = await fetchQuotesForHoldings(holdings);
  const now = new Date().toISOString();

  const refreshed = await Promise.all(
    holdings.map(async (holding) => {
      const quote = quotes[holding.symbol];
      if (!quote) return holding;

      const updated = {
        ...holding,
        name: quote.name,
        currentPrice: quote.currentPrice,
        cedearRatio: quote.cedearRatio,
        ratioLabel: quote.ratioLabel,
        underlyingPrice: quote.underlyingPrice,
        updatedAt: now,
      };

      await saveHolding(userId, updated);
      return updated;
    }),
  );

  return refreshed;
}

export async function getPortfolioSummary(userId) {
  let mepRate = null;
  try {
    mepRate = await fetchMepRate();
  } catch {
    mepRate = null;
  }

  const refreshed = await refreshMarketPrices(userId, await getHoldings(userId));
  const holdings = refreshed.map((holding) => enrichHolding(holding, mepRate));
  const sales = await getSellTransactions(userId);
  const totalRealizedGainLoss = sales.reduce(
    (sum, sale) => sum + (sale.realizedGainLoss ?? 0),
    0,
  );

  const summaryByCurrency = {};

  for (const holding of holdings) {
    const currency = holding.currency || 'ARS';
    if (!summaryByCurrency[currency]) {
      summaryByCurrency[currency] = {
        currency,
        totalInvested: 0,
        totalValue: 0,
        totalGainLoss: 0,
        totalGainLossPercent: 0,
        holdingsCount: 0,
      };
    }

    const summary = summaryByCurrency[currency];
    summary.totalInvested += holding.invested;
    summary.totalValue += holding.currentValue;
    summary.totalGainLoss += holding.gainLoss;
    summary.holdingsCount += 1;
  }

  for (const summary of Object.values(summaryByCurrency)) {
    summary.totalGainLossPercent =
      summary.totalInvested > 0
        ? (summary.totalGainLoss / summary.totalInvested) * 100
        : 0;
  }

  return {
    holdings,
    sales,
    totalRealizedGainLoss,
    salesCount: sales.length,
    summaryByCurrency,
    holdingsCount: holdings.length,
    mepRate,
  };
}
