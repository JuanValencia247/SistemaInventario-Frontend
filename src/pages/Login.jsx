import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ROLES } from "../context/roles";
import { useAuth } from "../context/useAuth";
import styles from "./Login.module.css";

export default function Login() {
  const { login, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  };

  // Redirigir si ya está autenticado
  useEffect(() => {
    if (isAuthenticated && user) {
      const rutas = {
        [ROLES.GERENTE]: "/gerente",
        [ROLES.JEFE_ABASTECIMIENTO]: "/abastecimiento",
        [ROLES.JEFE_PRODUCCION]: "/produccion",
      };
      navigate(rutas[user.rol] || "/", { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  // El handleSubmit solo llama al login, el useEffect hace el navigate
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password) {
      setError("Completa todos los campos");
      return;
    }
    setLoading(true);
    const result = await login(form);
    setLoading(false);
    if (!result.success) setError(result.error);
    // El useEffect se encarga de navegar cuando user cambie
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.background}>
        <div className={styles.blob1} />
        <div className={styles.blob2} />
        <div className={styles.grid} />
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.logoMark}>
            <svg viewBox="0 0 40 40" fill="none">
              <rect width="40" height="40" rx="10" fill="#e85d26" />
              <path
                d="M8 28L14 12L20 22L26 16L32 28H8Z"
                fill="white"
                strokeWidth="0"
              />
            </svg>
          </div>
          <h1 className={styles.brand}>INLADEC</h1>
          <p className={styles.tagline}>Sistema de Gestión Empresarial</p>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="username">
              Usuario
            </label>
            <div className={styles.inputWrapper}>
              <span className={styles.inputIcon}>
                <svg viewBox="0 0 20 20" fill="currentColor" width="16">
                  <path d="M10 10a4 4 0 100-8 4 4 0 000 8zm-7 8a7 7 0 1114 0H3z" />
                </svg>
              </span>
              <input
                id="username"
                name="username"
                type="text"
                className={styles.input}
                placeholder="Ingresa tu usuario"
                value={form.username}
                onChange={handleChange}
                autoComplete="username"
              />
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="password">
              Contraseña
            </label>
            <div className={styles.inputWrapper}>
              <span className={styles.inputIcon}>
                <svg viewBox="0 0 20 20" fill="currentColor" width="16">
                  <path
                    fillRule="evenodd"
                    d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                  />
                </svg>
              </span>
              <input
                id="password"
                name="password"
                type="password"
                className={styles.input}
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
              />
            </div>
          </div>

          {error && (
            <div className={styles.error}>
              <svg viewBox="0 0 20 20" fill="currentColor" width="16">
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                />
              </svg>
              {error}
            </div>
          )}

          <button type="submit" className={styles.btn} disabled={loading}>
            {loading ? <span className={styles.spinner} /> : "Iniciar Sesión"}
          </button>
        </form>

        <div className={styles.hint}>
          <p>Usuarios demo:</p>
          <code>gerente / jabastecimiento / jproduccion</code>
          <p className={styles.hintPass}>
            Contraseña: <code>1234</code>
          </p>
        </div>
      </div>
    </div>
  );
}
