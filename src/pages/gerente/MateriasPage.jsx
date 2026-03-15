import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/useAuth';
import { ROLES } from '../../context/roles';
import {
  Card, CardHeader, Table, Button, Modal, Field,
  Input, Select, SearchBar, ConfirmDialog, Pagination, Badge,
} from '../../components/ui';
import { usePagination } from '../../hooks';
import { downloadCSV } from '../../utils';
import { materiasService, proveedoresService } from '../../services/api';
import styles from './MateriasPage.module.css';

const UNIDADES = [
  { value: 'kg',      label: 'Kilogramo (kg)' },
  { value: 'lt',      label: 'Litro (lt)' },
  { value: 'mt',      label: 'Metro (mt)' },
  { value: 'plancha', label: 'Plancha' },
  { value: 'unidad',  label: 'Unidad' },
  { value: 'caja',    label: 'Caja' },
  { value: 'rollo',   label: 'Rollo' },
  { value: 'galón',   label: 'Galón' },
];

const CLASIFICACIONES = [
  { value: 'A', label: 'A — Alta rotación / crítica' },
  { value: 'B', label: 'B — Rotación media' },
  { value: 'C', label: 'C — Baja rotación' },
];

const EMPTY = {
  codigo: '', nombre: '', descripcion: '', unidad: '',
  stock: '', stockMinimo: '', precio: '', clasificacion: 'C', proveedor: '',
};

const COLUMNS = [
  { key: 'codigo', label: 'Código' },
  { key: 'nombre', label: 'Nombre' },
  { key: 'unidad', label: 'Unidad' },
  {
    key: 'stock', label: 'Stock',
    render: (v, row) => {
      const bajo = row.stockMinimo && v <= row.stockMinimo;
      const sin  = v <= 0;
      return (
        <span className={sin ? styles.stockSin : bajo ? styles.stockBajo : styles.stockOk}>
          {v} {sin ? '⚠ Sin stock' : bajo ? '▼ Bajo' : ''}
        </span>
      );
    },
  },
  { key: 'precio', label: 'Precio', render: (v) => `$ ${Number(v).toFixed(2)}` },
  {
    key: 'clasificacion', label: 'Clase',
    render: (v) => (
      <Badge color={v === 'A' ? 'danger' : v === 'B' ? 'warning' : 'neutral'}>
        {v}
      </Badge>
    ),
  },
  {
    key: 'proveedor', label: 'Proveedor',
    render: (v) => v?.nombre ?? '—',
  },
];

