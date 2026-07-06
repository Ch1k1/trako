import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { requireAuth } from '../authMiddleware.js';
import { fetchMepRate } from '../services/mep.js';
import { fetchCedearQuote } from '../services/quotes.js';
import {
  deleteHolding,
  getHoldingById,
  getHoldings,
  getPortfolioSummary,
  getSellTransactions,
  getTransactions,
  saveHolding,
  saveTransaction,
  sellPartialHolding,
} from '../store.js';

const router = Router();

router.use(requireAuth);

async function parseHoldingInput(body, existing = null) {
  const {
    symbol,
    purchaseDate,
    quantity,
    purchasePrice,
    bymaCommission,
    brokerCommission,
  } = body;

  if (!symbol || !purchaseDate || quantity == null || purchasePrice == null) {
    return {
      error: 'Campos requeridos: symbol, purchaseDate, quantity, purchasePrice',
    };
  }

  const qty = Number(quantity);
  const price = Number(purchasePrice);
  const byma = bymaCommission != null ? Number(bymaCommission) : 0;
  const broker = brokerCommission != null ? Number(brokerCommission) : 0;

  if (qty <= 0) {
    return { error: 'La cantidad debe ser mayor a 0' };
  }

  if (price < 0 || byma < 0 || broker < 0) {
    return { error: 'Precio y comisiones no pueden ser negativos' };
  }

  const totalAmount = qty * price;
  const totalCommissions = byma + broker;
  const costBasis = totalAmount + totalCommissions;
  const avgPrice = costBasis / qty;
  const ticker = String(symbol).trim().toUpperCase();

  let quote;
  try {
    quote = await fetchCedearQuote(ticker);
  } catch (err) {
    return { error: err.message || `No se pudo obtener cotización para ${ticker}` };
  }

  let purchaseMepRate = existing?.purchaseMepRate ?? null;
  const purchaseDateChanged =
    existing && String(existing.purchaseDate).slice(0, 10) !== String(purchaseDate).slice(0, 10);

  if (!existing || purchaseDateChanged || purchaseMepRate == null) {
    try {
      purchaseMepRate = (await fetchMepRate()).rate;
    } catch {
      purchaseMepRate = existing?.purchaseMepRate ?? null;
    }
  }

  return {
    holding: {
      id: existing?.id ?? uuid(),
      symbol: ticker,
      name: quote.name,
      quantity: qty,
      purchaseDate,
      purchasePrice: price,
      bymaCommission: byma,
      brokerCommission: broker,
      purchaseMepRate,
      totalAmount,
      commissions: totalCommissions,
      currency: 'ARS',
      avgPrice,
      currentPrice: quote.currentPrice,
      cedearRatio: quote.cedearRatio,
      ratioLabel: quote.ratioLabel,
      underlyingPrice: quote.underlyingPrice,
      assetType: 'cedear',
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  };
}

router.get('/portfolio', async (req, res, next) => {
  try {
    res.json(await getPortfolioSummary(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.get('/holdings', async (req, res, next) => {
  try {
    res.json(await getHoldings(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.get('/holdings/:id', async (req, res, next) => {
  try {
    const holding = await getHoldingById(req.user.id, req.params.id);
    if (!holding) {
      return res.status(404).json({ error: 'Activo no encontrado' });
    }
    return res.json(holding);
  } catch (err) {
    return next(err);
  }
});

router.post('/holdings', async (req, res, next) => {
  try {
    const parsed = await parseHoldingInput(req.body);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    await saveHolding(req.user.id, parsed.holding);
    res.status(201).json(parsed.holding);
  } catch (err) {
    next(err);
  }
});

router.put('/holdings/:id', async (req, res, next) => {
  try {
    const existing = await getHoldingById(req.user.id, req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Activo no encontrado' });
    }

    const parsed = await parseHoldingInput(req.body, existing);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    await saveHolding(req.user.id, parsed.holding);
    res.json(parsed.holding);
  } catch (err) {
    next(err);
  }
});

router.post('/holdings/:id/sell', async (req, res, next) => {
  try {
    const { saleDate, quantity, salePrice, bymaCommission, brokerCommission } = req.body;

    if (!saleDate || quantity == null || salePrice == null) {
      return res.status(400).json({
        error: 'Campos requeridos: saleDate, quantity, salePrice',
      });
    }

    const result = await sellPartialHolding(req.user.id, req.params.id, {
      saleDate,
      quantity,
      salePrice,
      bymaCommission,
      brokerCommission,
    });

    if (result.error) {
      const status = result.error === 'Activo no encontrado' ? 404 : 400;
      return res.status(status).json({ error: result.error });
    }

    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
});

router.get('/sales', async (req, res, next) => {
  try {
    res.json(await getSellTransactions(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.delete('/holdings/:id', async (req, res, next) => {
  try {
    const deleted = await deleteHolding(req.user.id, req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Activo no encontrado' });
    }
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

router.get('/transactions', async (req, res, next) => {
  try {
    res.json(await getTransactions(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.post('/transactions', async (req, res, next) => {
  try {
    const { holdingId, type, quantity, price, date, notes } = req.body;

    if (!holdingId || !type || quantity == null || price == null) {
      return res.status(400).json({
        error: 'Campos requeridos: holdingId, type, quantity, price',
      });
    }

    if (!['buy', 'sell'].includes(type)) {
      return res.status(400).json({ error: 'type debe ser "buy" o "sell"' });
    }

    const holding = await getHoldingById(req.user.id, holdingId);
    if (!holding) {
      return res.status(404).json({ error: 'Activo no encontrado' });
    }

    const transaction = {
      id: uuid(),
      holdingId,
      type,
      quantity: Number(quantity),
      price: Number(price),
      date: date || new Date().toISOString(),
      notes: notes || '',
      createdAt: new Date().toISOString(),
    };

    await saveTransaction(req.user.id, transaction);
    return res.status(201).json(transaction);
  } catch (err) {
    return next(err);
  }
});

export default router;
