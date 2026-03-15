import styles from './UI.module.css';
import { classNames } from '../../utils';

// ── Button ────────────────────────────────────────────────
export function Button({
  children, variant = 'primary', size = 'md',
  icon, loading, className, ...props
}) {
  return (
    <button
      className={classNames(styles.btn, styles[variant], styles[`size-${size}`], className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <span className={styles.spinner} /> : icon && <span className={styles.btnIcon}>{icon}</span>}
      {children}
    </button>
  );
}

// ── Badge ─────────────────────────────────────────────────
export function Badge({ children, color = 'primary' }) {
  return <span className={classNames(styles.badge, styles[`badge-${color}`])}>{children}</span>;
}

// ── Card ──────────────────────────────────────────────────
export function Card({ children, className, ...props }) {
  return <div className={classNames(styles.card, className)} {...props}>{children}</div>;
}

export function CardHeader({ children, action }) {
  return (
    <div className={styles.cardHeader}>
      <div>{children}</div>
      {action && <div>{action}</div>}
    </div>
  );
}

// ── Stat Card ─────────────────────────────────────────────
export function StatCard({ label, value, icon, color = 'primary', trend }) {
  return (
    <div className={classNames(styles.statCard, styles[`stat-${color}`])}>
      <div className={styles.statIcon}>{icon}</div>
      <div className={styles.statBody}>
        <span className={styles.statLabel}>{label}</span>
        <span className={styles.statValue}>{value}</span>
        {trend && <span className={styles.statTrend}>{trend}</span>}
      </div>
    </div>
  );
}

// ── Table ─────────────────────────────────────────────────
export function Table({ columns, data, onEdit, onDelete, onView, loading }) {
  if (loading) return <div className={styles.loadingTable}><span className={styles.spinner} /> Cargando...</div>;
  if (!data.length) return <div className={styles.emptyTable}>No se encontraron registros.</div>;

  return (
    <div className={styles.tableWrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} className={styles.th}>{col.label}</th>
            ))}
            {(onView || onEdit || onDelete) && <th className={styles.th}>Acciones</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={row.id ?? row._id ?? i} className={styles.tr}>
              {columns.map((col) => (
                <td key={col.key} className={styles.td}>
                  {col.render ? col.render(row[col.key], row) : row[col.key] ?? '—'}
                </td>
              ))}
              {(onView || onEdit || onDelete) && (
                <td className={classNames(styles.td, styles.tdActions)}>
                  {onView && (
                    <button className={classNames(styles.actionBtn, styles.view)} onClick={() => onView(row)} title="Ver detalle">
                      <ViewIcon />
                    </button>
                  )}
                  {onEdit && (
                    <button className={styles.actionBtn} onClick={() => onEdit(row)} title="Editar">
                      <EditIcon />
                    </button>
                  )}
                  {onDelete && (
                    <button className={classNames(styles.actionBtn, styles.danger)} onClick={() => onDelete(row)} title="Eliminar">
                      <DeleteIcon />
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Pagination ────────────────────────────────────────────
export function Pagination({ page, total, onPage }) {
  if (total <= 1) return null;
  return (
    <div className={styles.pagination}>
      <button className={styles.pageBtn} onClick={() => onPage(page - 1)} disabled={page === 1}>‹</button>
      {Array.from({ length: total }, (_, i) => i + 1).map((p) => (
        <button
          key={p}
          className={classNames(styles.pageBtn, p === page && styles.pageActive)}
          onClick={() => onPage(p)}
        >{p}</button>
      ))}
      <button className={styles.pageBtn} onClick={() => onPage(page + 1)} disabled={page === total}>›</button>
    </div>
  );
}

// ── Modal ─────────────────────────────────────────────────
export function Modal({ open, title, onClose, children, footer }) {
  if (!open) return null;
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>{title}</h3>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>
        <div className={styles.modalBody}>{children}</div>
        {footer && <div className={styles.modalFooter}>{footer}</div>}
      </div>
    </div>
  );
}

// ── Form Field ────────────────────────────────────────────
export function Field({ label, error, children, required }) {
  return (
    <div className={styles.field}>
      {label && (
        <label className={styles.fieldLabel}>
          {label}{required && <span className={styles.required}>*</span>}
        </label>
      )}
      {children}
      {error && <span className={styles.fieldError}>{error}</span>}
    </div>
  );
}

export function Input({ error, ...props }) {
  return <input className={classNames(styles.input, error && styles.inputError)} {...props} />;
}

export function Select({ error, children, ...props }) {
  return (
    <select className={classNames(styles.select, error && styles.inputError)} {...props}>
      {children}
    </select>
  );
}

// ── Search Bar ────────────────────────────────────────────
export function SearchBar({ value, onChange, placeholder = 'Buscar...' }) {
  return (
    <div className={styles.searchWrapper}>
      <span className={styles.searchIcon}>
        <svg viewBox="0 0 20 20" fill="currentColor" width="16">
          <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" />
        </svg>
      </span>
      <input
        className={styles.searchInput}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

// ── Confirm Dialog ────────────────────────────────────────
export function ConfirmDialog({ open, message, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div className={styles.confirm} onClick={(e) => e.stopPropagation()}>
        <div className={styles.confirmIcon}>
          <svg viewBox="0 0 24 24" fill="currentColor" width="28">
            <path d="M12 2a10 10 0 110 20A10 10 0 0112 2zm0 13a1 1 0 100 2 1 1 0 000-2zm0-8a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" />
          </svg>
        </div>
        <p className={styles.confirmMsg}>{message}</p>
        <div className={styles.confirmActions}>
          <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
          <Button variant="danger" onClick={onConfirm}>Eliminar</Button>
        </div>
      </div>
    </div>
  );
}

// ── Icons ─────────────────────────────────────────────────
function EditIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="15"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" /></svg>;
}
function DeleteIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="15"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" /></svg>;
}
function ViewIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="15"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"/></svg>;
}
