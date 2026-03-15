import { useState, useEffect } from 'react';
import { Card, CardHeader, Badge } from '../../components/ui';
import { materiasService } from '../../services/api';
import styles from './ClasificacionPage.module.css';

const CLASES = [
  {
    id: 'A',
    titulo: 'Clase A — Alta Prioridad',
    desc: 'Materias de alto costo y consumo crítico. Requieren control estricto y revisión frecuente.',
    tabColor: styles.tabA,
  },
  {
    id: 'B',
    titulo: 'Clase B — Prioridad Media',
    desc: 'Consumo moderado. Revisión periódica recomendada.',
    tabColor: styles.tabB,
  },
  {
    id: 'C',
    titulo: 'Clase C — Baja Prioridad',
    desc: 'Artículos de bajo costo y alta disponibilidad. Reposición menos frecuente.',
    tabColor: styles.tabC,
  },
];

function getEstado(stock, stockMinimo) {
  if (stock <= 0)                    return { label: 'Sin stock',    color: 'danger',  css: 'sinStock' };
  if (stockMinimo && stock <= stockMinimo) return { label: 'Stock bajo',   color: 'warning', css: 'stockBajo' };
  return                                    { label: 'Suficiente',   color: 'success', css: 'ok' };
}

export default function ClasificacionPage() {
  const [materias,  setMaterias]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [activeTab, setActiveTab] = useState('A');

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        const res = await materiasService.getAll({ limit: 500, activo: true });
        setMaterias(res.data || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  // Agrupar por clasificación
  const porClase = {
    A: materias.filter(m => m.clasificacion === 'A'),
    B: materias.filter(m => m.clasificacion === 'B'),
    C: materias.filter(m => m.clasificacion === 'C'),
  };

  // Alertas globales
  const sinStock  = materias.filter(m => m.stock <= 0).length;
  const bajoStock = materias.filter(m => m.stockMinimo && m.stock > 0 && m.stock <= m.stockMinimo).length;

  const claseActual = CLASES.find(c => c.id === activeTab);
  const items       = porClase[activeTab] || [];

  // Valor total del inventario en esta clase
  const valorTotal = items.reduce((acc, m) => acc + (m.stock * (m.precio || 0)), 0);

  return (
    <div className={styles.page}>

      {/* Alertas globales */}
      {(sinStock > 0 || bajoStock > 0) && (
        <div className={styles.alertRow}>
          {sinStock > 0 && (
            <div className={`${styles.alerta} ${styles.alertaDanger}`}>
              <span className={styles.alertaNum}>{sinStock}</span>
              <span>materia{sinStock > 1 ? 's' : ''} sin stock</span>
            </div>
          )}
          {bajoStock > 0 && (
            <div className={`${styles.alerta} ${styles.alertaWarning}`}>
              <span className={styles.alertaNum}>{bajoStock}</span>
              <span>bajo el mínimo</span>
            </div>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className={styles.tabs}>
        {CLASES.map(c => {
          const lista    = porClase[c.id] || [];
          const conAlerta = lista.filter(m => m.stock <= 0 || (m.stockMinimo && m.stock <= m.stockMinimo)).length;
          return (
            <button
              key={c.id}
              className={`${styles.tab} ${activeTab === c.id ? `${styles.tabActive} ${c.tabColor}` : ''}`}
              onClick={() => setActiveTab(c.id)}
            >
              Clase {c.id}
              <span className={styles.tabCount}>{lista.length}</span>
              {conAlerta > 0 && (
                <span className={styles.tabAlerta}>{conAlerta}</span>
              )}
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <div className={styles.cardHeaderRow}>
            <span>{claseActual.titulo}</span>
            {!loading && items.length > 0 && (
              <span className={styles.valorTotal}>
                Valor total: <strong>$ {valorTotal.toLocaleString('es-EC', { minimumFractionDigits: 2 })}</strong>
              </span>
            )}
          </div>
        </CardHeader>

        <div className={styles.catDesc}>{claseActual.desc}</div>

        {error && (
          <div className={styles.errorBanner}>⚠️ {error}</div>
        )}

        {loading ? (
          <div className={styles.loading}>Cargando materias...</div>
        ) : items.length === 0 ? (
          <div className={styles.empty}>
            No hay materias registradas en Clase {activeTab}.
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Materia Prima</th>
                  <th>Unidad</th>
                  <th>Stock Actual</th>
                  <th>Stock Mínimo</th>
                  <th>Precio Unit.</th>
                  <th>Valor Total</th>
                  <th>Proveedor</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {items.map(m => {
                  const est = getEstado(m.stock, m.stockMinimo);
                  const val = m.stock * (m.precio || 0);
                  return (
                    <tr key={m._id} className={styles[est.css]}>
                      <td className={styles.codigo}>{m.codigo}</td>
                      <td className={styles.nombre}>{m.nombre}</td>
                      <td>{m.unidad}</td>
                      <td className={`${styles.stockNum} ${styles[est.css + 'Num']}`}>
                        {m.stock.toLocaleString('es-EC')}
                      </td>
                      <td>{m.stockMinimo ? m.stockMinimo.toLocaleString('es-EC') : '—'}</td>
                      <td>$ {(m.precio || 0).toFixed(2)}</td>
                      <td className={styles.valorCell}>
                        $ {val.toLocaleString('es-EC', { minimumFractionDigits: 2 })}
                      </td>
                      <td>{m.proveedor?.nombre ?? '—'}</td>
                      <td>
                        <Badge color={est.color}>{est.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              {/* Totales */}
              <tfoot>
                <tr className={styles.totalRow}>
                  <td colSpan={3} className={styles.totalLabel}>Total Clase {activeTab}</td>
                  <td className={styles.totalNum}>{items.reduce((a, m) => a + m.stock, 0).toLocaleString('es-EC')}</td>
                  <td colSpan={2} />
                  <td className={styles.totalNum}>
                    $ {valorTotal.toLocaleString('es-EC', { minimumFractionDigits: 2 })}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
