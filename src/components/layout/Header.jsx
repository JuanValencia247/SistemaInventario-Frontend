import { useLocation } from 'react-router-dom';
import styles from './Header.module.css';

const TITLES = {
  '/gerente': 'Dashboard — Gerente',
  '/gerente/materias': 'Materias Primas',
  '/gerente/proveedores': 'Proveedores',
  '/gerente/pagos': 'Pagos',
  '/gerente/usuarios': 'Usuarios',
  '/gerente/reportes': 'Reportes',
  '/gerente/log': 'Registro de Actividad',
  '/gerente/about': 'Acerca del Sistema',
  '/abastecimiento': 'Dashboard — Abastecimiento',
  '/abastecimiento/materias': 'Materias Primas',
  '/abastecimiento/proveedores': 'Proveedores',
  '/abastecimiento/reportes': 'Reportes',
  '/abastecimiento/log': 'Registro de Actividad',
  '/produccion': 'Dashboard — Producción',
  '/produccion/materias': 'Materias Primas',
  '/produccion/clasificacion': 'Clasificación',
  '/produccion/reportes': 'Reportes',
  '/produccion/log': 'Registro de Actividad',
};

export default function Header() {
  const { pathname } = useLocation();
  const title = TITLES[pathname] || 'INLADEC';
  const now = new Date();
  const dateStr = now.toLocaleDateString('es-EC', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <header className={styles.header}>
      <div className={styles.titleGroup}>
        <h2 className={styles.title}>{title}</h2>
        <span className={styles.date}>{dateStr}</span>
      </div>
    </header>
  );
}
