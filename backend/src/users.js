import { query } from './db.js';

function rowToUser(row) {
  if (!row) return null;

  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export async function getUserByEmail(email) {
  const normalized = normalizeEmail(email);
  const result = await query('SELECT * FROM users WHERE email = $1', [normalized]);
  return rowToUser(result.rows[0]);
}

export async function getUserById(id) {
  const result = await query('SELECT * FROM users WHERE id = $1', [id]);
  return rowToUser(result.rows[0]);
}

export async function createUser({ id, email, passwordHash }) {
  const normalized = normalizeEmail(email);
  const result = await query(
    `
      INSERT INTO users (id, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING *
    `,
    [id, normalized, passwordHash],
  );

  return rowToUser(result.rows[0]);
}
