import { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, Badge, Button } from '../../components/ui';
import { logsService } from '../../services/api';
import styles from './LogPage.module.css';

const TIPO_CONFIG = {
  create:  { color: 'success', label: 'Creación' },
  update:  { color: 'primary', label: 'Edición' },
  delete:  { color: 'danger',  label: 'Eliminación' },
  login:   { color: 'neutral', label: 'Acceso' },
  logout:  { color: 'neutral', label: 'Salida' },
  export:  { color: 'warning', label: 'Exportación' },
  error:   { color: 'danger',  label: 'Error' },
};

const MODULOS = [
  { value: '',             label: 'Todos los módulos' },
  { value: 'auth',         label: 'Autenticación' },
  { value: 'materias',     label: 'Materias Primas' },
  { value: 'proveedores',  label: 'Proveedores' },
  { value: 'pagos',        label: 'Pagos' },
  { value: 'usuarios',     label: 'Usuarios' },
  { value: 'reportes',     label: 'Reportes' },
];

const TIPOS = [
  { value: '',       label: 'Todos los tipos' },
  { value: 'create', label: 'Creación' },
  { value: 'update', label: 'Edición' },
  { value: 'delete', label: 'Eliminación' },
  { value: 'login',  label: 'Acceso' },
  { value: 'logout', label: 'Salida' },
  { value: 'export', label: 'Exportación' },
];

const POR_PAGINA = 15;

export default function LogPage() {
  const [logs,         setLogs]         = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');
  const [page,         setPage]         = useState(1);
  const [totalPages,   setTotalPages]   = useState(1);
  const [total,        setTotal]        = useState(0);
  const [filtroModulo, setFiltroModulo] = useState('');
  const [filtroTipo,   setFiltroTipo]   = useState('');

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { page, limit: POR_PAGINA };
      if (filtroModulo) params.modulo = filtroModulo;
      if (filtroTipo)   params.tipo   = filtroTipo;
      const res = await logsService.getAll(params);
      setLogs(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.pages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, filtroModulo, filtroTipo]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const handleFiltroModulo = (v) => { setFiltroModulo(v); setPage(1); };
  const handleFiltroTipo   = (v) => { setFiltroTipo(v);   setPage(1); };

  const formatFecha = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('es-EC') + ' ' +
      d.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className={styles.page}>
      <Card>
        <CardHeader>
          <div className={styles.headerRow}>
            <span>Registro de Actividad <span className={styles.count}>({total})</span></span>
            <div className={styles.filtros}>
              <select className={styles.filtroSelect} value={filtroModulo}
                onChange={e => handleFiltroModulo(e.target.value)}>
                {MODULOS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
              <select className={styles.filtroSelect} value={filtroTipo}
                onChange={e => handleFiltroTipo(e.target.value)}>
                {TIPOS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <button className={styles.refreshBtn} onClick={fetchLogs} title="Actualizar">
                <RefreshIcon />
              </button>
            </div>
          </div>
        </CardHeader>

        {error && <div className={styles.errorBanner}>⚠️ {error}</div>}

        {loading ? (
          <div className={styles.loading}>
            <div className={styles.spinner} />
            Cargando actividad...
          </div>
        ) : logs.length === 0 ? (
          <div className={styles.empty}>
            No hay registros con los filtros seleccionados.
          </div>
        ) : (
          <div className={styles.timeline}>
            {logs.map((log) => {
              const cfg = TIPO_CONFIG[log.tipo] || TIPO_CONFIG.login;
              return (
                <div key={log._id} className={styles.entry}>
                  <div className={`${styles.dot} ${styles[log.tipo] || styles.login}`} />
                  <div className={styles.content}>
                    <div className={styles.top}>
                      <span className={styles.user}>
                        {log.usuario?.nombre ?? log.usuarioNombre ?? 'Sistema'}
                      </span>
                      <Badge color={cfg.color}>{cfg.label}</Badge>
                      {log.modulo && (
                        <span className={styles.modulo}>{log.modulo}</span>
                      )}
                      <span className={styles.time}>{formatFecha(log.createdAt)}</span>
                    </div>
                    <div className={styles.accion}>{log.accion}</div>
                    {log.detalle && (
                      <div className={styles.detalle}>{log.detalle}</div>
                    )}
                    {log.ip && (
                      <div className={styles.ip}>IP: {log.ip}</div>
                    )}
                    {!log.exitoso && (
                      <div className={styles.fallido}>⚠ Acción fallida</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Paginación */}
        {totalPages > 1 && !loading && (
          <div className={styles.paginacion}>
            <Button variant="ghost" size="sm"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}>
              ← Anterior
            </Button>
            <span className={styles.pageInfo}>Página {page} de {totalPages}</span>
            <Button variant="ghost" size="sm"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}>
              Siguiente →
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}

function RefreshIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" width="16">
      <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z"/>
    </svg>
  );
}
