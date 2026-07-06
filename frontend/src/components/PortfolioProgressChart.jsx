import { Chart } from 'react-google-charts';
import { convertHolding } from '../utils/currency';
import { formatCurrency } from '../utils/format';

function formatDateLabel(dateStr) {
  if (!dateStr || !String(dateStr).includes('-')) return 'Sin fecha';
  const [year, month, day] = String(dateStr).slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

function buildProgressRows(holdings, displayCurrency, rate) {
  const converted = holdings
    .map((holding) => convertHolding(holding, displayCurrency, rate))
    .sort((a, b) => {
      const dateA = a.purchaseDate || a.createdAt || '';
      const dateB = b.purchaseDate || b.createdAt || '';
      return dateA.localeCompare(dateB);
    });

  const groupedByDate = new Map();

  for (const holding of converted) {
    const key = (holding.purchaseDate || holding.createdAt || '').slice(0, 10) || 'sin-fecha';
    const current = groupedByDate.get(key) || {
      label: formatDateLabel(key),
      invested: 0,
      currentValue: 0,
    };

    current.invested += holding.invested;
    current.currentValue += holding.currentValue;
    groupedByDate.set(key, current);
  }

  let runningInvested = 0;
  let runningCurrentValue = 0;

  return Array.from(groupedByDate.entries()).map(([, value]) => {
    runningInvested += value.invested;
    runningCurrentValue += value.currentValue;

    return [value.label, runningInvested, runningCurrentValue];
  });
}

export default function PortfolioProgressChart({ holdings, displayCurrency, mepRate }) {
  const rate = mepRate?.rate;
  const rows = buildProgressRows(holdings, displayCurrency, rate);

  if (rows.length === 0) {
    return (
      <section className="chart-card">
        <h2 className="section-title">Progresion de la cartera</h2>
        <div className="chart-empty">Todavia no hay compras para mostrar la evolucion.</div>
      </section>
    );
  }

  const data = [
    ['Fecha', 'Capital invertido', 'Valor actual'],
    ...rows,
  ];

  const options = {
    backgroundColor: 'transparent',
    legend: {
      position: 'top',
      alignment: 'start',
      textStyle: { color: '#e8eaf0', fontSize: 12 },
    },
    colors: ['#6366f1', '#34d399'],
    chartArea: {
      left: 70,
      top: 48,
      width: '84%',
      height: '70%',
    },
    hAxis: {
      textStyle: { color: '#8b90a5', fontSize: 11 },
      baselineColor: '#2a2f45',
      gridlines: { color: 'transparent' },
    },
    vAxis: {
      textStyle: { color: '#8b90a5', fontSize: 11 },
      baselineColor: '#2a2f45',
      gridlines: { color: 'rgba(255,255,255,0.06)' },
      format: displayCurrency === 'USD' ? 'USD #,##0.00' : '$ #,##0.00',
    },
    tooltip: {
      trigger: 'focus',
      textStyle: { fontSize: 12 },
    },
    lineWidth: 3,
    pointSize: rows.length === 1 ? 6 : 4,
    areaOpacity: 0.08,
    crosshair: {
      color: '#818cf8',
      trigger: 'focus',
    },
  };

  const latest = rows.at(-1);

  return (
    <section className="chart-card">
      <div className="chart-card-header">
        <div>
          <h2 className="section-title">Progresion de la cartera</h2>
          <p className="summary-sub">
            Evolucion acumulada por fecha de compra. El valor actual usa la cotizacion vigente.
          </p>
        </div>
        {latest && (
          <div className="chart-card-note">
            <span>{formatCurrency(latest[1], displayCurrency)} invertidos</span>
            <span>{formatCurrency(latest[2], displayCurrency)} actuales</span>
          </div>
        )}
      </div>

      <div className="progress-chart-visual">
        <Chart
          chartType="AreaChart"
          width="100%"
          height="320px"
          data={data}
          options={options}
        />
      </div>
    </section>
  );
}
