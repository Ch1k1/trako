import { convertSale } from '../utils/currency';
import { formatCurrency, formatNumber, formatPercent } from '../utils/format';

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = String(dateStr).slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

function GainLossValue({ value, currency }) {
  const isPositive = value >= 0;
  const sign = isPositive ? '+' : '';
  return (
    <span className={`gain-loss ${isPositive ? 'positive' : 'negative'}`}>
      {sign}
      {formatCurrency(value, currency)}
    </span>
  );
}

export default function SalesHistory({ sales, displayCurrency, mepRate }) {
  const rate = mepRate?.rate;

  if (!sales?.length) {
    return (
      <section className="holdings-section">
        <h2>Ventas realizadas</h2>
        <div className="empty-state">
          <p>Todavia no hay ventas registradas.</p>
          <p className="muted">Desde el detalle de un ticker podés vender parcial o totalmente una compra.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="holdings-section">
      <h2>Ventas realizadas</h2>
      <div className="table-wrapper">
        <table className="holdings-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Ticker</th>
              <th className="num num-center">CEDEARs</th>
              <th className="num num-center">Precio venta</th>
              <th className="num">Com. BYMA</th>
              <th className="num">Com. broker</th>
              <th className="num num-center">MEP</th>
              <th className="num num-center">G/P realizado</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((sale) => {
              const row = convertSale(sale, displayCurrency, rate);
              const percent =
                row.costBasisSold > 0 ? (row.realizedGainLoss / row.costBasisSold) * 100 : 0;

              return (
                <tr key={sale.id}>
                  <td className="date-center">{formatDate(sale.date)}</td>
                  <td>
                    <span className="asset-symbol">{sale.symbol}</span>
                    <span className="asset-name">{sale.name}</span>
                  </td>
                  <td className="num num-center">{formatNumber(sale.quantity, 0)}</td>
                  <td className="num num-center">{formatCurrency(row.price, displayCurrency)}</td>
                  <td className="num">{formatCurrency(row.bymaCommission, displayCurrency)}</td>
                  <td className="num">{formatCurrency(row.brokerCommission, displayCurrency)}</td>
                  <td className="num num-center">
                    {sale.saleMepRate != null ? formatCurrency(sale.saleMepRate, 'ARS') : '—'}
                  </td>
                  <td className="num num-center">
                    <GainLossValue value={row.realizedGainLoss} currency={displayCurrency} />
                    <span className="gain-loss-percent">
                      {percent >= 0 ? '+' : ''}
                      {formatPercent(percent)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
