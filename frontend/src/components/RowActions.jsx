function IconEdit() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 20h4l10.5-10.5a1.4 1.4 0 0 0 0-2L15.5 4.5a1.4 1.4 0 0 0-2 0L3 15v4z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M13.5 6.5l4 4" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

function IconSell() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3v12M8 11l4 4 4-4M5 21h14"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconDelete() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 7h16M9 7V5h6v2M7 7l1 12h8l1-12"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function RowActions({ onEdit, onSell, onDelete }) {
  return (
    <div className="row-actions">
      <button
        type="button"
        className="icon-btn icon-btn-sell"
        onClick={onSell}
        aria-label="Vender"
        title="Vender"
      >
        <IconSell />
      </button>
      <button
        type="button"
        className="icon-btn icon-btn-edit"
        onClick={onEdit}
        aria-label="Editar"
        title="Editar"
      >
        <IconEdit />
      </button>
      <button
        type="button"
        className="icon-btn icon-btn-delete"
        onClick={onDelete}
        aria-label="Eliminar"
        title="Eliminar"
      >
        <IconDelete />
      </button>
    </div>
  );
}
