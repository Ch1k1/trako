import { getUserById } from './users.js';

export async function attachCurrentUser(req, _res, next) {
  try {
    const userId = req.session?.userId;
    if (!userId) {
      req.user = null;
      return next();
    }

    const user = await getUserById(userId);
    if (!user) {
      req.session.userId = null;
      req.user = null;
      return next();
    }

    req.user = {
      id: user.id,
      email: user.email,
    };
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'No autenticado' });
  }

  return next();
}