export default function MateriasPage() {
  const { user } = useAuth();
  const esGerente = user?.rol === ROLES.GERENTE;

  const [data,       setData]       = useState([]);
  const [proveedores,setProveedores]= useState([]);
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [error,      setError]      = useState('');
  const [query,      setQuery]      = useState('');
  const [modalOpen,  setModalOpen]  = useState(false);
  const [editing,    setEditing]    = useState(null);
  const [form,       setForm]       = useState(EMPTY);
  const [formErrors, setFormErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [apiError,   setApiError]   = useState('');

  // ── Cargar datos ───────────────────────────────────────────
  const fetchMaterias = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await materiasService.getAll({ q: query, limit: 100 });
      setData(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    fetchMaterias();
  }, [fetchMaterias]);

  // Cargar proveedores para el select del formulario
  useEffect(() => {
    proveedoresService.getAll({ limit: 200 })
      .then(res => setProveedores(res.data || []))
      .catch(() => {});
  }, []);

  // ── Paginación local ───────────────────────────────────────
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
      codigo:        row.codigo        ?? '',
      nombre:        row.nombre        ?? '',
      descripcion:   row.descripcion   ?? '',
      unidad:        row.unidad        ?? '',
      stock:         row.stock         ?? '',
      stockMinimo:   row.stockMinimo   ?? '',
      precio:        row.precio        ?? '',
      clasificacion: row.clasificacion ?? 'C',
      proveedor:     row.proveedor?._id ?? row.proveedor ?? '',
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
    if (!form.codigo)  errs.codigo  = 'Requerido';
    if (!form.nombre)  errs.nombre  = 'Requerido';
    if (!form.unidad)  errs.unidad  = 'Requerido';
    if (form.stock === '' || form.stock === undefined) errs.stock = 'Requerido';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    setApiError('');

    const payload = {
      ...form,
      stock:       Number(form.stock),
      stockMinimo: Number(form.stockMinimo) || 0,
      precio:      Number(form.precio)      || 0,
      proveedor:   form.proveedor || undefined,
    };

    try {
      if (editing) {
        await materiasService.update(editing._id, payload);
      } else {
        await materiasService.create(payload);
      }
      setModalOpen(false);
      fetchMaterias();
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await materiasService.delete(deleteTarget._id);
      setDeleteTarget(null);
      fetchMaterias();
    } catch (err) {
      setApiError(err.message);
      setDeleteTarget(null);
    }
  };

  return (
    <div className={styles.page}>
      <Card>
        <CardHeader
          action={
            <div className={styles.headerActions}>
              <SearchBar
                value={query}
                onChange={setQuery}
                placeholder="Buscar materias primas..."
              />
              <Button
                variant="ghost"
                size="sm"
                icon={<ExportIcon />}
                onClick={() => downloadCSV(data, 'materias.csv')}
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
          Materias Primas{' '}
          <span className={styles.count}>({data.length})</span>
        </CardHeader>

        {/* Error de carga */}
        {error && <div className={styles.errorBanner}>⚠️ {error}</div>}

        {/* Tabla */}
        {loading ? (
          <div className={styles.loading}>Cargando materias...</div>
        ) : (
          <Table
            columns={COLUMNS}
            data={paginated}
            onEdit={(esGerente || user?.rol === ROLES.JEFE_ABASTECIMIENTO) ? openEdit : null}
            onDelete={esGerente ? setDeleteTarget : null}
          />
        )}

        <Pagination page={page} total={total} onPage={goTo} />
      </Card>

      {/* ── Modal Agregar / Editar ── */}
      <Modal
        open={modalOpen}
        title={editing ? 'Editar Materia Prima' : 'Agregar Materia Prima'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Agregar'}
            </Button>
          </>
        }
      >
        {apiError && <div className={styles.apiError}>⚠️ {apiError}</div>}

        <div className={styles.formGrid}>
          {/* Código */}
          <Field label="Código" required error={formErrors.codigo}>
            <Input
              name="codigo"
              value={form.codigo}
              onChange={handleChange}
              placeholder="MP-010"
              error={formErrors.codigo}
              disabled={!!editing} // el código no se edita
            />
          </Field>

          {/* Nombre */}
          <Field label="Nombre" required error={formErrors.nombre}>
            <Input
              name="nombre"
              value={form.nombre}
              onChange={handleChange}
              placeholder="Nombre de la materia"
              error={formErrors.nombre}
            />
          </Field>

          {/* Descripción — ocupa todo el ancho */}
          <Field label="Descripción" className={styles.fullWidth}>
            <Input
              name="descripcion"
              value={form.descripcion}
              onChange={handleChange}
              placeholder="Descripción opcional..."
            />
          </Field>

          {/* Unidad */}
          <Field label="Unidad de Medida" required error={formErrors.unidad}>
            <Select
              name="unidad"
              value={form.unidad}
              onChange={handleChange}
              error={formErrors.unidad}
            >
              <option value="">Seleccionar...</option>
              {UNIDADES.map(u => (
                <option key={u.value} value={u.value}>{u.label}</option>
              ))}
            </Select>
          </Field>

          {/* Clasificación */}
          <Field label="Clasificación ABC">
            <Select name="clasificacion" value={form.clasificacion} onChange={handleChange}>
              {CLASIFICACIONES.map(c => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </Select>
          </Field>

          {/* Stock */}
          <Field label="Stock Actual" required error={formErrors.stock}>
            <Input
              type="number"
              name="stock"
              value={form.stock}
              onChange={handleChange}
              placeholder="0"
              error={formErrors.stock}
            />
          </Field>

          {/* Stock mínimo */}
          <Field label="Stock Mínimo">
            <Input
              type="number"
              name="stockMinimo"
              value={form.stockMinimo}
              onChange={handleChange}
              placeholder="0"
            />
          </Field>

          {/* Precio */}
          <Field label="Precio Unitario ($)">
            <Input
              type="number"
              name="precio"
              value={form.precio}
              onChange={handleChange}
              placeholder="0.00"
              step="0.01"
            />
          </Field>

          {/* Proveedor */}
          <Field label="Proveedor">
            <Select name="proveedor" value={form.proveedor} onChange={handleChange}>
              <option value="">Sin proveedor asignado</option>
              {proveedores.map(p => (
                <option key={p._id} value={p._id}>{p.nombre}</option>
              ))}
            </Select>
          </Field>
        </div>
      </Modal>

      {/* ── Confirmar eliminación ── */}
      <ConfirmDialog
        open={!!deleteTarget}
        message={`¿Eliminar la materia "${deleteTarget?.nombre}"? Esta acción no se puede deshacer.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function AddIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="16"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" /></svg>;
}
function ExportIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="16"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" /></svg>;
}
