import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/useAuth';
import { ROLES } from '../../context/roles';
import {
  Card, CardHeader, Table, Button, Modal, Field,
  Input, Select, SearchBar, ConfirmDialog, Pagination, Badge,
} from '../../components/ui';
import { usePagination } from '../../hooks';
import { downloadCSV } from '../../utils';
import { reportesService } from '../../services/api';
import styles from './ReportesPage.module.css';

// Decodifica nombres con caracteres especiales
const decodeNombre = (nombre) => {
  if (!nombre) return '';
  try {
    // Intento 1: latin1 → utf8 (encoding roto de multer)
    const decoded = decodeURIComponent(escape(nombre));
    return decoded;
  } catch {
    try {
      // Intento 2: URI decode directo
      return decodeURIComponent(nombre);
    } catch {
      return nombre;
    }
  }
};

// Construir URL del archivo
const getArchivoUrl = (path) => {
  const base = import.meta.env.VITE_API_URL?.replace('/api', '') ?? 'http://localhost:5000';
  return `${base}/uploads/${path}`;
};

const TIPOS   = ['Inventario', 'Compras', 'Producción', 'Pagos', 'General'];
const ESTADOS = ['Revisión', 'Aprobado', 'Rechazado'];

const ESTADO_COLOR = { Aprobado: 'success', Revisión: 'warning', Rechazado: 'danger' };
const TIPO_COLOR   = {
  Inventario: 'primary', Compras: 'warning',
  Producción: 'success', Pagos: 'danger', General: 'neutral',
};

const EMPTY = {
  titulo: '', tipo: 'Inventario', descripcion: '',
  fechaReporte: '', estado: 'Revisión',
};

const COLUMNS = [
  { key: 'titulo', label: 'Título' },
  {
    key: 'tipo', label: 'Tipo',
    render: (v) => <Badge color={TIPO_COLOR[v] ?? 'neutral'}>{v}</Badge>,
  },
  {
    key: 'autor', label: 'Autor',
    render: (v) => v?.nombre ?? '—',
  },
  {
    key: 'fechaReporte', label: 'Fecha',
    render: (v) => v ? new Date(v).toLocaleDateString('es-EC') : '—',
  },
  {
    key: 'estado', label: 'Estado',
    render: (v) => <Badge color={ESTADO_COLOR[v] ?? 'neutral'}>{v}</Badge>,
  },
  {
    key: 'archivo', label: 'Archivo',
    render: (v) => v?.path
      ? (
        <a
          href={getArchivoUrl(v.path)}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.archivoLink}
          onClick={e => e.stopPropagation()}
          title={decodeNombre(v.nombre)}
        >
          <span className={styles.archivoIcono}>📎</span>
          <span className={styles.archivoNombreCorto}>
            {decodeNombre(v.nombre).length > 22
              ? decodeNombre(v.nombre).slice(0, 22) + '…'
              : decodeNombre(v.nombre)}
          </span>
        </a>
      )
      : <span className={styles.sinArchivo}>—</span>,
  },
];

