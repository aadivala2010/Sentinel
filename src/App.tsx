import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Landing from "./routes/Landing";

const AppPage = lazy(() => import("./routes/AppPage"));
const Methodology = lazy(() => import("./routes/Methodology"));
const Research = lazy(() => import("./routes/Research"));
const DataSources = lazy(() => import("./routes/DataSources"));
const CaseStudyDetail = lazy(() => import("./routes/CaseStudyDetail"));
const CaseStudyIndex = lazy(() => import("./routes/CaseStudyIndex"));
const About = lazy(() => import("./routes/About"));
const NotFound = lazy(() => import("./routes/NotFound"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050608]">
      <div className="mono flex items-center gap-3 text-[10px] tracking-[0.22em] text-[#9ca3af] uppercase">
        <span className="h-1.5 w-1.5 rounded-full bg-[#64c8e7]" style={{ animation: "pulse-dot 1.4s ease-in-out infinite" }} />
        Initialising
      </div>
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app" element={<AppPage />} />
          <Route path="/methodology" element={<Methodology />} />
          <Route path="/research" element={<Research />} />
          <Route path="/data-sources" element={<DataSources />} />
          <Route path="/case-studies" element={<CaseStudyIndex />} />
          <Route path="/case-studies/:slug" element={<CaseStudyDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}
