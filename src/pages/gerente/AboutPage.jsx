import { Card } from '../../components/ui';
import styles from './AboutPage.module.css';

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <Card className={styles.card}>
        <div className={styles.logo}>
          <svg viewBox="0 0 60 60" fill="none" width="60">
            <rect width="60" height="60" rx="14" fill="#e85d26" />
            <path d="M10 44L20 18L30 34L40 24L50 44H10Z" fill="white" />
          </svg>
        </div>
        <h1 className={styles.name}>INLADEC</h1>
        <p className={styles.sub}>Sistema Integral de Gestión Empresarial</p>
        <div className={styles.version}>Versión 2.0 — React</div>

        <div className={styles.section}>
          <h3>Descripción</h3>
          <p>INLADEC es un sistema de gestión diseñado para optimizar el control de materias primas, proveedores, pagos y producción de la empresa. Permite la administración por roles, asegurando que cada usuario acceda únicamente a las funciones correspondientes a su cargo.</p>
        </div>

        <div className={styles.section}>
          <h3>Roles del Sistema</h3>
          <div className={styles.roleList}>
            {[
              { rol: 'Gerente', desc: 'Acceso total: materias, proveedores, pagos, usuarios y reportes.' },
              { rol: 'Jefe de Abastecimiento', desc: 'Gestión de materias primas, proveedores y reportes de compras.' },
              { rol: 'Jefe de Producción', desc: 'Control de inventario, clasificación y reportes de producción.' },
            ].map((r) => (
              <div key={r.rol} className={styles.roleCard}>
                <div className={styles.roleName}>{r.rol}</div>
                <div className={styles.roleDesc}>{r.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.footer}>
          <span>© 2026 INLADEC · Desarrollado con React + PHP</span>
        </div>
      </Card>
    </div>
  );
}
