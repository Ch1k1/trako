import express from 'express';
import cors from 'cors';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { attachCurrentUser } from './authMiddleware.js';
import { config } from './config.js';
import { ensureDatabaseConnection, pool } from './db.js';
import authRoutes from './routes/auth.js';
import apiRoutes from './routes/api.js';

const app = express();
const PgSession = connectPgSimple(session);

app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true,
  }),
);
app.use(express.json());
app.use(
  session({
    store: new PgSession({
      pool,
      tableName: 'session',
      createTableIfMissing: true,
    }),
    name: 'trako.sid',
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.isProduction,
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  }),
);
app.use(attachCurrentUser);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'trako-backend' });
});

app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Error interno del servidor' });
});

await ensureDatabaseConnection();

app.listen(config.port, () => {
  console.log(`Trako API corriendo en http://localhost:${config.port}`);
});
