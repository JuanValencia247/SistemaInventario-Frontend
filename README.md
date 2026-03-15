# 🏭 INLADEC — Sistema de Gestión Empresarial

<figure>
    <img src="./src/assets/dashboard.png"
         alt="Yanval - Maison de Parfum">
</figure>

Sistema web para la gestión de inventario, proveedores, pagos y producción de **INLADEC**. Desarrollado con React 18 + Express.js + MongoDB Atlas.

---

## 📸 Vista previa

| Dashboard | Materias Primas | Clasificación ABC |
|:---------:|:---------------:|:-----------------:|
| Estadísticas en tiempo real | CRUD completo con alertas de stock | Análisis por clase A, B y C |

---

## 🚀 Stack tecnológico

### Frontend
| Tecnología | Versión | Uso |
|---|---|---|
| React | 18.2 | UI y estado |
| React Router DOM | 6.22 | Navegación SPA |
| Vite | 8.0 | Bundler |
| Recharts | 2.12 | Gráficas del dashboard |
| Axios | 1.6 | Llamadas HTTP |
| CSS Modules | — | Estilos aislados por componente |

### Backend
| Tecnología | Versión | Uso |
|---|---|---|
| Node.js | ≥18 | Runtime |
| Express.js | 4.18 | API REST |
| MongoDB Atlas | — | Base de datos |
| Mongoose | 8.2 | ODM |
| JWT | 9.0 | Autenticación |
| bcryptjs | 2.4 | Hash de contraseñas |
| Multer | 1.4 | Subida de archivos |
| Helmet | 7.1 | Seguridad HTTP |

---

## 🗂️ Estructura del proyecto

```
inladec/
├── inladec-react/              # Frontend React
│   └── src/
│       ├── assets/styles/      # Variables CSS globales
│       ├── components/
│       │   ├── auth/           # ProtectedRoute (guards por rol)
│       │   ├── layout/         # Sidebar, Header, Layout
│       │   └── ui/             # Button, Table, Modal, Badge, etc.
│       ├── context/            # AuthContext, useAuth, roles
│       ├── hooks/              # useSearch, usePagination, useData
│       ├── pages/
│       │   ├── gerente/        # Dashboard, Materias, Proveedores,
│       │   │                   # Pagos, Usuarios, Reportes, Log
│       │   └── jefe-produccion/# ClasificacionPage
│       ├── services/
│       │   └── api.js          # Axios + todos los servicios REST
│       └── utils/              # formatDate, downloadCSV, etc.
│
└── inladec-backend/            # Backend Express
    └── src/
        ├── config/             # Conexión MongoDB
        ├── controllers/        # authController, crudFactory, resources
        ├── middlewares/        # auth JWT, errorHandler, logger, upload
        ├── models/             # Usuario, Materia, Proveedor, Pago,
        │                       # Reporte, Log
        ├── routes/             # auth.js, api.js
        └── utils/              # seed.js
```

---

## 👥 Roles y permisos

El sistema tiene **3 roles** con acceso diferenciado:

| Módulo | Gerente | Jefe Abastecimiento | Jefe Producción |
|---|:---:|:---:|:---:|
| Dashboard con estadísticas | ✅ | ➖ | ➖ |
| Materias — Ver | ✅ | ✅ | ✅ |
| Materias — Crear / Editar | ✅ | ✅ | ❌ |
| Materias — Eliminar | ✅ | ❌ | ❌ |
| Clasificación ABC | ❌ | ❌ | ✅ |
| Proveedores — Ver | ✅ | ✅ | ❌ |
| Proveedores — Crear / Editar | ✅ | ✅ | ❌ |
| Proveedores — Eliminar | ✅ | ❌ | ❌ |
| Pagos — CRUD completo | ✅ | ❌ | ❌ |
| Usuarios — CRUD completo | ✅ | ❌ | ❌ |
| Reportes — Crear / Ver | ✅ | ✅ | ✅ |
| Reportes — Eliminar | ✅ | ❌ | ❌ |
| Registro de Actividad | ✅ | ✅ | ✅ |

---

## ⚙️ Instalación y configuración

