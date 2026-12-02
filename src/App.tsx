import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Landing from "./routes/Landing";
import Home from "./routes/Home";

const AppPage = lazy(() => import("./routes/AppPage"));
const Methodology = lazy(() => import("./routes/Methodology"));
const Research = lazy(() => import("./routes/Research"));
const DataSources = lazy(() => import("./routes/DataSources"));
const CaseStudies = lazy(() => import("./routes/CaseStudies"));
const About = lazy(() => import("./routes/About"));
const NotFound = lazy(() => import("./routes/NotFound"));

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    if (!hash) return;
    const scrollToSection = () => {
      const target = document.getElementById(hash.slice(1));
      if (!target) return false;
      target.scrollIntoView();
      return true;
    };
    if (scrollToSection()) return;
    const observer = new MutationObserver(() => {
      if (scrollToSection()) {
        observer.disconnect();
        window.clearTimeout(timeout);
      }
    });
    const timeout = window.setTimeout(() => observer.disconnect(), 5000);
    observer.observe(document.getElementById("root") ?? document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, [pathname, hash]);
  return null;
}

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f0f2ed] text-[#53666a]">
      <p className="text-[14px]">Loading Sentinel…</p>
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/intro" element={<Landing />} />
          <Route path="/app" element={<AppPage />} />
          <Route path="/methodology" element={<Methodology />} />
          <Route path="/research" element={<Research />} />
          <Route path="/data-sources" element={<DataSources />} />
          <Route path="/case-studies" element={<CaseStudies />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}
