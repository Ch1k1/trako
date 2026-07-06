# Trako

Aplicación web para el seguimiento de una cartera de CEDEARs, con frontend en React y backend en Node.js/Express.

## Stack actual

- `frontend`: React + Vite
- `backend`: Node.js + Express
- `db`: PostgreSQL
- `auth`: sesiones con cookie (`express-session` + `connect-pg-simple`)

## Estructura

```text
trako/
├── backend/
│   ├── schema.sql          # Esquema inicial de PostgreSQL
│   ├── .env.example        # Variables de entorno backend
│   └── src/
│       ├── index.js        # Servidor HTTP
│       ├── db.js           # Pool de PostgreSQL
│       ├── migrate.js      # Aplica schema.sql
│       ├── store.js        # Acceso a datos de cartera
│       ├── users.js        # Usuarios
│       ├── authMiddleware.js
│       └── routes/
│           ├── auth.js
│           └── api.js
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── api.js
│       └── components/
└── package.json
```

## Requisitos

- Node.js 18+
- npm 9+
- PostgreSQL local

## Configuración local

1. Instalar dependencias:

```bash
npm install
```

2. Crear la base de datos local en PostgreSQL, por ejemplo `trako`.

3. Copiar `backend/.env.example` a `backend/.env` y ajustar el `DATABASE_URL`.

Ejemplo:

```env
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/trako
SESSION_SECRET=una-clave-local-segura
```

4. Aplicar el esquema:

```bash
npm run db:migrate
```

## Desarrollo

Levanta backend y frontend en paralelo:

```bash
npm run dev
```

Servicios:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`
- Health: `http://localhost:3001/health`

Solo backend:

```bash
npm run dev:backend
```

Solo frontend:

```bash
npm run dev:frontend
```

## API principal

### Auth

- `GET /api/auth/me`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`

### Cartera

- `GET /api/portfolio`
- `GET /api/holdings`
- `POST /api/holdings`
- `PUT /api/holdings/:id`
- `DELETE /api/holdings/:id`
- `GET /api/transactions`
- `POST /api/transactions`

Todas las rutas de cartera requieren sesión iniciada.

## Funcionalidades

- Registro e inicio de sesión por usuario
- Aislamiento de datos por `user_id`
- Dashboard con resumen consolidado
- Detalle agrupado por ticker con modal de compras
- Conversión ARS/USD por dólar MEP
- Cotización actual y ratio CEDEAR desde servicios externos
