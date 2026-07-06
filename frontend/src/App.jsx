import { useCallback, useEffect, useState } from 'react';
import {
  createHolding,
  deleteHolding,
  fetchCurrentUser,
  fetchPortfolio,
  login,
  logout,
  register,
  sellHolding,
  updateHolding,
} from './api';
import AllocationChart from './components/AllocationChart.jsx';
import AuthPage from './components/AuthPage.jsx';
import CurrencyToggle from './components/CurrencyToggle.jsx';
import HoldingForm from './components/HoldingForm.jsx';
import HoldingsTable from './components/HoldingsTable.jsx';
import PortfolioProgressChart from './components/PortfolioProgressChart.jsx';
import PortfolioSummary from './components/PortfolioSummary.jsx';
import SalesHistory from './components/SalesHistory.jsx';

export default function App() {
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authResolved, setAuthResolved] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [displayCurrency, setDisplayCurrency] = useState('ARS');
  const [currentView, setCurrentView] = useState('dashboard');

  const loadPortfolio = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await fetchPortfolio();
      setPortfolio(data);
    } catch (err) {
      if (err.status === 401) {
        setCurrentUser(null);
        setPortfolio(null);
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function initSession() {
      try {
        const user = await fetchCurrentUser();
        setCurrentUser(user);

        if (user) {
          await loadPortfolio();
        } else {
          setLoading(false);
        }
      } catch (err) {
        setAuthError(err.message);
        setLoading(false);
      } finally {
        setAuthResolved(true);
      }
    }

    initSession();
  }, [loadPortfolio]);

  async function handleCreate(data) {
    await createHolding(data);
    setShowForm(false);
    await loadPortfolio();
  }

  async function handleUpdateById(id, data) {
    await updateHolding(id, data);
    await loadPortfolio();
  }

  async function handleDelete(id) {
    if (!window.confirm('¿Eliminar este registro de compra? Usá "Vender" para registrar una venta.')) return;
    await deleteHolding(id);
    await loadPortfolio();
  }

  async function handleSell(id, data) {
    await sellHolding(id, data);
    await loadPortfolio();
  }

  async function handleLogin(credentials) {
    setAuthLoading(true);
    setAuthError('');
    try {
      const user = await login(credentials);
      setCurrentUser(user);
      await loadPortfolio();
      return user;
    } catch (err) {
      setAuthError(err.message);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleRegister(credentials) {
    setAuthLoading(true);
    setAuthError('');
    try {
      const user = await register(credentials);
      setCurrentUser(user);
      await loadPortfolio();
      return user;
    } catch (err) {
      setAuthError(err.message);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await logout();
    setCurrentUser(null);
    setPortfolio(null);
    setShowForm(false);
    setError('');
  }

  if (!authResolved) {
    return (
      <div className="auth-page">
        <p className="loading">Inicializando sesion...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthPage
        onLogin={handleLogin}
        onRegister={handleRegister}
        loading={authLoading}
        error={authError}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="logo">Trako</span>
          <span className="tagline">Seguimiento de cartera de CEDEARs</span>
        </div>

        <nav className="sidebar-nav" aria-label="Navegacion principal">
          <button
            type="button"
            className={`sidebar-link ${currentView === 'dashboard' ? 'active' : ''}`}
            onClick={() => setCurrentView('dashboard')}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={`sidebar-link ${currentView === 'detalle' ? 'active' : ''}`}
            onClick={() => setCurrentView('detalle')}
          >
            Detalle
          </button>
        </nav>

        <div className="sidebar-session">
          <span className="sidebar-session-label">Sesion activa</span>
          <span className="sidebar-session-email">{currentUser.email}</span>
          <button type="button" className="btn btn-ghost sidebar-logout" onClick={handleLogout}>
            Cerrar sesion
          </button>
        </div>
      </aside>

      <div className="app">
        <header className="header">
          <div className="header-brand">
            <span className="page-title">
              {currentView === 'dashboard' ? 'Dashboard' : 'Detalle'}
            </span>
            <span className="tagline">
              {currentView === 'dashboard'
                ? 'Resumen consolidado de la cartera'
                : 'Compras y movimientos por CEDEAR'}
            </span>
          </div>
          <div className="header-actions">
            {!loading && portfolio && (
              <CurrencyToggle
                value={displayCurrency}
                onChange={setDisplayCurrency}
                mepRate={portfolio.mepRate}
              />
            )}
            <button
              className="btn btn-primary"
              onClick={() => {
                setCurrentView('detalle');
                setShowForm((v) => !v);
              }}
            >
              {showForm ? 'Cerrar' : '+ Agregar CEDEAR'}
            </button>
          </div>
        </header>

        <main className="main">
          {error && (
            <div className="alert alert-error">
              {error}
              <button onClick={loadPortfolio}>Reintentar</button>
            </div>
          )}

          {loading ? (
            <p className="loading">Cargando cartera...</p>
          ) : (
            portfolio && (
              <>
                <PortfolioSummary
                  holdings={portfolio.holdings}
                  displayCurrency={displayCurrency}
                  mepRate={portfolio.mepRate}
                  totalRealizedGainLoss={portfolio.totalRealizedGainLoss}
                  salesCount={portfolio.salesCount}
                />

                {currentView === 'dashboard' && (
                  <>
                    <section className="dashboard-grid">
                      <AllocationChart
                        holdings={portfolio.holdings}
                        displayCurrency={displayCurrency}
                        mepRate={portfolio.mepRate}
                      />
                      <PortfolioProgressChart
                        holdings={portfolio.holdings}
                        displayCurrency={displayCurrency}
                        mepRate={portfolio.mepRate}
                      />
                    </section>
                  </>
                )}

                {currentView === 'detalle' && (
                  <>
                    {showForm && (
                      <HoldingForm onSubmit={handleCreate} onCancel={() => setShowForm(false)} />
                    )}

                    <section className="holdings-section">
                      <h2>Activos</h2>
                      <HoldingsTable
                        holdings={portfolio.holdings}
                        displayCurrency={displayCurrency}
                        mepRate={portfolio.mepRate}
                        onUpdate={handleUpdateById}
                        onSell={handleSell}
                        onDelete={handleDelete}
                      />
                    </section>

                    <SalesHistory
                      sales={portfolio.sales}
                      displayCurrency={displayCurrency}
                      mepRate={portfolio.mepRate}
                    />
                  </>
                )}
              </>
            )
          )}
        </main>
      </div>
    </div>
  );
}
