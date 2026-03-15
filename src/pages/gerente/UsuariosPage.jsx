import { useState, useEffect, useCallback } from 'react';
import {
  Card, CardHeader, Table, Button, Modal, Field,
  Input, Select, SearchBar, ConfirmDialog, Pagination, Badge,
} from '../../components/ui';
import { usePagination } from '../../hooks';
import { downloadCSV } from '../../utils';
import { usuariosService } from '../../services/api';
import styles from './UsuariosPage.module.css';

const ROLES = [
  { value: 'gerente',              label: 'Gerente' },
  { value: 'jefe_abastecimiento',  label: 'Jefe de Abastecimiento' },
  { value: 'jefe_produccion',      label: 'Jefe de Producción' },
];

const ROL_LABEL = {
  gerente:             'Gerente',
  jefe_abastecimiento: 'Jefe Abastecimiento',
  jefe_produccion:     'Jefe Producción',
};

const ROL_COLOR = {
  gerente:             'danger',
  jefe_abastecimiento: 'warning',
  jefe_produccion:     'primary',
};

const EMPTY = {
  username: '', nombre: '', correo: '',
  password: '', rol: 'jefe_abastecimiento', estado: 'activo',
};

const COLUMNS = [
  { key: 'username', label: 'Usuario' },
  { key: 'nombre',   label: 'Nombre Completo' },
  { key: 'correo',   label: 'Correo' },
  {
    key: 'rol', label: 'Rol',
    render: (v) => (
      <Badge color={ROL_COLOR[v] ?? 'neutral'}>{ROL_LABEL[v] ?? v}</Badge>
    ),
  },
  {
    key: 'estado', label: 'Estado',
    render: (v) => (
      <Badge color={v === 'activo' ? 'success' : 'neutral'}>
        {v === 'activo' ? 'Activo' : 'Inactivo'}
      </Badge>
    ),
  },
  {
    key: 'ultimoAcceso', label: 'Último acceso',
    render: (v) => v ? new Date(v).toLocaleDateString('es-EC') : 'Nunca',
  },
];

