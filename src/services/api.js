import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Inyectar JWT en cada request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('inladec_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Manejo de errores global
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const msg = err.response?.data?.message || 'Error en la petición';
    return Promise.reject(new Error(msg));
  }
);

// ── Estadísticas ──────────────────────────────────────────
export const statsService = {
  materiasEstadisticas: () => api.get('/materias/estadisticas'),
  pagosResumen:         () => api.get('/pagos/resumen'),
};

// ── Materias ──────────────────────────────────────────────
export const materiasService = {
  getAll:  (params) => api.get('/materias', { params }),
  getById: (id)     => api.get(`/materias/${id}`),
  create:  (data)   => api.post('/materias', data),
  update:  (id, data) => api.put(`/materias/${id}`, data),
  delete:  (id)     => api.delete(`/materias/${id}`),
  estadisticas: ()  => api.get('/materias/estadisticas'),
};

// ── Proveedores ───────────────────────────────────────────
export const proveedoresService = {
  getAll:  (params) => api.get('/proveedores', { params }),
  getById: (id)     => api.get(`/proveedores/${id}`),
  create:  (data)   => api.post('/proveedores', data),
  update:  (id, data) => api.put(`/proveedores/${id}`, data),
  delete:  (id)     => api.delete(`/proveedores/${id}`),
};

// ── Pagos ─────────────────────────────────────────────────
export const pagosService = {
  getAll:     (params)     => api.get('/pagos', { params }),
  getById:    (id)         => api.get(`/pagos/${id}`),
  create:     (data)       => api.post('/pagos', data),
  update:     (id, data)   => api.put(`/pagos/${id}`, data),
  delete:     (id)         => api.delete(`/pagos/${id}`),
  getResumen: ()           => api.get('/pagos/resumen'),
};

// ── Usuarios ──────────────────────────────────────────────
export const usuariosService = {
  getAll:  (params)   => api.get('/usuarios', { params }),
  getById: (id)       => api.get(`/usuarios/${id}`),
  create:  (data)     => api.post('/usuarios', data),
  update:  (id, data) => api.put(`/usuarios/${id}`, data),
  delete:  (id)       => api.delete(`/usuarios/${id}`),
};

// ── Reportes ──────────────────────────────────────────────
export const reportesService = {
  getAll:  (params)         => api.get('/reportes', { params }),
  getById: (id)             => api.get(`/reportes/${id}`),
  create:  (data, isFile)   => isFile
    ? api.post('/reportes', data, { headers: { 'Content-Type': 'multipart/form-data' } })
    : api.post('/reportes', data),
  update:  (id, data, isFile) => isFile
    ? api.put(`/reportes/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } })
    : api.put(`/reportes/${id}`, data),
  delete:  (id)             => api.delete(`/reportes/${id}`),
  descargar: (id)           => api.get(`/reportes/${id}/archivo`, { responseType: 'blob' }),
};

// ── Logs de actividad ─────────────────────────────────────
export const logsService = {
  getAll: (params) => api.get('/logs', { params }),
};

export default api;