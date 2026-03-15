import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/useAuth';
import { ROLES } from '../../context/roles';
import {
  Card, CardHeader, Table, Button, Modal, Field,
  Input, Select, SearchBar, ConfirmDialog, Pagination, Badge,
} from '../../components/ui';
import { usePagination } from '../../hooks';
import { downloadCSV } from '../../utils';
import { proveedoresService } from '../../services/api';
import styles from './ProveedoresPage.module.css';

const EMPTY = {
  ruc: '', nombre: '', contacto: '', telefono: '',
  correo: '', direccion: '', ciudad: '', pais: 'Ecuador',
  notas: '', activo: 'activo',
};

const COLUMNS = [
  { key: 'ruc',      label: 'RUC' },
  { key: 'nombre',   label: 'Razón Social' },
  { key: 'contacto', label: 'Contacto' },
  { key: 'telefono', label: 'Teléfono' },
  { key: 'correo',   label: 'Correo' },
  { key: 'ciudad',   label: 'Ciudad' },
  {
    key: 'activo', label: 'Estado',
    render: (v) => (
      <Badge color={v ? 'success' : 'neutral'}>
        {v ? 'Activo' : 'Inactivo'}
      </Badge>
    ),
  },
];

export default function ProveedoresPage() {
  const { user } = useAuth();
  const esGerente = user?.rol === ROLES.GERENTE;

  const [data,       setData]       = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [error,      setError]      = useState('');
  const [apiError,   setApiError]   = useState('');
  const [query,      setQuery]      = useState('');
  const [modalOpen,  setModalOpen]  = useState(false);
  const [editing,    setEditing]    = useState(null);
  const [form,       setForm]       = useState(EMPTY);
  const [formErrors, setFormErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [verDetalle, setVerDetalle] = useState(null);

  // ── Cargar proveedores ─────────────────────────────────────
  const fetchProveedores = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await proveedoresService.getAll({ q: query, limit: 100 });
      setData(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    fetchProveedores();
  }, [fetchProveedores]);

  const { page, total, paginated, goTo } = usePagination(data, 8);

  // ── Formulario ─────────────────────────────────────────────
  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY);
    setFormErrors({});
    setApiError('');
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      ruc:       row.ruc       ?? '',
      nombre:    row.nombre    ?? '',
      contacto:  row.contacto  ?? '',
      telefono:  row.telefono  ?? '',
      correo:    row.correo    ?? '',
      direccion: row.direccion ?? '',
      ciudad:    row.ciudad    ?? '',
      pais:      row.pais      ?? 'Ecuador',
      notas:     row.notas     ?? '',
      activo:    row.activo !== false ? 'activo' : 'inactivo',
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
    if (!form.ruc)      errs.ruc      = 'Requerido';
    else if (!/^\d{11}$/.test(form.ruc)) errs.ruc = 'Debe tener 11 dígitos';
    if (!form.nombre)   errs.nombre   = 'Requerido';
    if (!form.contacto) errs.contacto = 'Requerido';
    if (form.correo && !/^\S+@\S+\.\S+$/.test(form.correo)) errs.correo = 'Correo inválido';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    setApiError('');
    const payload = { ...form, activo: form.activo === 'activo' };
    try {
      if (editing) {
        await proveedoresService.update(editing._id, payload);
      } else {
        await proveedoresService.create(payload);
      }
      setModalOpen(false);
      fetchProveedores();
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await proveedoresService.delete(deleteTarget._id);
      setDeleteTarget(null);
      fetchProveedores();
    } catch (err) {
      setApiError(err.message);
      setDeleteTarget(null);
    }
  };

  // Stats rápidas
  const totalActivos   = data.filter(p => p.activo !== false).length;
  const totalInactivos = data.length - totalActivos;

  return (
    <div className={styles.page}>

      {/* Tarjetas de resumen */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <span className={styles.statNum}>{data.length}</span>
          <span className={styles.statLabel}>Total proveedores</span>
        </div>
        <div className={`${styles.statCard} ${styles.statSuccess}`}>
          <span className={styles.statNum}>{totalActivos}</span>
          <span className={styles.statLabel}>Activos</span>
        </div>
        <div className={`${styles.statCard} ${styles.statNeutral}`}>
          <span className={styles.statNum}>{totalInactivos}</span>
          <span className={styles.statLabel}>Inactivos</span>
        </div>
      </div>

      <Card>
        <CardHeader
          action={
            <div className={styles.headerActions}>
              <SearchBar
                value={query}
                onChange={setQuery}
                placeholder="Buscar por nombre, RUC, ciudad..."
              />
              <Button
                variant="ghost" size="sm" icon={<ExportIcon />}
                onClick={() => downloadCSV(data, 'proveedores.csv')}
              >
                Exportar
              </Button>
              {(esGerente || user?.rol === ROLES.JEFE_ABASTECIMIENTO) && (
                <Button variant="accent" size="sm" icon={<AddIcon />} onClick={openAdd}>
                  Agregar
                </Button>
              )}
            </div>
          }
        >
          Proveedores <span className={styles.count}>({data.length})</span>
        </CardHeader>

        {error && <div className={styles.errorBanner}>⚠️ {error}</div>}

        {loading ? (
          <div className={styles.loading}>Cargando proveedores...</div>
        ) : (
          <Table
            columns={COLUMNS}
            data={paginated}
            onEdit={(esGerente || user?.rol === ROLES.JEFE_ABASTECIMIENTO) ? openEdit : null}
            onDelete={esGerente ? setDeleteTarget : null}
            // Fila clickeable para ver detalle
            onRowClick={(row) => setVerDetalle(row)}
          />
        )}

        <Pagination page={page} total={total} onPage={goTo} />
      </Card>

      {/* ── Modal Agregar / Editar ── */}
      <Modal
        open={modalOpen}
        title={editing ? 'Editar Proveedor' : 'Agregar Proveedor'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Agregar'}
            </Button>
          </>
        }
      >
        {apiError && <div className={styles.apiError}>⚠️ {apiError}</div>}

        <div className={styles.formGrid}>
          {/* RUC */}
          <Field label="RUC" required error={formErrors.ruc}>
            <Input
              name="ruc"
              value={form.ruc}
              onChange={handleChange}
              placeholder="20512345678"
              maxLength={11}
              error={formErrors.ruc}
              disabled={!!editing}
            />
          </Field>

          {/* Estado */}
          <Field label="Estado">
            <Select name="activo" value={form.activo} onChange={handleChange}>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
            </Select>
          </Field>

          {/* Razón Social — fila completa */}
          <Field label="Razón Social" required error={formErrors.nombre} className={styles.fullWidth}>
            <Input
              name="nombre"
              value={form.nombre}
              onChange={handleChange}
              placeholder="Empresa S.A.C."
              error={formErrors.nombre}
            />
          </Field>

          {/* Contacto */}
          <Field label="Nombre de Contacto" required error={formErrors.contacto}>
            <Input
              name="contacto"
              value={form.contacto}
              onChange={handleChange}
              placeholder="Juan Pérez"
              error={formErrors.contacto}
            />
          </Field>

          {/* Teléfono */}
          <Field label="Teléfono">
            <Input
              name="telefono"
              value={form.telefono}
              onChange={handleChange}
              placeholder="999-123-456"
            />
          </Field>

          {/* Correo */}
          <Field label="Correo Electrónico" error={formErrors.correo}>
            <Input
              type="email"
              name="correo"
              value={form.correo}
              onChange={handleChange}
              placeholder="contacto@empresa.com"
              error={formErrors.correo}
            />
          </Field>

          {/* Ciudad */}
          <Field label="Ciudad">
            <Input
              name="ciudad"
              value={form.ciudad}
              onChange={handleChange}
              placeholder="Quito"
            />
          </Field>

          {/* País */}
          <Field label="País">
            <Input
              name="pais"
              value={form.pais}
              onChange={handleChange}
              placeholder="Ecuador"
            />
          </Field>

          {/* Dirección — fila completa */}
          <Field label="Dirección" className={styles.fullWidth}>
            <Input
              name="direccion"
              value={form.direccion}
              onChange={handleChange}
              placeholder="Av. Industrial 342, Callao"
            />
          </Field>

          {/* Notas — fila completa */}
          <Field label="Notas" className={styles.fullWidth}>
            <Input
              name="notas"
              value={form.notas}
              onChange={handleChange}
              placeholder="Observaciones adicionales..."
            />
          </Field>
        </div>
      </Modal>

      {/* ── Modal Detalle (ver info completa) ── */}
      <Modal
        open={!!verDetalle}
        title="Detalle del Proveedor"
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
            <DetalleItem label="RUC"           value={verDetalle.ruc} />
            <DetalleItem label="Razón Social"  value={verDetalle.nombre} />
            <DetalleItem label="Contacto"      value={verDetalle.contacto} />
            <DetalleItem label="Teléfono"      value={verDetalle.telefono || '—'} />
            <DetalleItem label="Correo"        value={verDetalle.correo || '—'} />
            <DetalleItem label="Ciudad"        value={verDetalle.ciudad || '—'} />
            <DetalleItem label="País"          value={verDetalle.pais || '—'} />
            <DetalleItem label="Dirección"     value={verDetalle.direccion || '—'} className={styles.fullWidth} />
            <DetalleItem label="Estado"        value={verDetalle.activo !== false ? 'Activo' : 'Inactivo'} />
            <DetalleItem
              label="Registrado"
              value={verDetalle.createdAt ? new Date(verDetalle.createdAt).toLocaleDateString('es-EC') : '—'}
            />
            {verDetalle.notas && (
              <DetalleItem label="Notas" value={verDetalle.notas} className={styles.fullWidth} />
            )}
          </div>
        )}
      </Modal>

      {/* ── Confirmar eliminación ── */}
      <ConfirmDialog
        open={!!deleteTarget}
        message={`¿Eliminar al proveedor "${deleteTarget?.nombre}"? Esta acción no se puede deshacer.`}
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

function AddIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="16"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" /></svg>;
}
function ExportIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="16"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" /></svg>;
}
