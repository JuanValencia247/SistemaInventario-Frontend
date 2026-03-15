import { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid,
} from 'recharts';
import { StatCard, Card, CardHeader } from '../../components/ui';
import { statsService } from '../../services/api';
import styles from './Dashboard.module.css';

const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

export default function DashboardGerente() {
  const [materias,  setMaterias]  = useState(null);
  const [pagos,     setPagos]     = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [matRes, pagRes] = await Promise.all([
          statsService.materiasEstadisticas(),
          statsService.pagosResumen(),
        ]);
        setMaterias(matRes.data);
        setPagos(pagRes.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const totalMaterias  = materias?.total ?? '—';
  const sinStock       = materias?.sinStock ?? 0;
  const bajoStock      = materias?.bajosStock ?? 0;
  const totalPagado    = pagos?.totales?.find(t => t._id === 'Pagado')?.total ?? 0;
  const totalPendiente = pagos?.totales?.find(t => t._id === 'Pendiente')?.total ?? 0;
  const countPagos     = pagos?.totales?.reduce((acc, t) => acc + t.count, 0) ?? '—';

  const chartPagos = pagos?.porMes
    ? [...pagos.porMes].reverse().slice(0, 6).map(m => ({
        mes: MESES[m._id.mes - 1],
        pagos: Math.round(m.total),
      }))
    : [];

  const chartMaterias = materias?.porClasificacion
    ? materias.porClasificacion.map(c => ({
        clase: `Clase ${c._id}`,
        cantidad: c.count,
        stock: c.totalStock,
      }))
    : [];

  const STATS = [
    {
      label: 'Materias Primas',
      value: loading ? '...' : String(totalMaterias),
      icon: '📦', color: 'primary',
      trend: loading ? '' : `${sinStock} sin stock · ${bajoStock} bajo mínimo`,
    },
    {
      label: 'Total Pagado',
      value: loading ? '...' : `$ ${totalPagado.toLocaleString('es-EC')}`,
      icon: '💳', color: 'success',
      trend: loading ? '' : `${countPagos} pagos registrados`,
    },
    {
      label: 'Por Cobrar',
      value: loading ? '...' : `$ ${totalPendiente.toLocaleString('es-EC')}`,
      icon: '⏳', color: 'warning',
      trend: 'Pagos pendientes',
    },
    {
      label: 'Clase A',
      value: loading ? '...' : String(materias?.porClasificacion?.find(c => c._id === 'A')?.count ?? 0),
      icon: '⭐', color: 'accent',
      trend: 'Materias críticas',
    },
  ];

  if (error) {
    return (
      <div className={styles.page}>
        <div className={styles.errorBanner}>⚠️ Error cargando datos: {error}</div>
      </div>
    );
  }

  return (
    <div className={styles.page}>

      {/* Stats */}
      <div className={styles.statsGrid}>
        {STATS.map((s) => <StatCard key={s.label} {...s} />)}
      </div>

      {/* Charts */}
      <div className={styles.chartsRow}>
        <Card className={styles.chartCard}>
          <CardHeader>Materias por Clasificación ABC</CardHeader>
          <div className={styles.chartBody}>
            {loading ? (
              <div className={styles.chartLoading}>Cargando...</div>
            ) : chartMaterias.length === 0 ? (
              <div className={styles.chartEmpty}>Sin datos</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartMaterias} barSize={48}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="clase" tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
                  <Tooltip
                    contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 13 }}
                    formatter={(val) => [val, 'Materias']}
                  />
                  <Bar dataKey="cantidad" name="cantidad" fill="var(--color-primary-light)" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className={styles.chartCard}>
          <CardHeader>Pagos por Mes ($)</CardHeader>
          <div className={styles.chartBody}>
            {loading ? (
              <div className={styles.chartLoading}>Cargando...</div>
            ) : chartPagos.length === 0 ? (
              <div className={styles.chartEmpty}>Sin pagos registrados</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={chartPagos}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="mes" tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
                  <Tooltip
                    contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 13 }}
                    formatter={(val) => [`$ ${val.toLocaleString('es-EC')}`, 'Total']}
                  />
                  <Line type="monotone" dataKey="pagos" stroke="var(--color-accent)" strokeWidth={2.5} dot={{ fill: 'var(--color-accent)', r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Alertas de stock */}
      {!loading && (sinStock > 0 || bajoStock > 0) && (
        <Card>
          <CardHeader>⚠️ Alertas de Inventario</CardHeader>
          <div className={styles.alertsGrid}>
            {sinStock > 0 && (
              <div className={`${styles.alertItem} ${styles.alertDanger}`}>
                <span className={styles.alertNum}>{sinStock}</span>
                <span className={styles.alertLabel}>materias sin stock</span>
              </div>
            )}
            {bajoStock > 0 && (
              <div className={`${styles.alertItem} ${styles.alertWarning}`}>
                <span className={styles.alertNum}>{bajoStock}</span>
                <span className={styles.alertLabel}>materias bajo el mínimo</span>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Resumen pagos por estado */}
      {!loading && pagos?.totales?.length > 0 && (
        <Card>
          <CardHeader>Resumen de Pagos por Estado</CardHeader>
          <div className={styles.recentTable}>
            <table>
              <thead>
                <tr><th>Estado</th><th>Cantidad</th><th>Total</th></tr>
              </thead>
              <tbody>
                {pagos.totales.map((t) => (
                  <tr key={t._id}>
                    <td>
                      <span className={`${styles.estado} ${
                        t._id === 'Pagado'    ? styles.pagado :
                        t._id === 'Pendiente' ? styles.pendiente :
                        styles.anulado
                      }`}>{t._id}</span>
                    </td>
                    <td>{t.count} pagos</td>
                    <td>$ {t.total.toLocaleString('es-EC', { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

    </div>
  );
}
