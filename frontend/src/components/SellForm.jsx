import { useMemo, useState } from 'react';
import { formatCurrency, formatNumber } from '../utils/format';

export default function SellForm({ lot, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    saleDate: new Date().toISOString().slice(0, 10),
    quantity: String(lot.quantity),
    salePrice: lot.currentPrice ? String(Math.round(lot.currentPrice)) : '',
    bymaCommission: '',
    brokerCommission: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const preview = useMemo(() => {
    const qty = Number(form.quantity);
    const price = Number(form.salePrice);
    const byma = Number(form.bymaCommission) || 0;
    const broker = Number(form.brokerCommission) || 0;

    if (!qty || qty <= 0 || Number.isNaN(price)) return null;

    const costBasisSold = lot.avgPrice * qty;
    const grossProceeds = qty * price;
    const netProceeds = grossProceeds - byma - broker;
    const realizedGainLoss = netProceeds - costBasisSold;

    return { costBasisSold, grossProceeds, byma, broker, netProceeds, realizedGainLoss };
  }, [form.quantity, form.salePrice, form.bymaCommission, form.brokerCommission, lot.avgPrice]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    const qty = Number(form.quantity);
    if (qty > lot.quantity) {
      setError(`Máximo disponible: ${formatNumber(lot.quantity, 0)} CEDEARs`);
      setLoading(false);
      return;
    }

    try {
      await onSubmit({
        saleDate: form.saleDate,
        quantity: qty,
        salePrice: Number(form.salePrice),
        bymaCommission: form.bymaCommission !== '' ? Number(form.bymaCommission) : 0,
        brokerCommission: form.brokerCommission !== '' ? Number(form.brokerCommission) : 0,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="holding-form" onSubmit={handleSubmit}>
      <p className="form-hint muted">
        Venta parcial o total desde esta compra. Quedan{' '}
        <strong>{formatNumber(lot.quantity, 0)}</strong> CEDEARs disponibles.
      </p>

      {error && <p className="form-error">{error}</p>}

      <div className="form-grid">
        <label>
          Fecha de venta
          <input
            name="saleDate"
            type="date"
            value={form.saleDate}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Cantidad a vender
          <input
            name="quantity"
            type="number"
            min="0"
            max={lot.quantity}
            step="any"
            value={form.quantity}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Precio de venta por CEDEAR (ARS)
          <input
            name="salePrice"
            type="number"
            min="0"
            step="any"
            value={form.salePrice}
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
          Costo vendido: <strong>{formatCurrency(preview.costBasisSold, 'ARS')}</strong>
          {' · '}
          Ingreso bruto: <strong>{formatCurrency(preview.grossProceeds, 'ARS')}</strong>
          {' · '}
          Comisiones:{' '}
          <strong>{formatCurrency(preview.byma + preview.broker, 'ARS')}</strong>
          {' · '}
          G/P realizado:{' '}
          <strong className={preview.realizedGainLoss >= 0 ? 'positive' : 'negative'}>
            {formatCurrency(preview.realizedGainLoss, 'ARS')}
          </strong>
        </p>
      )}

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Registrando...' : 'Registrar venta'}
        </button>
      </div>
    </form>
  );
}
