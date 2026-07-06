import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RATIOS_URL = 'https://cedears.s3.us-east-2.amazonaws.com/cedears.json';
const SUPPLEMENT_FILE = path.join(__dirname, '../../data/cedear-ratios-supplement.json');
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

let cache = null;

function parseRatioString(ratioStr) {
  const [left, right] = String(ratioStr).split(':').map(Number);
  if (!left || !right) return null;

  const cedearsPerShare = left >= right ? left / right : right / left;

  return {
    cedearsPerShare,
    ratioRaw: ratioStr,
    ratioLabel: `1 VN = ${cedearsPerShare} CEDEAR`,
  };
}

function buildRatioEntry(symbol, name, ratioStr, estimated = false) {
  const parsed = parseRatioString(ratioStr);
  if (!parsed) return null;

  return {
    symbol: symbol.toUpperCase(),
    name,
    ...parsed,
    ratioLabel: estimated
      ? `1 VN ≈ ${parsed.cedearsPerShare} CEDEAR`
      : parsed.ratioLabel,
    estimated,
  };
}

function loadSupplement() {
  if (!fs.existsSync(SUPPLEMENT_FILE)) return new Map();

  const items = JSON.parse(fs.readFileSync(SUPPLEMENT_FILE, 'utf-8'));
  const map = new Map();

  for (const item of items) {
    const entry = buildRatioEntry(item.symbol, item.name, item.ratio);
    if (entry) map.set(entry.symbol, entry);
  }

  return map;
}

async function loadRemoteRatios() {
  const response = await fetch(RATIOS_URL, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });

  if (!response.ok) {
    throw new Error(`Error al cargar ratios CEDEAR (${response.status})`);
  }

  const data = await response.json();
  const map = new Map();

  for (const item of data.list || []) {
    const entry = buildRatioEntry(item.symbol, item.name, item.ratio);
    if (entry) map.set(entry.symbol, entry);
  }

  return map;
}

async function getRatiosMap() {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) {
    return cache.data;
  }

  const remote = await loadRemoteRatios();
  const supplement = loadSupplement();

  for (const [symbol, entry] of supplement) {
    remote.set(symbol, entry);
  }

  cache = { at: Date.now(), data: remote };
  return remote;
}

function deriveRatioFromMarket({ symbol, name, cedearPrice, underlyingPrice, mepRate }) {
  if (!cedearPrice || !underlyingPrice || !mepRate) return null;

  const cedearsPerShare = Math.round((underlyingPrice * mepRate) / cedearPrice);
  if (cedearsPerShare <= 0) return null;

  return buildRatioEntry(
    symbol,
    name || symbol,
    `${cedearsPerShare}:1`,
    true,
  );
}

export async function fetchCedearRatio(symbol, market = {}) {
  const ticker = String(symbol).trim().toUpperCase();
  const map = await getRatiosMap();
  const fromList = map.get(ticker);

  if (fromList) return fromList;

  const derived = deriveRatioFromMarket({
    symbol: ticker,
    name: market.name,
    cedearPrice: market.cedearPrice,
    underlyingPrice: market.underlyingPrice,
    mepRate: market.mepRate,
  });

  if (derived) return derived;

  throw new Error(
    `Ratio CEDEAR no encontrado para ${ticker}. Verificá que el ticker exista en BYMA.`,
  );
}

export async function fetchCedearRatios(symbols) {
  const map = await getRatiosMap();
  const result = {};

  for (const symbol of symbols) {
    const ticker = symbol.toUpperCase();
    result[ticker] = map.get(ticker) || null;
  }

  return result;
}