### Requisitos previos
- Node.js ≥ 18
- Cuenta en [MongoDB Atlas](https://www.mongodb.com/atlas) o MongoDB local
- npm o yarn

---

### 1. Clonar el repositorio

```bash
git clone https://github.com/tu-usuario/inladec.git
cd inladec
```

---

### 2. Configurar el Backend

```bash
cd inladec-backend
npm install
```

Crea el archivo `.env` basándote en `.env.example`:

```env
PORT=5000
NODE_ENV=development

# MongoDB Atlas
MONGODB_URI=mongodb+srv://<usuario>:<password>@cluster0.xxxxx.mongodb.net/inladec

# JWT — cambia este valor en producción
JWT_SECRET=inladec_super_secret_key_cambia_esto

JWT_EXPIRES_IN=8h
FRONTEND_URL=http://localhost:5173
UPLOAD_MAX_SIZE_MB=10
```

Poblar la base de datos con datos iniciales:

```bash
npm run seed
```

Iniciar el servidor:

```bash
# Desarrollo (con auto-reload)
npm run dev

# Producción
npm start
```

El backend quedará disponible en `http://localhost:5000`

---

### 3. Configurar el Frontend

```bash
cd ../inladec-react
npm install
```

Crea el archivo `.env` en la raíz del frontend:

```env
VITE_API_URL=http://localhost:5000/api
```

Iniciar el servidor de desarrollo:

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`

---

## 🔑 Credenciales de prueba

Después de ejecutar `npm run seed` en el backend:

| Usuario | Contraseña | Rol |
|---|---|---|
| `gerente` | `1234` | Gerente |
| `jabastecimiento` | `1234` | Jefe de Abastecimiento |
| `jproduccion` | `1234` | Jefe de Producción |

> ⚠️ Cambia estas contraseñas en producción.

---

## 🌐 API Endpoints

### Autenticación
```
POST   /api/auth/login            Iniciar sesión → devuelve JWT
POST   /api/auth/logout           Cerrar sesión
GET    /api/auth/me               Datos del usuario en sesión
PUT    /api/auth/cambiar-password Cambiar contraseña
```

### Recursos (requieren Bearer Token)
```
GET|POST        /api/materias
GET|PUT|DELETE  /api/materias/:id
GET             /api/materias/estadisticas

GET|POST        /api/proveedores
GET|PUT|DELETE  /api/proveedores/:id

GET|POST        /api/pagos
GET|PUT|DELETE  /api/pagos/:id
GET             /api/pagos/resumen

GET|POST        /api/usuarios
GET|PUT|DELETE  /api/usuarios/:id

GET|POST        /api/reportes
GET|PUT|DELETE  /api/reportes/:id
GET             /api/reportes/:id/archivo

GET             /api/logs
GET             /api/health
```

Todos los listados soportan paginación y búsqueda:
```
GET /api/materias?q=acero&page=1&limit=20
GET /api/pagos?estado=Pendiente
GET /api/logs?modulo=pagos&tipo=create
```

---

## 🔒 Seguridad

- Contraseñas hasheadas con **bcryptjs** (salt rounds: 10)
- Autenticación **stateless** con JWT (expira en 8h)
- **Rate limiting**: 200 req/15min general, 10 intentos de login/15min
- Headers de seguridad con **Helmet**
- Guards de rutas en frontend y backend por rol
- Variables sensibles en `.env` (nunca en el repositorio)

---

## 📁 Variables de entorno

### Backend (`.env`)
| Variable | Descripción |
|---|---|
| `PORT` | Puerto del servidor (default: 5000) |
| `MONGODB_URI` | URI de conexión a MongoDB |
| `JWT_SECRET` | Clave secreta para firmar tokens |
| `JWT_EXPIRES_IN` | Duración del token (default: 8h) |
| `FRONTEND_URL` | URL del frontend para CORS |
| `UPLOAD_MAX_SIZE_MB` | Tamaño máximo de archivos (default: 10) |

### Frontend (`.env`)
| Variable | Descripción |
|---|---|
| `VITE_API_URL` | URL base del backend |

---

## 🗃️ Modelos de datos

```
Usuario    → username, nombre, correo, password, rol, estado, ultimoAcceso
Materia    → codigo, nombre, unidad, stock, stockMinimo, precio, clasificacion, proveedor
Proveedor  → ruc, nombre, contacto, telefono, correo, direccion, ciudad, pais
Pago       → nro, proveedor, monto, moneda, metodo, fechaPago, estado, concepto
Reporte    → titulo, tipo, descripcion, fechaReporte, estado, autor, archivo
Log        → usuario, accion, modulo, tipo, detalle, ip, exitoso
```

---

## 🚢 Despliegue

### Backend — Railway / Render

1. Conecta el repositorio
2. Configura las variables de entorno desde `.env.example`
3. El comando de inicio es `npm start`

### Frontend — Vercel / Netlify

1. Conecta el repositorio
2. Configura `VITE_API_URL` apuntando al backend desplegado
3. El comando de build es `npm run build`

---

## 👤 Autor

- Desarrollador Full Stack ([Juan Valencia](https://github.com/JuanValencia247))

---

## 📄 Licencia

MIT © 2026 INLADEC
