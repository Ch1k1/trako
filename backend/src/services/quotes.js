import { fetchCedearRatio, fetchCedearRatios } from './cedearRatios.js';
import { fetchMepRate } from './mep.js';

const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map();

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data) {
  cache.set(key, { at: Date.now(), data });
}

async function fetchFromYahoo(yahooSym) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSym)}?interval=1d&range=1d`;

  const response = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });

  if (!response.ok) {
    throw new Error(`Error al consultar cotización (${response.status})`);
  }

  const data = await response.json();
  const meta = data?.chart?.result?.[0]?.meta;

  if (!meta?.regularMarketPrice) {
    throw new Error(`Ticker no encontrado: ${yahooSym}`);
  }

  return {
    name: meta.longName || meta.shortName || yahooSym,
    currentPrice: meta.regularMarketPrice,
    marketCurrency: meta.currency,
    yahooSymbol: yahooSym,
  };
}

export async function fetchCedearQuote(symbol) {
  const ticker = String(symbol).trim().toUpperCase();
  const cacheKey = ticker;

  const cached = getCached(cacheKey);
  if (cached) return cached;

  let cedearMarket;
  try {
    cedearMarket = await fetchFromYahoo(`${ticker}.BA`);
  } catch {
    throw new Error(`Ticker no encontrado en BYMA: ${ticker}`);
  }

  const underlying = await fetchFromYahoo(ticker).catch(() => null);

  let mepRate = null;
  try {
    mepRate = (await fetchMepRate()).rate;
  } catch {
    mepRate = null;
  }

  const ratio = await fetchCedearRatio(ticker, {
    name: cedearMarket.name,
    cedearPrice: cedearMarket.currentPrice,
    underlyingPrice: underlying?.currentPrice,
    mepRate,
  });

  const result = {
    symbol: ticker,
    name: ratio.name || cedearMarket.name,
    currentPrice: cedearMarket.currentPrice,
    priceCurrency: 'ARS',
    yahooSymbol: `${ticker}.BA`,
    cedearRatio: ratio.cedearsPerShare,
    ratioRaw: ratio.ratioRaw,
    ratioLabel: ratio.ratioLabel,
    ratioEstimated: ratio.estimated ?? false,
    underlyingPrice: underlying?.currentPrice ?? null,
    underlyingCurrency: underlying?.marketCurrency ?? 'USD',
  };

  setCache(cacheKey, result);
  return result;
}

export async function fetchQuotesForHoldings(holdings) {
  const symbols = [...new Set(holdings.map((h) => h.symbol))];
  const quotes = {};

  await Promise.all(
    symbols.map(async (symbol) => {
      try {
        quotes[symbol] = await fetchCedearQuote(symbol);
      } catch {
        quotes[symbol] = null;
      }
    }),
  );

  return quotes;
}

export { fetchCedearRatios };
