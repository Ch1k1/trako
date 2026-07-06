import { useEffect, useState } from 'react';
import HoldingForm from './HoldingForm.jsx';
import RowActions from './RowActions.jsx';
import SellForm from './SellForm.jsx';
import { convertHolding } from '../utils/currency';
import { groupHoldingsBySymbol } from '../utils/groupHoldings';
import { formatCurrency, formatNumber, formatPercent } from '../utils/format';

function GainLoss({ value, percent, currency }) {
  const isPositive = value >= 0;
  const sign = isPositive ? '+' : '';
  return (
    <span className={`gain-loss ${isPositive ? 'positive' : 'negative'}`}>
      <span>
        {sign}
        {formatCurrency(value, currency)}
      </span>
      <span className="gain-loss-percent">
        {sign}
        {formatPercent(percent)}
      </span>
    </span>
  );
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

function TickerCell({ symbol, name, ratioLabel, onOpen }) {
  const tooltip = ratioLabel ? (
    <span className="ticker-tooltip" role="tooltip">
      {ratioLabel}
    </span>
  ) : null;

  return (
    <div className="asset-cell">
      <button
        type="button"
        className="ticker-toggle"
        onClick={onOpen}
        aria-label={`Ver detalle de compras de ${symbol}`}
      >
        <span className="asset-symbol ticker-with-tooltip">
          {symbol}
          {tooltip}
        </span>
      </button>
      <span className="asset-name">{name}</span>
    </div>
  );
}

function convertGroup(group, displayCurrency, rate) {
  return convertHolding(
    {
      currency: group.currency,
      totalAmount: group.totalAmount,
      purchasePrice: group.purchasePrice,
      bymaCommission: group.bymaCommission,
      brokerCommission: group.brokerCommission,
      avgPrice: group.avgPrice,
      currentPrice: group.currentPrice,
      invested: group.invested,
      currentValue: group.currentValue,
      gainLoss: group.gainLoss,
    },
    displayCurrency,
    rate,
  );
}

function getLatestPurchaseDate(lots) {
  const dates = lots
    .map((lot) => lot.purchaseDate || lot.createdAt?.slice(0, 10))
    .filter(Boolean)
    .sort();
  return dates.at(-1) ?? null;
}

function PurchaseLabel({ lots }) {
  return formatDate(getLatestPurchaseDate(lots));
}

export default function HoldingsTable({
  holdings,
  displayCurrency,
  mepRate,
  onUpdate,
  onSell,
  onDelete,
}) {
  const [selectedSymbol, setSelectedSymbol] = useState(null);
  const [editingLot, setEditingLot] = useState(null);
  const [sellingLot, setSellingLot] = useState(null);
  const rate = mepRate?.rate;
  const groups = groupHoldingsBySymbol(holdings);
  const selectedGroup = selectedSymbol
    ? groups.find((group) => group.symbol === selectedSymbol) ?? null
    : null;

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setEditingLot(null);
        setSellingLot(null);
        setSelectedSymbol(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (selectedSymbol && !selectedGroup) {
      setSelectedSymbol(null);
      setEditingLot(null);
      setSellingLot(null);
    }
  }, [selectedSymbol, selectedGroup]);

  async function handleInlineSell(data) {
    if (!sellingLot) return;
    await onSell(sellingLot.id, data);
    setSellingLot(null);
  }

  if (holdings.length === 0) {
    return (
      <div className="empty-state">
        <p>No hay CEDEARs en tu cartera.</p>
        <p className="muted">Agrega tu primer activo para comenzar el seguimiento.</p>
      </div>
    );
  }

  async function handleInlineUpdate(data) {
    if (!editingLot) return;
    await onUpdate(editingLot.id, data);
    setEditingLot(null);
  }

  async function handleInlineDelete(id) {
    await onDelete(id);
    if (editingLot?.id === id) {
      setEditingLot(null);
    }
    if (sellingLot?.id === id) {
      setSellingLot(null);
    }
  }

  return (
    <>
      <div className="table-wrapper">
        <table className="holdings-table">
          <thead>
            <tr>
              <th>Ticker</th>
              <th className="date-center">Compra</th>
              <th className="num num-center">CEDEARs</th>
              <th className="num num-center">Precio compra</th>
              <th className="num num-center">Precio prom.</th>
              <th className="num num-center">Precio actual</th>
              <th className="num num-center">Total</th>
              <th className="num num-center">G/P</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <GroupRow
                key={group.symbol}
                group={group}
                row={convertGroup(group, displayCurrency, rate)}
                displayCurrency={displayCurrency}
                onOpen={() => setSelectedSymbol(group.symbol)}
              />
            ))}
          </tbody>
        </table>
      </div>

      {selectedGroup && (
        <HoldingDetailsModal
          group={selectedGroup}
          displayCurrency={displayCurrency}
          rate={rate}
          onClose={() => {
            setEditingLot(null);
            setSellingLot(null);
            setSelectedSymbol(null);
          }}
          onDelete={handleInlineDelete}
          onInlineEdit={setEditingLot}
          onInlineSell={setSellingLot}
        />
      )}

      {selectedGroup && sellingLot && (
        <div className="modal-backdrop modal-backdrop-nested" onClick={() => setSellingLot(null)}>
          <div
            className="modal-card modal-card-narrow"
            role="dialog"
            aria-modal="true"
            aria-labelledby="holding-sell-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3 id="holding-sell-modal-title" className="modal-title">
                  Vender {sellingLot.symbol}
                </h3>
                <p className="modal-subtitle">
                  Registra una venta parcial o total de esta compra.
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setSellingLot(null)}
                aria-label="Cerrar venta"
              >
                ×
              </button>
            </div>

            <SellForm
              lot={sellingLot}
              onSubmit={handleInlineSell}
              onCancel={() => setSellingLot(null)}
            />
          </div>
        </div>
      )}

      {selectedGroup && editingLot && (
        <div className="modal-backdrop modal-backdrop-nested" onClick={() => setEditingLot(null)}>
          <div
            className="modal-card modal-card-narrow"
            role="dialog"
            aria-modal="true"
            aria-labelledby="holding-edit-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3 id="holding-edit-modal-title" className="modal-title">
                  Editar compra de {editingLot.symbol}
                </h3>
                <p className="modal-subtitle">
                  Al guardar, el detalle del ticker se actualiza automaticamente.
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setEditingLot(null)}
                aria-label="Cerrar edicion"
              >
                ×
              </button>
            </div>

            <HoldingForm
              initialData={editingLot}
              onSubmit={handleInlineUpdate}
              onCancel={() => setEditingLot(null)}
            />
          </div>
        </div>
      )}
    </>
  );
}

