import { useState, useEffect, useCallback } from 'react';
import {
  Card, CardHeader, Table, Button, Modal, Field,
  Input, Select, SearchBar, ConfirmDialog, Pagination, Badge,
} from '../../components/ui';
import { usePagination } from '../../hooks';
import { downloadCSV } from '../../utils';
import { pagosService, proveedoresService } from '../../services/api';
import styles from './PagosPage.module.css';

const EMPTY = {
  nro: '', proveedor: '', monto: '', moneda: 'USD',
  metodo: 'Transferencia', fechaPago: '', estado: 'Pendiente', concepto: '',
};

const METODOS  = ['Transferencia', 'Cheque', 'Efectivo', 'Tarjeta'];
const ESTADOS  = ['Pendiente', 'Pagado', 'Anulado'];
const MONEDAS  = [{ value: 'USD', label: '$ Dólares (USD)' }];

const SIMBOLO = { USD: '$' };

const ESTADO_COLOR = { Pagado: 'success', Pendiente: 'warning', Anulado: 'danger' };

export default function PagosPage() {
  const [data,         setData]         = useState([]);
  const [proveedores,  setProveedores]  = useState([]);
  const [resumen,      setResumen]      = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [saving,       setSaving]       = useState(false);
  const [error,        setError]        = useState('');
  const [apiError,     setApiError]     = useState('');
  const [query,        setQuery]        = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [modalOpen,    setModalOpen]    = useState(false);
  const [editing,      setEditing]      = useState(null);
  const [form,         setForm]         = useState(EMPTY);
  const [formErrors,   setFormErrors]   = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [verDetalle,   setVerDetalle]   = useState(null);

  // ── Cargar datos ───────────────────────────────────────────
  const fetchPagos = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { limit: 100 };
      if (query)        params.q      = query;
      if (filtroEstado) params.estado = filtroEstado;
      const [pagRes, resRes] = await Promise.all([
        pagosService.getAll(params),
        pagosService.getResumen(),
      ]);
      setData(pagRes.data || []);
      setResumen(resRes.data || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [query, filtroEstado]);

  useEffect(() => { fetchPagos(); }, [fetchPagos]);

  // Cargar proveedores para el select
  useEffect(() => {
    proveedoresService.getAll({ limit: 200 })
      .then(res => setProveedores(res.data || []))
      .catch(() => {});
  }, []);

  const { page, total, paginated, goTo } = usePagination(data, 8);

  // ── Formulario ─────────────────────────────────────────────
  const openAdd = () => {
    setEditing(null);
    // Generar número de pago sugerido
    const next = data.length + 1;
    setForm({ ...EMPTY, nro: `PAG-${String(next).padStart(3, '0')}`, fechaPago: hoy() });
    setFormErrors({});
    setApiError('');
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      nro:       row.nro       ?? '',
      proveedor: row.proveedor?._id ?? row.proveedor ?? '',
      monto:     row.monto     ?? '',
      moneda:    row.moneda    ?? 'USD',
      metodo:    row.metodo    ?? 'Transferencia',
      fechaPago: row.fechaPago ? row.fechaPago.slice(0, 10) : '',
      estado:    row.estado    ?? 'Pendiente',
      concepto:  row.concepto  ?? '',
    });
    setFormErrors({});
    setApiError('');
    setModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value }));
    if (formErrors[name]) setFormErrors(p => ({ ...p, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.nro)       errs.nro       = 'Requerido';
    if (!form.proveedor) errs.proveedor = 'Requerido';
    if (!form.monto || Number(form.monto) <= 0) errs.monto = 'Debe ser mayor a 0';
    if (!form.fechaPago) errs.fechaPago = 'Requerido';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    setApiError('');
    const payload = { ...form, monto: Number(form.monto) };
    try {
      if (editing) {
        await pagosService.update(editing._id, payload);
      } else {
        await pagosService.create(payload);
      }
      setModalOpen(false);
      fetchPagos();
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await pagosService.delete(deleteTarget._id);
      setDeleteTarget(null);
      fetchPagos();
    } catch (err) {
      setApiError(err.message);
      setDeleteTarget(null);
    }
  };

  // Cambio rápido de estado desde la tabla
  const cambiarEstado = async (pago, nuevoEstado) => {
    try {
      await pagosService.update(pago._id, { estado: nuevoEstado });
      fetchPagos();
    } catch (err) {
      setError(err.message);
    }
  };

  // ── Columnas ───────────────────────────────────────────────
  const COLUMNS = [
    { key: 'nro', label: 'N° Pago' },
    {
      key: 'proveedor', label: 'Proveedor',
      render: (v) => v?.nombre ?? '—',
    },
    {
      key: 'monto', label: 'Monto',
      render: (v, row) => `${SIMBOLO[row.moneda] ?? '$'} ${Number(v).toLocaleString('es-EC', { minimumFractionDigits: 2 })}`,
    },
    { key: 'metodo',   label: 'Método' },
    {
      key: 'fechaPago', label: 'Fecha',
      render: (v) => v ? new Date(v).toLocaleDateString('es-EC') : '—',
    },
    {
      key: 'estado', label: 'Estado',
      render: (v, row) => (
        <div className={styles.estadoCell}>
          <Badge color={ESTADO_COLOR[v] ?? 'neutral'}>{v}</Badge>
          {/* Botón rápido marcar como Pagado */}
          {v === 'Pendiente' && (
            <button
              className={styles.quickBtn}
              title="Marcar como Pagado"
              onClick={(e) => { e.stopPropagation(); cambiarEstado(row, 'Pagado'); }}
            >
              ✓
            </button>
          )}
        </div>
      ),
    },
  ];

  // ── Stats del resumen ──────────────────────────────────────
  const totalPagado    = resumen?.totales?.find(t => t._id === 'Pagado')?.total    ?? 0;
  const totalPendiente = resumen?.totales?.find(t => t._id === 'Pendiente')?.total ?? 0;
  const countPagado    = resumen?.totales?.find(t => t._id === 'Pagado')?.count    ?? 0;
  const countPendiente = resumen?.totales?.find(t => t._id === 'Pendiente')?.count ?? 0;

  return (
    <div className={styles.page}>

      {/* Resumen financiero */}
      <div className={styles.statsRow}>
        <div className={`${styles.statCard} ${styles.statSuccess}`}>
          <span className={styles.statNum}>$ {totalPagado.toLocaleString('es-EC', { minimumFractionDigits: 2 })}</span>
          <span className={styles.statLabel}>Total Pagado ({countPagado} pagos)</span>
        </div>
        <div className={`${styles.statCard} ${styles.statWarning}`}>
          <span className={styles.statNum}>$ {totalPendiente.toLocaleString('es-EC', { minimumFractionDigits: 2 })}</span>
          <span className={styles.statLabel}>Por Cobrar ({countPendiente} pendientes)</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statNum}>{data.length}</span>
          <span className={styles.statLabel}>Total Registros</span>
        </div>
      </div>

      <Card>
        <CardHeader
          action={
            <div className={styles.headerActions}>
              <SearchBar value={query} onChange={setQuery} placeholder="Buscar pagos..." />
              {/* Filtro por estado */}
              <select
                className={styles.filtroSelect}
                value={filtroEstado}
                onChange={e => { setFiltroEstado(e.target.value); goTo(1); }}
              >
                <option value="">Todos los estados</option>
                {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
              </select>
              <Button variant="ghost" size="sm" icon={<ExportIcon />}
                onClick={() => downloadCSV(data, 'pagos.csv')}>
                Exportar
              </Button>
              <Button variant="accent" size="sm" icon={<AddIcon />} onClick={openAdd}>
                Agregar
              </Button>
            </div>
          }
        >
          Pagos <span className={styles.count}>({data.length})</span>
        </CardHeader>

        {error && <div className={styles.errorBanner}>⚠️ {error}</div>}

        {loading ? (
          <div className={styles.loading}>Cargando pagos...</div>
        ) : (
          <Table
            columns={COLUMNS}
            data={paginated}
            onEdit={openEdit}
            onDelete={setDeleteTarget}
            onRowClick={(row) => setVerDetalle(row)}
          />
        )}

        <Pagination page={page} total={total} onPage={goTo} />
      </Card>

      {/* ── Modal Agregar / Editar ── */}
      <Modal
        open={modalOpen}
        title={editing ? 'Editar Pago' : 'Registrar Pago'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Registrar'}
            </Button>
          </>
        }
      >
        {apiError && <div className={styles.apiError}>⚠️ {apiError}</div>}

        <div className={styles.formGrid}>
          {/* N° Pago */}
          <Field label="N° Pago" required error={formErrors.nro}>
            <Input name="nro" value={form.nro} onChange={handleChange}
              placeholder="PAG-001" error={formErrors.nro} disabled={!!editing} />
          </Field>

          {/* Fecha */}
          <Field label="Fecha de Pago" required error={formErrors.fechaPago}>
            <Input type="date" name="fechaPago" value={form.fechaPago}
              onChange={handleChange} error={formErrors.fechaPago} />
          </Field>

          {/* Proveedor — fila completa */}
          <Field label="Proveedor" required error={formErrors.proveedor} className={styles.fullWidth}>
            <Select name="proveedor" value={form.proveedor}
              onChange={handleChange} error={formErrors.proveedor}>
              <option value="">Seleccionar proveedor...</option>
              {proveedores.map(p => (
                <option key={p._id} value={p._id}>{p.nombre} — {p.ruc}</option>
              ))}
            </Select>
          </Field>

          {/* Monto */}
          <Field label="Monto" required error={formErrors.monto}>
            <Input type="number" name="monto" value={form.monto}
              onChange={handleChange} placeholder="0.00" step="0.01"
              error={formErrors.monto} />
          </Field>

          {/* Moneda */}
          <Field label="Moneda">
            <Select name="moneda" value={form.moneda} onChange={handleChange}>
              {MONEDAS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </Select>
          </Field>

          {/* Método */}
          <Field label="Método de Pago">
            <Select name="metodo" value={form.metodo} onChange={handleChange}>
              {METODOS.map(m => <option key={m} value={m}>{m}</option>)}
            </Select>
          </Field>

          {/* Estado */}
          <Field label="Estado">
            <Select name="estado" value={form.estado} onChange={handleChange}>
              {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
            </Select>
          </Field>

          {/* Concepto — fila completa */}
          <Field label="Concepto / Descripción" className={styles.fullWidth}>
            <Input name="concepto" value={form.concepto} onChange={handleChange}
              placeholder="Detalle del pago..." />
          </Field>
        </div>
      </Modal>

      {/* ── Modal Detalle ── */}
      <Modal
        open={!!verDetalle}
        title="Detalle del Pago"
        onClose={() => setVerDetalle(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setVerDetalle(null)}>Cerrar</Button>
            <Button variant="primary" onClick={() => { openEdit(verDetalle); setVerDetalle(null); }}>
              Editar
            </Button>
          </>
        }
      >
        {verDetalle && (
          <div className={styles.detalleGrid}>
            <DetalleItem label="N° Pago"    value={verDetalle.nro} />
            <DetalleItem label="Estado"     value={
              <Badge color={ESTADO_COLOR[verDetalle.estado] ?? 'neutral'}>{verDetalle.estado}</Badge>
            } />
            <DetalleItem label="Proveedor"  value={verDetalle.proveedor?.nombre ?? '—'} />
            <DetalleItem label="RUC"        value={verDetalle.proveedor?.ruc ?? '—'} />
            <DetalleItem label="Monto"      value={`${SIMBOLO[verDetalle.moneda] ?? '$'} ${Number(verDetalle.monto).toLocaleString('es-EC', { minimumFractionDigits: 2 })}`} />
            <DetalleItem label="Moneda"     value={verDetalle.moneda} />
            <DetalleItem label="Método"     value={verDetalle.metodo} />
            <DetalleItem label="Fecha Pago" value={verDetalle.fechaPago ? new Date(verDetalle.fechaPago).toLocaleDateString('es-EC') : '—'} />
            <DetalleItem label="Registrado por" value={verDetalle.registradoPor?.nombre ?? '—'} />
            <DetalleItem label="Fecha registro" value={verDetalle.createdAt ? new Date(verDetalle.createdAt).toLocaleDateString('es-EC') : '—'} />
            {verDetalle.concepto && (
              <DetalleItem label="Concepto" value={verDetalle.concepto} className={styles.fullWidth} />
            )}
          </div>
        )}
      </Modal>

      {/* ── Confirmar eliminación ── */}
      <ConfirmDialog
        open={!!deleteTarget}
        message={`¿Eliminar el pago "${deleteTarget?.nro}"? Esta acción no se puede deshacer.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DetalleItem({ label, value, className = '' }) {
  return (
    <div className={`${styles.detalleItem} ${className}`}>
      <span className={styles.detalleLabel}>{label}</span>
      <span className={styles.detalleValue}>{value}</span>
    </div>
  );
}

function hoy() {
  return new Date().toISOString().slice(0, 10);
}

function AddIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="16"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" /></svg>;
}
function ExportIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="16"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" /></svg>;
}
