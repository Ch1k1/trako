import { Chart } from 'react-google-charts';
import { convertHolding } from '../utils/currency';
import { groupHoldingsBySymbol } from '../utils/groupHoldings';
import { formatCurrency, formatPercent } from '../utils/format';

const SLICE_COLORS = [
  '#6366f1',
  '#34d399',
  '#f59e0b',
  '#f87171',
  '#22c55e',
  '#38bdf8',
  '#a78bfa',
  '#fb7185',
  '#2dd4bf',
  '#fbbf24',
];

function convertGroup(group, displayCurrency, rate) {
  return convertHolding(
    {
      currency: group.currency,
      currentValue: group.currentValue,
      gainLoss: group.gainLoss,
      invested: group.invested,
      avgPrice: group.avgPrice,
      currentPrice: group.currentPrice,
      totalAmount: group.totalAmount,
      purchasePrice: group.purchasePrice,
      bymaCommission: group.bymaCommission,
      brokerCommission: group.brokerCommission,
      commissions: (group.bymaCommission ?? 0) + (group.brokerCommission ?? 0),
    },
    displayCurrency,
    rate,
  );
}

export default function AllocationChart({ holdings, displayCurrency, mepRate }) {
  const groups = groupHoldingsBySymbol(holdings);
  const rate = mepRate?.rate;

  if (groups.length === 0) {
    return (
      <section className="chart-card">
        <h2 className="section-title">Distribucion por CEDEAR</h2>
        <div className="chart-empty">Sin posiciones para graficar.</div>
      </section>
    );
  }

  const rows = groups
    .map((group) => {
      const converted = convertGroup(group, displayCurrency, rate);
      return {
        symbol: group.symbol,
        name: group.name,
        currentValue: converted.currentValue,
        color: SLICE_COLORS[0],
      };
    })
    .filter((row) => row.currentValue > 0)
    .sort((a, b) => b.currentValue - a.currentValue)
    .map((row, index) => ({
      ...row,
      color: SLICE_COLORS[index % SLICE_COLORS.length],
    }));

  const totalValue = rows.reduce((sum, row) => sum + row.currentValue, 0);
  const legendScale = Math.max(0.78, 1 - Math.max(rows.length - 5, 0) * 0.035);

  if (rows.length === 0 || totalValue <= 0) {
    return (
      <section className="chart-card">
        <h2 className="section-title">Distribucion por CEDEAR</h2>
        <div className="chart-empty">No hay valor actual suficiente para graficar.</div>
      </section>
    );
  }

  const chartData = [
    ['CEDEAR', 'Valor actual'],
    ...rows.map((row) => [row.symbol, row.currentValue]),
  ];

  const chartOptions = {
    backgroundColor: 'transparent',
    is3D: true,
    legend: 'none',
    colors: rows.map((row) => row.color),
    chartArea: {
      left: 0,
      top: 20,
      width: '88%',
      height: '85%',
    },
    pieSliceText: 'percentage',
    pieSliceTextStyle: {
      color: '#ffffff',
      fontSize: 12,
    },
    tooltip: {
      text: 'both',
      trigger: 'selection',
    },
  };

  return (
    <section className="chart-card">
      <div className="chart-card-header">
        <div>
          <h2 className="section-title">Distribucion por CEDEAR</h2>
          <p className="summary-sub">
            Participacion de cada posicion sobre el valor actual total.
          </p>
        </div>
      </div>

      <div
        className="chart-layout"
        style={{ '--chart-legend-scale': legendScale }}
      >
        <div className="chart-visual">
          <Chart
            chartType="PieChart"
            width="100%"
            height="320px"
            data={chartData}
            options={chartOptions}
          />
        </div>

        <div
          className={`chart-breakdown ${rows.length > 10 ? 'chart-breakdown-scrollable' : ''}`}
        >
          {rows.map((row) => {
            const percentage = totalValue > 0 ? (row.currentValue / totalValue) * 100 : 0;
            return (
              <div key={row.symbol} className="chart-breakdown-row">
                <div className="chart-breakdown-main">
                  <span
                    className="chart-breakdown-swatch"
                    style={{ backgroundColor: row.color }}
                    aria-hidden="true"
                  />
                  <div>
                  <span className="chart-breakdown-symbol">{row.symbol}</span>
                  <span className="chart-breakdown-name">{row.name}</span>
                  </div>
                </div>
                <div className="chart-breakdown-values">
                  <span>{formatCurrency(row.currentValue, displayCurrency)}</span>
                  <span>{formatPercent(percentage)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
