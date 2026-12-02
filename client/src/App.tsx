import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";

const Home = lazy(() => import("./pages/Home"));
const Comparador = lazy(() => import("./pages/Comparador"));
const Historico = lazy(() => import("./pages/Historico"));
const Internacional = lazy(() => import("./pages/Internacional"));
const Insights = lazy(() => import("./pages/Insights"));
const Metodologia = lazy(() => import("./pages/Metodologia"));

function LoadingScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <span className="grid h-10 w-10 place-items-center bg-acid text-[15px] font-extrabold text-background">
          R/
        </span>
        <span className="text-[10px] uppercase tracking-[0.25em] text-mute">
          cargando observatorio<span className="blink text-acid">_</span>
        </span>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Switch>
        <Route path={"/"} component={Home} />
        <Route path={"/comparador"} component={Comparador} />
        <Route path={"/historico"} component={Historico} />
        <Route path={"/internacional"} component={Internacional} />
        <Route path={"/insights"} component={Insights} />
        <Route path={"/metodologia"} component={Metodologia} />
        <Route path={"/404"} component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark" switchable>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
