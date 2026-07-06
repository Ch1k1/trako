import { useMemo, useState } from 'react';
import { formatCurrency, formatNumber } from '../utils/format';

const EMPTY_FORM = {
  symbol: '',
  purchaseDate: new Date().toISOString().slice(0, 10),
  quantity: '',
  purchasePrice: '',
  bymaCommission: '',
  brokerCommission: '',
};

function toFormData(holding) {
  return {
    symbol: holding.symbol,
    purchaseDate: holding.purchaseDate || holding.createdAt?.slice(0, 10) || '',
    quantity: String(holding.quantity),
    purchasePrice: String(holding.purchasePrice ?? holding.avgPrice ?? ''),
    bymaCommission: String(holding.bymaCommission ?? 0),
    brokerCommission: String(holding.brokerCommission ?? 0),
  };
}

export default function HoldingForm({ onSubmit, onCancel, initialData = null }) {
  const [form, setForm] = useState(initialData ? toFormData(initialData) : EMPTY_FORM);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const preview = useMemo(() => {
    const qty = Number(form.quantity);
    const price = Number(form.purchasePrice);
    const byma = Number(form.bymaCommission) || 0;
    const broker = Number(form.brokerCommission) || 0;

    if (!qty || qty <= 0 || Number.isNaN(price)) return null;

    const subtotal = qty * price;
    const costBasis = subtotal + byma + broker;
    const avgPrice = costBasis / qty;

    return { subtotal, byma, broker, costBasis, avgPrice };
  }, [form.quantity, form.purchasePrice, form.bymaCommission, form.brokerCommission]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await onSubmit({
        symbol: form.symbol.trim(),
        purchaseDate: form.purchaseDate,
        quantity: Number(form.quantity),
        purchasePrice: Number(form.purchasePrice),
        bymaCommission: form.bymaCommission !== '' ? Number(form.bymaCommission) : 0,
        brokerCommission: form.brokerCommission !== '' ? Number(form.brokerCommission) : 0,
      });
      if (!initialData) setForm({ ...EMPTY_FORM, purchaseDate: new Date().toISOString().slice(0, 10) });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="holding-form" onSubmit={handleSubmit}>
      <h3>{initialData ? 'Editar CEDEAR' : 'Agregar CEDEAR'}</h3>
      <p className="form-hint muted">
        Al guardar se registra el dólar MEP vigente para esa compra.
      </p>

      {error && <p className="form-error">{error}</p>}

      <div className="form-grid">
        <label>
          Ticker
          <input
            name="symbol"
            value={form.symbol}
            onChange={handleChange}
            placeholder="MELI"
            required
          />
        </label>

        <label>
          Fecha de compra
          <input
            name="purchaseDate"
            type="date"
            value={form.purchaseDate}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Cantidad de CEDEARs
          <input
            name="quantity"
            type="number"
            min="0"
            step="any"
            value={form.quantity}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Precio de compra por CEDEAR (ARS)
          <input
            name="purchasePrice"
            type="number"
            min="0"
            step="any"
            value={form.purchasePrice}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Comisiones BYMA (ARS)
          <input
            name="bymaCommission"
            type="number"
            min="0"
            step="any"
            value={form.bymaCommission}
            onChange={handleChange}
            placeholder="0"
          />
        </label>

        <label>
          Comisión broker (ARS)
          <input
            name="brokerCommission"
            type="number"
            min="0"
            step="any"
            value={form.brokerCommission}
            onChange={handleChange}
            placeholder="0"
          />
        </label>
      </div>

      {preview && (
        <p className="form-preview">
          Subtotal: <strong>{formatCurrency(preview.subtotal, 'ARS')}</strong>
          {' · '}
          Comisiones:{' '}
          <strong>
            {formatCurrency(preview.byma + preview.broker, 'ARS')}
          </strong>{' '}
          (BYMA {formatCurrency(preview.byma, 'ARS')} + Broker{' '}
          {formatCurrency(preview.broker, 'ARS')})
          {' · '}
          Costo total: <strong>{formatCurrency(preview.costBasis, 'ARS')}</strong>
          {' · '}
          Precio prom./CEDEAR: <strong>{formatCurrency(preview.avgPrice, 'ARS')}</strong>
        </p>
      )}

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Guardando...' : initialData ? 'Actualizar' : 'Agregar'}
        </button>
      </div>
    </form>
  );
}
