import bcrypt from 'bcrypt';
import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { createUser, getUserByEmail } from '../users.js';

const router = Router();

function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
  };
}

router.get('/me', (req, res) => {
  res.json({ user: req.user ?? null });
});

router.post('/register', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Campos requeridos: email, password' });
    }

    if (String(password).length < 8) {
      return res.status(400).json({ error: 'La password debe tener al menos 8 caracteres' });
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'Ya existe un usuario con ese email' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await createUser({
      id: uuid(),
      email,
      passwordHash,
    });

    req.session.userId = user.id;
    return res.status(201).json({ user: sanitizeUser(user) });
  } catch (error) {
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Campos requeridos: email, password' });
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const isValid = await bcrypt.compare(String(password), user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    req.session.userId = user.id;
    return res.json({ user: sanitizeUser(user) });
  } catch (error) {
    return next(error);
  }
});

router.post('/logout', (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('trako.sid');
    return res.status(204).send();
  });
});

export default router;
