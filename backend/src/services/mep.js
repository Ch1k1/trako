const CACHE_TTL_MS = 5 * 60 * 1000;
let cache = null;

async function fetchFromDolarApi() {
  const response = await fetch('https://dolarapi.com/v1/dolares/bolsa');

  if (!response.ok) {
    throw new Error(`Error al consultar dólar MEP (${response.status})`);
  }

  const data = await response.json();

  if (!data?.venta) {
    throw new Error('No se pudo obtener la cotización del dólar MEP');
  }

  return {
    name: 'Dólar MEP',
    buy: data.compra,
    sell: data.venta,
    rate: data.venta,
    updatedAt: data.fechaActualizacion,
  };
}

export async function fetchMepRate() {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) {
    return cache.data;
  }

  const data = await fetchFromDolarApi();
  cache = { at: Date.now(), data };
  return data;
}