function GroupRow({ group, row, displayCurrency, onOpen }) {
  return (
    <tr className={group.isGrouped ? 'holdings-row-group' : undefined}>
      <td>
        <TickerCell
          symbol={group.symbol}
          name={group.name}
          ratioLabel={group.ratioLabel}
          onOpen={onOpen}
        />
      </td>
      <td className="date-center">
        <PurchaseLabel lots={group.lots} />
      </td>
      <td className="num num-center">{formatNumber(group.quantity, 0)}</td>
      <td className="num num-center">{formatCurrency(row.purchasePrice, displayCurrency)}</td>
      <td className="num num-center">{formatCurrency(row.avgPrice, displayCurrency)}</td>
      <td className="num num-center">{formatCurrency(row.currentPrice, displayCurrency)}</td>
      <td className="num num-center">{formatCurrency(row.currentValue, displayCurrency)}</td>
      <td className="num num-center">
        <GainLoss
          value={row.gainLoss}
          percent={group.gainLossPercent}
          currency={displayCurrency}
        />
      </td>
    </tr>
  );
}

function HoldingDetailsModal({
  group,
  displayCurrency,
  rate,
  onClose,
  onDelete,
  onInlineEdit,
  onInlineSell,
}) {
  const summary = convertGroup(group, displayCurrency, rate);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="holding-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3 id="holding-modal-title" className="modal-title">
              {group.symbol}
            </h3>
            <p className="modal-subtitle">{group.name}</p>
            {group.ratioLabel && <p className="modal-ratio">{group.ratioLabel}</p>}
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </div>

        <div className="modal-summary-grid">
          <ModalMetric label="Compras" value={String(group.lots.length)} />
          <ModalMetric label="CEDEARs" value={formatNumber(group.quantity, 0)} />
          <ModalMetric
            label="Total invertido"
            value={formatCurrency(summary.invested, displayCurrency)}
          />
          <ModalMetric
            label="Precio actual"
            value={formatCurrency(summary.currentPrice, displayCurrency)}
          />
          <ModalMetric
            label="G/P total"
            value={
              <GainLoss
                value={summary.gainLoss}
                percent={group.gainLossPercent}
                currency={displayCurrency}
              />
            }
          />
        </div>

        <div className="modal-table-wrapper">
          <table className="modal-table">
            <thead>
              <tr>
                <th className="date-center">Compra</th>
                <th className="num num-center">MEP</th>
                <th className="num num-center">CEDEARs</th>
                <th className="num num-center">Precio compra</th>
                <th className="num">Com. BYMA</th>
                <th className="num">Com. broker</th>
                <th className="num num-center">Precio prom.</th>
                <th className="num num-center">Total invertido</th>
                <th className="num num-center">Total actual</th>
                <th className="num num-center">G/P</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {group.lots.map((lot) => {
                const row = convertHolding(lot, displayCurrency, rate);
                return (
                  <tr key={lot.id}>
                    <td className="date-center">{formatDate(lot.purchaseDate)}</td>
                    <td className="num num-center">
                      {lot.purchaseMepRate != null
                        ? formatCurrency(lot.purchaseMepRate, 'ARS')
                        : '—'}
                    </td>
                    <td className="num num-center">{formatNumber(lot.quantity, 0)}</td>
                    <td className="num num-center">
                      {formatCurrency(row.purchasePrice, displayCurrency)}
                    </td>
                    <td className="num">{formatCurrency(row.bymaCommission, displayCurrency)}</td>
                    <td className="num">{formatCurrency(row.brokerCommission, displayCurrency)}</td>
                    <td className="num num-center">{formatCurrency(row.avgPrice, displayCurrency)}</td>
                    <td className="num num-center">
                      {formatCurrency(row.invested, displayCurrency)}
                    </td>
                    <td className="num num-center">
                      {formatCurrency(row.currentValue, displayCurrency)}
                    </td>
                    <td className="num num-center">
                      <GainLoss
                        value={row.gainLoss}
                        percent={lot.gainLossPercent}
                        currency={displayCurrency}
                      />
                    </td>
                    <td className="actions">
                      <RowActions
                        onSell={() => onInlineSell(lot)}
                        onEdit={() => onInlineEdit(lot)}
                        onDelete={() => onDelete(lot.id)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ModalMetric({ label, value }) {
  return (
    <div className="modal-metric">
      <span className="summary-label">{label}</span>
      <div className="modal-metric-value">{value}</div>
    </div>
  );
}
