import { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { ROLES, ROLE_LABELS } from '../../context/roles';
import api from '../../services/api';
import styles from './Sidebar.module.css';

const MENU = {
  [ROLES.GERENTE]: [
    { label: 'Dashboard',             path: '/gerente',             icon: GridIcon,  end: true },
    { label: 'Materias Primas',       path: '/gerente/materias',    icon: BoxIcon },
    { label: 'Proveedores',           path: '/gerente/proveedores', icon: TruckIcon },
    { label: 'Pagos',                 path: '/gerente/pagos',       icon: CardIcon },
    { label: 'Usuarios',              path: '/gerente/usuarios',    icon: UsersIcon },
    { label: 'Reportes',              path: '/gerente/reportes',    icon: FileIcon },
    { label: 'Registro de Actividad', path: '/gerente/log',         icon: ClockIcon },
    { label: 'Acerca de',             path: '/gerente/about',       icon: InfoIcon },
  ],
  [ROLES.JEFE_ABASTECIMIENTO]: [
    { label: 'Dashboard',             path: '/abastecimiento',             icon: GridIcon,  end: true },
    { label: 'Materias Primas',       path: '/abastecimiento/materias',    icon: BoxIcon },
    { label: 'Proveedores',           path: '/abastecimiento/proveedores', icon: TruckIcon },
    { label: 'Reportes',             path: '/abastecimiento/reportes',    icon: FileIcon },
    { label: 'Registro de Actividad', path: '/abastecimiento/log',         icon: ClockIcon },
    { label: 'Acerca de',             path: '/abastecimiento/about',       icon: InfoIcon },
  ],
  [ROLES.JEFE_PRODUCCION]: [
    { label: 'Dashboard',             path: '/produccion',                icon: GridIcon,  end: true },
    { label: 'Materias Primas',       path: '/produccion/materias',       icon: BoxIcon },
    { label: 'Clasificación',         path: '/produccion/clasificacion',  icon: LayersIcon },
    { label: 'Reportes',              path: '/produccion/reportes',       icon: FileIcon },
    { label: 'Registro de Actividad', path: '/produccion/log',            icon: ClockIcon },
  ],
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const menu = MENU[user?.rol] || [];

  const [perfilOpen, setPerfilOpen] = useState(false);
  const [perfil,     setPerfil]     = useState(null);
  const [loadingMe,  setLoadingMe]  = useState(false);
  const panelRef = useRef(null);

  // Cerrar panel al hacer clic fuera
  useEffect(() => {
    if (!perfilOpen) return;
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setPerfilOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [perfilOpen]);

  // Llamar a /auth/me al abrir el panel
  const handleAbrirPerfil = async () => {
    setPerfilOpen(p => !p);
    if (!perfil) {
      try {
        setLoadingMe(true);
        const res = await api.get('/auth/me');
        setPerfil(res.usuario);
      } catch {
        setPerfil(null);
      } finally {
        setLoadingMe(false);
      }
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const formatFecha = (iso) => {
    if (!iso) return 'Nunca';
    return new Date(iso).toLocaleString('es-EC', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  const dato = perfil || user;

  return (
    <aside className={styles.sidebar}>
      {/* Logo */}
      <div className={styles.logo}>
        <div className={styles.logoIcon}>
          <svg viewBox="0 0 40 40" fill="none">
            <rect width="40" height="40" rx="8" fill="#e85d26" />
            <path d="M8 28L14 12L20 22L26 16L32 28H8Z" fill="white" />
          </svg>
        </div>
        <span className={styles.logoText}>INLADEC</span>
      </div>

      {/* Bloque del usuario — clic abre panel de perfil */}
      <div ref={panelRef} className={styles.userWrap}>
        <button
          className={`${styles.userBlock} ${perfilOpen ? styles.userBlockOpen : ''}`}
          onClick={handleAbrirPerfil}
          title="Ver mi perfil"
        >
          <div className={styles.userAvatar}>
            {dato?.nombre?.charAt(0).toUpperCase()}
          </div>
          <div className={styles.userInfo}>
            <span className={styles.userName}>{dato?.nombre}</span>
            <span className={styles.userRole}>{ROLE_LABELS[dato?.rol] ?? dato?.rol}</span>
          </div>
          <div className={styles.userChevron}>
            <ChevronIcon open={perfilOpen} />
          </div>
        </button>

        {/* Panel desplegable */}
        {perfilOpen && (
          <div className={styles.perfilPanel}>
            {loadingMe ? (
              <div className={styles.perfilLoading}>
                <div className={styles.perfilSpinner} />
                Cargando perfil...
              </div>
            ) : (
              <>
                {/* Encabezado */}
                <div className={styles.perfilHeader}>
                  <div className={styles.perfilAvatar}>
                    {dato?.nombre?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className={styles.perfilNombre}>{dato?.nombre}</p>
                    <p className={styles.perfilRol}>{ROLE_LABELS[dato?.rol] ?? dato?.rol}</p>
                  </div>
                  <div className={styles.onlineDot} title="En línea" />
                </div>

                {/* Datos */}
                <div className={styles.perfilBody}>
                  <div className={styles.perfilFila}>
                    <span className={styles.perfilLabel}>Usuario</span>
                    <span className={styles.perfilValor}>@{dato?.username}</span>
                  </div>
                  <div className={styles.perfilFila}>
                    <span className={styles.perfilLabel}>Correo</span>
                    <span className={styles.perfilValor}>{dato?.correo ?? '—'}</span>
                  </div>
                  <div className={styles.perfilFila}>
                    <span className={styles.perfilLabel}>Último acceso</span>
                    <span className={styles.perfilValor}>{formatFecha(dato?.ultimoAcceso)}</span>
                  </div>
                </div>

                {/* Acciones */}
                <div className={styles.perfilFooter}>
                  <button
                    className={styles.perfilCerrar}
                    onClick={handleLogout}
                  >
                    <LogoutIcon />
                    Cerrar sesión
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Navegación */}
      <nav className={styles.nav}>
        <ul>
          {menu.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `${styles.navItem} ${isActive ? styles.active : ''}`
                }
              >
                <span className={styles.navIcon}><item.icon /></span>
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Cerrar sesión en pie */}
      <button className={styles.logout} onClick={handleLogout}>
        <LogoutIcon />
        <span>Cerrar Sesión</span>
      </button>
    </aside>
  );
}

function ChevronIcon({ open }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" width="14"
      style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
    </svg>
  );
}

function GridIcon()   { return <svg viewBox="0 0 20 20" fill="currentColor" width="18"><path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>; }
function BoxIcon()    { return <svg viewBox="0 0 20 20" fill="currentColor" width="18"><path d="M4 3a2 2 0 100 4h12a2 2 0 100-4H4z" /><path fillRule="evenodd" d="M3 8h14v7a2 2 0 01-2 2H5a2 2 0 01-2-2V8zm5 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" /></svg>; }
function TruckIcon()  { return <svg viewBox="0 0 20 20" fill="currentColor" width="18"><path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" /><path d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7a1 1 0 00-.84.46L11 11.1V15h2.5a2.5 2.5 0 014.95-.36A1 1 0 0019 14V11l-2.2-3.3A1 1 0 0016 7h-2z" /></svg>; }
function CardIcon()   { return <svg viewBox="0 0 20 20" fill="currentColor" width="18"><path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" /><path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" /></svg>; }
function UsersIcon()  { return <svg viewBox="0 0 20 20" fill="currentColor" width="18"><path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" /></svg>; }
function FileIcon()   { return <svg viewBox="0 0 20 20" fill="currentColor" width="18"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" /></svg>; }
function ClockIcon()  { return <svg viewBox="0 0 20 20" fill="currentColor" width="18"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" /></svg>; }
function InfoIcon()   { return <svg viewBox="0 0 20 20" fill="currentColor" width="18"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" /></svg>; }
function LayersIcon() { return <svg viewBox="0 0 20 20" fill="currentColor" width="18"><path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM2 12a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2z" /></svg>; }
function LogoutIcon() { return <svg viewBox="0 0 20 20" fill="currentColor" width="18"><path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" /></svg>; }
