import { AlertCircle, Home } from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "wouter";

// Hosting answers this path with HTTP 404 while still serving the app.
const NOT_FOUND_PATH = "/404";

// Render for unknown routes and for items the server confirmed missing.
// The redirect is irreversible: never render while loading, on other errors, or before auth resolves.
export default function NotFound() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);

    // Full-page navigation: a client-side route change sends no request, so no 404 status.
    if (window.location.pathname.replace(/\/$/, "") !== NOT_FOUND_PATH) {
      window.location.replace(NOT_FOUND_PATH);
    }

    return () => robots.remove();
  }, []);

  const handleGoHome = () => {
    setLocation("/");
  };

  return (
    <div className="grid-bg flex min-h-screen w-full items-center justify-center bg-background px-4">
      <div className="panel w-full max-w-lg p-8 text-center">
        <div className="label label-acid mb-4 flex items-center justify-center gap-2">
          <AlertCircle className="h-3.5 w-3.5" />
          error 404 · ruta inexistente
        </div>
        <div className="num text-[64px] font-bold leading-none text-acid">404</div>
        <h1 className="mt-3 text-[18px] font-semibold text-ink">Ese dato no está en el tablero.</h1>
        <p className="mx-auto mt-2 max-w-sm text-[11px] leading-relaxed text-mute">
          La página que buscás no existe o cambió de dirección. Volvé al inicio para seguir comparando precios y
          series de memoria RAM.
        </p>
        <div id="not-found-button-group" className="mt-6 flex justify-center">
          <button
            onClick={handleGoHome}
            className="inline-flex items-center gap-2 border border-acid bg-acid px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-background transition-opacity hover:opacity-90"
          >
            <Home className="h-3.5 w-3.5" />
            Ir al dashboard
          </button>
        </div>
        <div className="mt-6 border-t border-line pt-3 text-[9px] uppercase tracking-[0.14em] text-dim">
          RAM.AR · observatorio de memoria
        </div>
      </div>
    </div>
  );
}
