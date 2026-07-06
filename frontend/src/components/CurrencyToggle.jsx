import { formatCurrency } from '../utils/format';

export default function CurrencyToggle({ value, onChange, mepRate }) {
  return (
    <div className="currency-toggle">
      <span className="currency-toggle-label">Ver montos en</span>
      <div className="currency-toggle-buttons">
        <button
          type="button"
          className={`btn btn-toggle ${value === 'ARS' ? 'active' : ''}`}
          onClick={() => onChange('ARS')}
        >
          ARS
        </button>
        <button
          type="button"
          className={`btn btn-toggle ${value === 'USD' ? 'active' : ''}`}
          onClick={() => onChange('USD')}
        >
          USD
        </button>
      </div>
      {mepRate && (
        <span className="currency-toggle-mep">
          Dólar MEP: {formatCurrency(mepRate.rate, 'ARS')}
        </span>
      )}
    </div>
  );
}