export default function UsuariosPage() {
  const [data,         setData]         = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [saving,       setSaving]       = useState(false);
  const [error,        setError]        = useState('');
  const [apiError,     setApiError]     = useState('');
  const [query,        setQuery]        = useState('');
  const [filtroRol,    setFiltroRol]    = useState('');
  const [modalOpen,    setModalOpen]    = useState(false);
  const [editing,      setEditing]      = useState(null);
  const [form,         setForm]         = useState(EMPTY);
  const [formErrors,   setFormErrors]   = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [verDetalle,   setVerDetalle]   = useState(null);
  const [showPass,     setShowPass]     = useState(false);

  // ── Cargar todos los usuarios (una sola vez) ───────────────
  const fetchUsuarios = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await usuariosService.getAll({ limit: 200 });
      setData(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsuarios(); }, [fetchUsuarios]);

  // ── Filtrado local ─────────────────────────────────────────
  const dataFiltrada = data.filter(u => {
    const matchRol = !filtroRol || u.rol === filtroRol;
    const q = query.toLowerCase();
    const matchQuery = !q || [u.username, u.nombre, u.correo]
      .some(f => f?.toLowerCase().includes(q));
    return matchRol && matchQuery;
  });

  const { page, total, paginated, goTo } = usePagination(dataFiltrada, 8);

  // ── Formulario ─────────────────────────────────────────────
  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY);
    setFormErrors({});
    setApiError('');
    setShowPass(false);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      username: row.username ?? '',
      nombre:   row.nombre   ?? '',
      correo:   row.correo   ?? '',
      password: '',   // vacío al editar — solo cambia si se escribe
      rol:      row.rol      ?? 'jefe_abastecimiento',
      estado:   row.estado   ?? 'activo',
    });
    setFormErrors({});
    setApiError('');
    setShowPass(false);
    setModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value }));
    if (formErrors[name]) setFormErrors(p => ({ ...p, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.username) errs.username = 'Requerido';
    else if (form.username.length < 3) errs.username = 'Mínimo 3 caracteres';
    if (!form.nombre)   errs.nombre   = 'Requerido';
    if (!form.correo)   errs.correo   = 'Requerido';
    else if (!/^\S+@\S+\.\S+$/.test(form.correo)) errs.correo = 'Correo inválido';
    if (!editing && !form.password) errs.password = 'Requerido al crear';
    else if (form.password && form.password.length < 4) errs.password = 'Mínimo 4 caracteres';
    if (!form.rol) errs.rol = 'Requerido';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    setApiError('');

    // Al editar, solo enviar password si se escribió algo
    const payload = { ...form };
    if (editing && !payload.password) delete payload.password;

    try {
      if (editing) {
        await usuariosService.update(editing._id, payload);
      } else {
        await usuariosService.create(payload);
      }
      setModalOpen(false);
      fetchUsuarios();
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await usuariosService.delete(deleteTarget._id);
      setDeleteTarget(null);
      fetchUsuarios();
    } catch (err) {
      setApiError(err.message);
      setDeleteTarget(null);
    }
  };

  // Stats por rol
  const porRol = ROLES.map(r => ({
    ...r,
    count: data.filter(u => u.rol === r.value).length,
  }));
  const activos   = data.filter(u => u.estado === 'activo').length;
  const inactivos = data.length - activos;

  return (
    <div className={styles.page}>

      {/* Tarjetas de resumen */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <span className={styles.statNum}>{data.length}</span>
          <span className={styles.statLabel}>Total usuarios</span>
        </div>
        <div className={`${styles.statCard} ${styles.statSuccess}`}>
          <span className={styles.statNum}>{activos}</span>
          <span className={styles.statLabel}>Activos</span>
        </div>
        <div className={`${styles.statCard} ${styles.statNeutral}`}>
          <span className={styles.statNum}>{inactivos}</span>
          <span className={styles.statLabel}>Inactivos</span>
        </div>
        {porRol.map(r => (
          <div key={r.value} className={styles.statCard}>
            <span className={styles.statNum}>{r.count}</span>
            <span className={styles.statLabel}>{r.label}</span>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader
          action={
            <div className={styles.headerActions}>
              <SearchBar value={query} onChange={setQuery} placeholder="Buscar usuarios..." />
              <select
                className={styles.filtroSelect}
                value={filtroRol}
                onChange={e => { setFiltroRol(e.target.value); goTo(1); }}
              >
                <option value="">Todos los roles</option>
                {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
              <Button variant="ghost" size="sm" icon={<ExportIcon />}
                onClick={() => downloadCSV(data, 'usuarios.csv')}>
                Exportar
              </Button>
              <Button variant="accent" size="sm" icon={<AddIcon />} onClick={openAdd}>
                Agregar
              </Button>
            </div>
          }
        >
          Usuarios <span className={styles.count}>({dataFiltrada.length})</span>
        </CardHeader>

        {error && <div className={styles.errorBanner}>⚠️ {error}</div>}

        {loading ? (
          <div className={styles.loading}>Cargando usuarios...</div>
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
        title={editing ? 'Editar Usuario' : 'Agregar Usuario'}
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
          {/* Username */}
          <Field label="Nombre de usuario" required error={formErrors.username}>
            <Input
              name="username" value={form.username} onChange={handleChange}
              placeholder="usuario123" error={formErrors.username}
              disabled={!!editing}
            />
          </Field>

          {/* Estado */}
          <Field label="Estado">
            <Select name="estado" value={form.estado} onChange={handleChange}>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
            </Select>
          </Field>

          {/* Nombre completo — fila completa */}
          <Field label="Nombre Completo" required error={formErrors.nombre} className={styles.fullWidth}>
            <Input
              name="nombre" value={form.nombre} onChange={handleChange}
              placeholder="Nombre Apellido" error={formErrors.nombre}
            />
          </Field>

          {/* Correo */}
          <Field label="Correo Electrónico" required error={formErrors.correo}>
            <Input
              type="email" name="correo" value={form.correo}
              onChange={handleChange} placeholder="usuario@inladec.com"
              error={formErrors.correo}
            />
          </Field>

          {/* Rol */}
          <Field label="Rol" required error={formErrors.rol}>
            <Select name="rol" value={form.rol} onChange={handleChange} error={formErrors.rol}>
              {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </Select>
          </Field>

          {/* Contraseña */}
          <Field
            label={editing ? 'Nueva Contraseña (dejar vacío para no cambiar)' : 'Contraseña'}
            required={!editing}
            error={formErrors.password}
            className={styles.fullWidth}
          >
            <div className={styles.passWrapper}>
              <Input
                type={showPass ? 'text' : 'password'}
                name="password" value={form.password}
                onChange={handleChange}
                placeholder={editing ? 'Dejar vacío para no cambiar' : 'Mínimo 4 caracteres'}
                error={formErrors.password}
              />
              <button
                type="button"
                className={styles.togglePass}
                onClick={() => setShowPass(p => !p)}
                tabIndex={-1}
              >
                {showPass ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          </Field>
        </div>
      </Modal>

      {/* ── Modal Detalle ── */}
      <Modal
        open={!!verDetalle}
        title="Detalle del Usuario"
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
          <div className={styles.detalleWrap}>
            {/* Avatar */}
            <div className={styles.detalleAvatar}>
              <div className={`${styles.avatarCircle} ${styles[`rol_${verDetalle.rol}`]}`}>
                {verDetalle.nombre?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className={styles.avatarNombre}>{verDetalle.nombre}</p>
                <Badge color={ROL_COLOR[verDetalle.rol] ?? 'neutral'}>
                  {ROL_LABEL[verDetalle.rol] ?? verDetalle.rol}
                </Badge>
              </div>
            </div>

            <div className={styles.detalleGrid}>
              <DetalleItem label="Usuario"       value={`@${verDetalle.username}`} />
              <DetalleItem label="Estado"        value={
                <Badge color={verDetalle.estado === 'activo' ? 'success' : 'neutral'}>
                  {verDetalle.estado === 'activo' ? 'Activo' : 'Inactivo'}
                </Badge>
              } />
              <DetalleItem label="Correo"        value={verDetalle.correo} className={styles.fullWidth} />
              <DetalleItem label="Último acceso" value={verDetalle.ultimoAcceso ? new Date(verDetalle.ultimoAcceso).toLocaleString('es-EC') : 'Nunca'} />
              <DetalleItem label="Registrado"    value={verDetalle.createdAt ? new Date(verDetalle.createdAt).toLocaleDateString('es-EC') : '—'} />
            </div>
          </div>
        )}
      </Modal>

      {/* ── Confirmar eliminación ── */}
      <ConfirmDialog
        open={!!deleteTarget}
        message={`¿Eliminar al usuario "@${deleteTarget?.username}"? Esta acción no se puede deshacer.`}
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
function EyeIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="16"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"/></svg>;
}
function EyeOffIcon() {
  return <svg viewBox="0 0 20 20" fill="currentColor" width="16"><path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z"/><path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.064 7 9.542 7 .847 0 1.669-.105 2.454-.303z"/></svg>;
}