export default function ReportesPage() {
  const { user } = useAuth();
  const esGerente = user?.rol === ROLES.GERENTE;

  const [data,         setData]         = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [saving,       setSaving]       = useState(false);
  const [error,        setError]        = useState('');
  const [apiError,     setApiError]     = useState('');
  const [query,        setQuery]        = useState('');
  const [filtroTipo,   setFiltroTipo]   = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [modalOpen,    setModalOpen]    = useState(false);
  const [editing,      setEditing]      = useState(null);
  const [form,         setForm]         = useState(EMPTY);
  const [formErrors,   setFormErrors]   = useState({});
  const [archivo,      setArchivo]      = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [verDetalle,   setVerDetalle]   = useState(null);

  // ── Cargar reportes ────────────────────────────────────────
  const fetchReportes = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { limit: 100 };
      if (query)        params.q      = query;
      if (filtroTipo)   params.tipo   = filtroTipo;
      if (filtroEstado) params.estado = filtroEstado;
      const res = await reportesService.getAll(params);
      setData(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [query, filtroTipo, filtroEstado]);

  useEffect(() => { fetchReportes(); }, [fetchReportes]);

  const { page, total, paginated, goTo } = usePagination(data, 8);

  // ── Formulario ─────────────────────────────────────────────
  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY, fechaReporte: hoy() });
    setFormErrors({});
    setApiError('');
    setArchivo(null);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      titulo:       row.titulo       ?? '',
      tipo:         row.tipo         ?? 'Inventario',
      descripcion:  row.descripcion  ?? '',
      fechaReporte: row.fechaReporte ? row.fechaReporte.slice(0, 10) : '',
      estado:       row.estado       ?? 'Revisión',
    });
    setFormErrors({});
    setApiError('');
    setArchivo(null);
    setModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value }));
    if (formErrors[name]) setFormErrors(p => ({ ...p, [name]: '' }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0] || null;
    setArchivo(file);
  };

  const validate = () => {
    const errs = {};
    if (!form.titulo)       errs.titulo       = 'Requerido';
    if (!form.tipo)         errs.tipo         = 'Requerido';
    if (!form.fechaReporte) errs.fechaReporte = 'Requerido';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    setApiError('');

    try {
      if (archivo) {
        // Con archivo → multipart/form-data
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => fd.append(k, v));
        fd.append('archivo', archivo);
        if (editing) {
          await reportesService.update(editing._id, fd, true);
        } else {
          await reportesService.create(fd, true);
        }
      } else {
        // Sin archivo → JSON normal
        if (editing) {
          await reportesService.update(editing._id, form);
        } else {
          await reportesService.create(form);
        }
      }
      setModalOpen(false);
      fetchReportes();
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await reportesService.delete(deleteTarget._id);
      setDeleteTarget(null);
      fetchReportes();
    } catch (err) {
      setApiError(err.message);
      setDeleteTarget(null);
    }
  };

  const handleDescargar = (reporte) => {
    if (!reporte?.archivo?.path) return;
    const url = getArchivoUrl(reporte.archivo.path);
    // Crear link temporal para forzar descarga con nombre correcto
    const a = document.createElement('a');
    a.href     = url;
    a.download = decodeNombre(reporte.archivo.nombre) || 'archivo';
    a.target   = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Stats
  const porEstado = ESTADOS.map(e => ({
    label: e, count: data.filter(r => r.estado === e).length,
    color: ESTADO_COLOR[e],
  }));

  return (
    <div className={styles.page}>

      {/* Resumen */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <span className={styles.statNum}>{data.length}</span>
          <span className={styles.statLabel}>Total reportes</span>
        </div>
        {porEstado.map(e => (
          <div key={e.label} className={`${styles.statCard} ${styles[`stat_${e.color}`]}`}>
            <span className={styles.statNum}>{e.count}</span>
            <span className={styles.statLabel}>{e.label}</span>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader
          action={
            <div className={styles.headerActions}>
              <SearchBar value={query} onChange={setQuery} placeholder="Buscar reportes..." />
              <select className={styles.filtroSelect} value={filtroTipo}
                onChange={e => { setFiltroTipo(e.target.value); goTo(1); }}>
                <option value="">Todos los tipos</option>
                {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <select className={styles.filtroSelect} value={filtroEstado}
                onChange={e => { setFiltroEstado(e.target.value); goTo(1); }}>
                <option value="">Todos los estados</option>
                {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
              </select>
              <Button variant="ghost" size="sm" icon={<ExportIcon />}
                onClick={() => downloadCSV(data, 'reportes.csv')}>
                Exportar
              </Button>
              <Button variant="accent" size="sm" icon={<AddIcon />} onClick={openAdd}>
                Agregar
              </Button>
            </div>
          }
        >
          Reportes <span className={styles.count}>({data.length})</span>
        </CardHeader>

        {error && <div className={styles.errorBanner}>⚠️ {error}</div>}

        {loading ? (
          <div className={styles.loading}>Cargando reportes...</div>
        ) : (
          <Table
            columns={COLUMNS}
            data={paginated}
            onView={setVerDetalle}
            onEdit={openEdit}
            onDelete={esGerente ? setDeleteTarget : null}
          />
        )}

        <Pagination page={page} total={total} onPage={goTo} />
      </Card>

      {/* ── Modal Agregar / Editar ── */}
      <Modal
        open={modalOpen}
        title={editing ? 'Editar Reporte' : 'Nuevo Reporte'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear Reporte'}
            </Button>
          </>
        }
      >
        {apiError && <div className={styles.apiError}>⚠️ {apiError}</div>}

        <div className={styles.formGrid}>
          {/* Título — fila completa */}
          <Field label="Título" required error={formErrors.titulo} className={styles.fullWidth}>
            <Input name="titulo" value={form.titulo} onChange={handleChange}
              placeholder="Título del reporte" error={formErrors.titulo} />
          </Field>

          {/* Tipo */}
          <Field label="Tipo" required error={formErrors.tipo}>
            <Select name="tipo" value={form.tipo} onChange={handleChange}>
              {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>

          {/* Estado — Aprobado/Rechazado solo para Gerente */}
          <Field label="Estado">
            {esGerente ? (
              <Select name="estado" value={form.estado} onChange={handleChange}>
                {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
              </Select>
            ) : (
              <Select name="estado" value={form.estado} onChange={handleChange} disabled>
                <option value="Revisión">Revisión</option>
              </Select>
            )}
          </Field>

          {/* Fecha */}
          <Field label="Fecha del Reporte" required error={formErrors.fechaReporte}>
            <Input type="date" name="fechaReporte" value={form.fechaReporte}
              onChange={handleChange} error={formErrors.fechaReporte} />
          </Field>

          {/* Descripción — fila completa */}
          <Field label="Descripción" className={styles.fullWidth}>
            <Input name="descripcion" value={form.descripcion} onChange={handleChange}
              placeholder="Descripción del reporte..." />
          </Field>

          {/* Archivo — fila completa */}
          <Field label="Archivo adjunto (PDF, Word, Excel)" className={styles.fullWidth}>
            <div className={styles.fileArea}>
              <input
                type="file"
                id="archivo-input"
                className={styles.fileInput}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.png"
                onChange={handleFileChange}
              />
              <label htmlFor="archivo-input" className={styles.fileLabel}>
                <UploadIcon />
                {archivo
                  ? <span className={styles.fileName}>📎 {archivo.name}</span>
                  : <span>
                      {editing?.archivo?.nombre
                        ? <>Archivo actual: <strong>{decodeNombre(editing.archivo.nombre)}</strong> — haz clic para reemplazar</>
                        : 'Haz clic para seleccionar un archivo (máx. 10MB)'}
                    </span>
                }
              </label>
            </div>
          </Field>
        </div>
      </Modal>

      {/* ── Modal Detalle ── */}
      <Modal
        open={!!verDetalle}
        title="Detalle del Reporte"
        onClose={() => setVerDetalle(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setVerDetalle(null)}>Cerrar</Button>
            {verDetalle?.archivo?.path && (
              <Button variant="ghost" icon={<DownloadIcon />}
                onClick={() => handleDescargar(verDetalle)}>
                Descargar archivo
              </Button>
            )}
            {esGerente && (
              <Button variant="primary" onClick={() => { openEdit(verDetalle); setVerDetalle(null); }}>
                Editar
              </Button>
            )}
          </>
        }
      >
        {verDetalle && (
          <div className={styles.detalleWrap}>

            {/* Encabezado con badge de tipo y estado */}
            <div className={styles.detalleHeader}>
              <div className={styles.detalleTitulo}>{verDetalle.titulo}</div>
              <div className={styles.detalleBadges}>
                <Badge color={TIPO_COLOR[verDetalle.tipo] ?? 'neutral'}>{verDetalle.tipo}</Badge>
                <Badge color={ESTADO_COLOR[verDetalle.estado] ?? 'neutral'}>{verDetalle.estado}</Badge>
              </div>
            </div>

            {/* Descripción destacada si existe */}
            {verDetalle.descripcion ? (
              <div className={styles.detalleDescripcion}>
                <p className={styles.detalleDescLabel}>Descripción</p>
                <p className={styles.detalleDescTexto}>{verDetalle.descripcion}</p>
              </div>
            ) : (
              <div className={styles.detalleDescripcion}>
                <p className={styles.detalleDescLabel}>Descripción</p>
                <p className={styles.sinDescripcion}>Este reporte no tiene descripción.</p>
              </div>
            )}

            {/* Datos del reporte */}
            <div className={styles.detalleGrid}>
              <DetalleItem label="Autor"   value={verDetalle.autor?.nombre ?? '—'} />
              <DetalleItem label="Fecha"   value={verDetalle.fechaReporte ? new Date(verDetalle.fechaReporte).toLocaleDateString('es-EC') : '—'} />
              <DetalleItem label="Creado"  value={verDetalle.createdAt ? new Date(verDetalle.createdAt).toLocaleDateString('es-EC') : '—'} />
              {verDetalle.aprobadoPor && (
                <DetalleItem label="Aprobado por" value={verDetalle.aprobadoPor?.nombre ?? '—'} />
              )}
            </div>

            {/* Archivo adjunto */}
            {verDetalle.archivo?.path ? (
              <div className={styles.detalleArchivo}>
                <div className={styles.detalleArchivoInfo}>
                  <span className={styles.detalleArchivoIcono}>📎</span>
                  <div>
                    <p className={styles.detalleArchivoNombre}>{decodeNombre(verDetalle.archivo.nombre)}</p>
                    {verDetalle.archivo.tamaño && (
                      <p className={styles.detalleArchivoSize}>
                        {(verDetalle.archivo.tamaño / 1024).toFixed(0)} KB · {verDetalle.archivo.mimetype?.split('/')[1]?.toUpperCase() ?? 'Archivo'}
                      </p>
                    )}
                  </div>
                </div>
                <a
                  href={getArchivoUrl(verDetalle.archivo.path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.detalleArchivoBtn}
                  onClick={e => e.stopPropagation()}
                >
                  <ViewIcon /> Abrir
                </a>
              </div>
            ) : (
              <div className={styles.detalleArchivoVacio}>
                Sin archivo adjunto
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ── Confirmar eliminación ── */}
      <ConfirmDialog
        open={!!deleteTarget}
        message={`¿Eliminar el reporte "${deleteTarget?.titulo}"? Esta acción no se puede deshacer.`}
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
function UploadIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="20"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" /></svg>;
}
function DownloadIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="16"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" /></svg>;
}
function ViewIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="14"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"/></svg>;
}
