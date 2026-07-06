import { buildDisplaySummary, toDisplayCurrency } from '../utils/currency';
import { formatCurrency, formatPercent } from '../utils/format';

function SummaryCard({ label, value, subValue, variant }) {
  return (
    <div className={`summary-card ${variant || ''}`}>
      <span className="summary-label">{label}</span>
      <span className="summary-value">{value}</span>
      {subValue && <span className="summary-sub">{subValue}</span>}
    </div>
  );
}

export default function PortfolioSummary({
  holdings,
  displayCurrency,
  mepRate,
  totalRealizedGainLoss = 0,
  salesCount = 0,
}) {
  const summary = buildDisplaySummary(holdings, displayCurrency, mepRate?.rate);
  const rate = mepRate?.rate;
  const realized = toDisplayCurrency(totalRealizedGainLoss, 'ARS', displayCurrency, rate);
  const hasOpenPositions = summary.holdingsCount > 0;
  const hasSales = salesCount > 0;

  if (!hasOpenPositions && !hasSales) {
    return (
      <section className="summary-grid">
        <SummaryCard label="Capital invertido" value="—" subValue="Sin activos" />
      </section>
    );
  }

  const isPositive = summary.totalGainLoss >= 0;
  const sign = isPositive ? '+' : '';
  const realizedPositive = realized >= 0;
  const realizedSign = realizedPositive ? '+' : '';

  return (
    <div className="summary-groups">
      <section className="summary-group">
        <div className="summary-grid">
          <SummaryCard
            label="CEDEARs cargados"
            value={String(summary.holdingsCount)}
            subValue="Posiciones activas"
          />
          <SummaryCard
            label="Capital invertido"
            value={formatCurrency(summary.totalInvested, displayCurrency)}
            subValue={
              hasOpenPositions
                ? `${summary.holdingsCount} lote${summary.holdingsCount !== 1 ? 's' : ''} abierto${summary.holdingsCount !== 1 ? 's' : ''}`
                : 'Sin posiciones abiertas'
            }
          />
          <SummaryCard
            label="Valor actual"
            value={formatCurrency(summary.totalValue, displayCurrency)}
            subValue="G/P no realizado"
          />
          <SummaryCard
            label="G/P no realizado"
            value={`${sign}${formatCurrency(summary.totalGainLoss, displayCurrency)}`}
            subValue={`${sign}${formatPercent(summary.totalGainLossPercent)}`}
            variant={isPositive ? 'positive' : 'negative'}
          />
          <SummaryCard
            label="G/P realizado"
            value={`${realizedSign}${formatCurrency(realized, displayCurrency)}`}
            subValue={`${salesCount} venta${salesCount !== 1 ? 's' : ''}`}
            variant={realizedPositive ? 'positive' : realizedNegativeVariant(realized)}
          />
        </div>
        {mepRate && (
          <p className="summary-note">
            Conversión con dólar MEP ({formatCurrency(mepRate.rate, 'ARS')}).
            Las comisiones y ventas se expresan en pesos.
          </p>
        )}
      </section>
    </div>
  );
}

function realizedNegativeVariant(realized) {
  return realized < 0 ? 'negative' : undefined;
}
