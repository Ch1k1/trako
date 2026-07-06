import { useMemo, useState } from 'react';

const EMPTY_FORM = {
  email: '',
  password: '',
  confirmPassword: '',
};

export default function AuthPage({ onLogin, onRegister, loading, error }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(EMPTY_FORM);
  const [localError, setLocalError] = useState('');

  const title = useMemo(
    () => (mode === 'login' ? 'Ingresar a Trako' : 'Crear cuenta'),
    [mode],
  );

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLocalError('');

    if (mode === 'register' && form.password !== form.confirmPassword) {
      setLocalError('Las passwords no coinciden');
      return;
    }

    const credentials = {
      email: form.email.trim(),
      password: form.password,
    };

    const user =
      mode === 'login'
        ? await onLogin(credentials)
        : await onRegister(credentials);

    if (user) {
      setForm(EMPTY_FORM);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="logo">Trako</span>
          <span className="tagline">Seguimiento multiusuario de cartera CEDEAR</span>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Autenticacion">
          <button
            type="button"
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setLocalError('');
            }}
          >
            Ingresar
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setLocalError('');
            }}
          >
            Crear cuenta
          </button>
        </div>

        <form className="holding-form auth-form" onSubmit={handleSubmit}>
          <div className="auth-copy">
            <h1>{title}</h1>
            <p className="muted">
              Cada usuario ve únicamente su propia cartera gracias a la sesión iniciada.
            </p>
          </div>

          {(error || localError) && <p className="form-error">{error || localError}</p>}

          <div className="form-grid">
            <label>
              Email
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="tu@email.com"
                autoComplete="email"
                required
              />
            </label>

            <label>
              Password
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Minimo 8 caracteres"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
              />
            </label>

            {mode === 'register' && (
              <label>
                Confirmar password
                <input
                  name="confirmPassword"
                  type="password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeti la password"
                  autoComplete="new-password"
                  required
                />
              </label>
            )}
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading
                ? 'Procesando...'
                : mode === 'login'
                  ? 'Ingresar'
                  : 'Crear cuenta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
