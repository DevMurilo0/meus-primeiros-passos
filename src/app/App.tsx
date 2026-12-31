import { Component, lazy, Suspense, useEffect, type ReactNode } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { school } from "../config/school";
import Home from "../pages/Home";
const SchoolPortal = lazy(() => import("../pages/SchoolPortal"));
const FamilyPortal = __MPP_REAL__ ? lazy(() => import("../features/real/RealPortal")) : lazy(() => import("../pages/FamilyPortal"));
const Portal = __MPP_REAL__ ? lazy(() => import("../features/real/RealPortal")) : lazy(() => import("../pages/Portal"));
class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="standalone" id="main">
        <h1>Vamos tentar mais uma vez?</h1>
        <p>Não foi possível abrir esta tela.</p>
        <button className="button" onClick={() => window.location.reload()}>
          Recarregar
        </button>
        <a href={document.documentElement.dataset.previewBase?"#/":"/"}>Voltar ao site</a>
      </main>
    ) : (
      this.props.children
    );
  }
}
export default function App() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    document.title = `${pathname.startsWith("/portal-aluno") ? "Portal do Aluno · " : pathname === "/portal-escolar" ? "Portal Escolar · " : pathname.startsWith("/portal") ? "Portal do Professor · " : ""}${school.name}`;
    const section = document.getElementById(hash.slice(1));
    if (section) section.scrollIntoView({ behavior: 'instant' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return (
    <ErrorBoundary>
      <a href="#main" className="skip-link">
        Pular para o conteúdo
      </a>
      <Suspense
        fallback={
          <div className="page-loading" role="status">
            <span className="loading-mark" />
            Abrindo novos caminhos…
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/portal-escolar" element={<SchoolPortal />} />
          <Route path="/portal-aluno/:section?" element={<FamilyPortal />} />
          <Route path="/portal/*" element={<Portal />} />
          <Route
            path="*"
            element={
              <main className="standalone" id="main">
                <h1>Este caminho ainda não existe.</h1>
                <Link className="button" to="/">
                  Voltar ao início
                </Link>
              </main>
            }
          />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
