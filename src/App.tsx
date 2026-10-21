/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HashRouter as Router, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Component, ErrorInfo, ReactNode, useState, useEffect, lazy, Suspense } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { SearchBar } from './components/SearchBar';
import { Home } from './pages/Home';
import { limparBase64LegadoLocalStorage } from './utils/imageOptimizer';
import { apiLimparLocalStorageLegado } from './services/apiConfig';
import { Building2 } from 'lucide-react';

const Administration = lazy(() => import('./pages/Administration').then(m => ({ default: m.Administration })));
const Contactos = lazy(() => import('./pages/Contactos').then(m => ({ default: m.Contactos })));
const Sobre = lazy(() => import('./pages/Sobre').then(m => ({ default: m.Sobre })));
const AdminPage = lazy(() => import('./pages/admin/AdminPage').then(m => ({ default: m.AdminPage })));
const Diagnostico = lazy(() => import('./pages/Diagnostico').then(m => ({ default: m.Diagnostico })));

const PageLoader = () => (
  <div className="min-h-[40vh] flex flex-col items-center justify-center p-8 space-y-3">
    <div className="w-8 h-8 border-3 border-[#1054A3] border-t-transparent rounded-full animate-spin"></div>
    <span className="text-xs text-slate-500 font-medium tracking-wide">A carregar dados municipais...</span>
  </div>
);

interface ErrorBoundaryProps {
  children?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Portal Error Boundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    try {
      localStorage.clear();
    } catch {
      // ignore
    }
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 text-slate-800">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center space-y-4 border border-slate-200">
            <div className="w-16 h-16 bg-blue-50 text-[#1054A3] rounded-full flex items-center justify-center mx-auto">
              <Building2 className="w-8 h-8 text-[#1054A3]" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">Portal Municipal de Cacuaco</h2>
            <p className="text-sm text-slate-600">
              Ocorreu uma pequena instabilidade ao carregar os dados locais. Clique abaixo para restaurar e recarregar o portal.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <button 
                onClick={() => window.location.reload()}
                className="w-full py-2.5 bg-[#1054A3] hover:bg-[#0D4485] text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer"
              >
                Recarregar Página
              </button>
              <button 
                onClick={this.handleReset}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-all cursor-pointer"
              >
                Limpar Cache e Reiniciar
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppContent() {
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Sanitização de desempenho e remoção estrita de dados legados do sistema no localStorage
    apiLimparLocalStorageLegado();
    limparBase64LegadoLocalStorage();
  }, []);

  // Requisito 5.16: Isolamento da Área Administrativa
  // Se a rota for /admin ou /admin/*, renderiza diretamente o painel administrativo sem Navbar/Footer do site público.
  const isAdminRoute = location.pathname === '/admin' || location.pathname.startsWith('/admin/');
  if (isAdminRoute) {
    return (
      <Suspense fallback={<PageLoader />}>
        <AdminPage />
      </Suspense>
    );
  }

  return (
    <div 
      className="min-h-screen text-[#212529] flex flex-col justify-between font-sans selection:bg-[#1054A3]/10 selection:text-[#1054A3] relative bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: "url('/IMG-20260703-WA0032.webp')" }}
    >
      {/* Semi-transparent overlay for maximum contrast and readability */}
      <div className="absolute inset-0 bg-[#F8FAFC]/94 pointer-events-none z-0"></div>

      <div className="relative z-10 flex-grow flex flex-col justify-between">
        {/* Fixed top navigation and mobile sidebar */}
        <Navbar onOpenSearch={() => setSearchOpen(true)} />

        {/* Main content body frame */}
        <main className="flex-grow">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/sobre" element={<Sobre />} />
              <Route path="/administracao" element={<Administration />} />
              <Route path="/contactos" element={<Contactos />} />
              <Route path="/diagnostico" element={<Diagnostico />} />
              <Route path="/cmpc" element={<Navigate to="/contactos?tab=cmpc" replace />} />
              <Route path="/servicos/*" element={<Navigate to="/" replace />} />
              {/* Catch-all route to redirect back to home */}
              <Route path="*" element={<Home />} />
            </Routes>
          </Suspense>
        </main>

        {/* Global institutional footer */}
        <Footer />

        {/* Global modal search bar */}
        <SearchBar 
          isOpen={searchOpen} 
          onClose={() => setSearchOpen(false)} 
          onNavigate={(path) => navigate(path)} 
        />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AppContent />
      </Router>
    </ErrorBoundary>
  );
}
