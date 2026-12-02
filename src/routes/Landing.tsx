import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./Landing.css";

gsap.registerPlugin(ScrollTrigger);

const POSTER = "/media/landing/poster.webp";
const FILM = {
  desktop: "/media/landing/desktop.mp4",
  mobile: "/media/landing/mobile.mp4",
};
const CHAPTERS = [
  { end: 0.22, label: "ARRIVAL", image: "A NASA visualization of Landsat 9 above Earth." },
  { end: 0.38, label: "OBSERVATION", image: "A close view of the illustrative Landsat 9 spacecraft." },
  { end: 0.59, label: "PERSPECTIVE", image: "The camera moves away from a satellite to reveal Earth." },
  { end: 0.79, label: "FLOODPLAIN", image: "Actual Sentinel-2 before, after and analysis imagery of flooding in Sindh, Pakistan." },
  { end: 1, label: "DESTINATION", image: "The same illustrative spacecraft passes above Earth at the day-night boundary." },
];
const DESTINATIONS = [
  { to: "/methodology", title: "How it works" },
  { to: "/research", title: "What the evidence supports" },
  { to: "/data-sources", title: "Where the data comes from" },
  { to: "/about", title: "About the project" },
];

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const easeOut = (value: number) => 1 - (1 - value) ** 2;

function reveal(progress: number, from: number, inEnd: number, outStart: number, to: number) {
  const incoming = easeOut(clamp((progress - from) / (inEnd - from)));
  const outgoing = clamp((progress - outStart) / (to - outStart));
  return {
    opacity: incoming * (1 - outgoing),
    transform: `translate3d(0, ${24 * (1 - incoming) - 20 * outgoing}px, 0)`,
  };
}

function openingReveal(progress: number) {
  const outgoing = clamp((progress - 0.1) / 0.06);
  return { opacity: 1 - outgoing, transform: `translate3d(0, ${-20 * outgoing}px, 0)` };
}

function preloadImage(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve();
    image.onerror = () => reject(new Error(`Unable to load ${url}`));
    image.src = url;
    if (image.complete && image.naturalWidth) resolve();
  });
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

function Credits({ dialogRef }: { dialogRef: React.RefObject<HTMLDialogElement | null> }) {
  return (
    <dialog className="cinematic-credits" ref={dialogRef} aria-labelledby="cinematic-credits-title">
      <div className="cinematic-credits-head">
        <h2 id="cinematic-credits-title">Media credits</h2>
        <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close credits">×</button>
      </div>
      <p>Landsat 9 animations are illustrative NASA visualizations. Credit: NASA’s Goddard Space Flight Center; visualizer Ross K. Walter (SSAI). Landsat 9 is not the imagery source used by Sentinel’s flood analysis.</p>
      <p>Sindh before, after and analysis imagery comes from this project’s 2022 case study using Copernicus Sentinel-2 Level-2A data (European Union / ESA). Figures describe only its selected analysis window.</p>
      <p>Sentinel is an independent research project. NASA, USGS, ESA and Copernicus do not operate or endorse it.</p>
      <p>Typography uses Space Grotesk, Inter and IBM Plex Mono under the SIL Open Font License.</p>
      <p className="cinematic-credits-links">
        <a href="https://svs.gsfc.nasa.gov/14858/" target="_blank" rel="noreferrer">NASA SVS source ↗</a>
        <a href="https://dataspace.copernicus.eu/" target="_blank" rel="noreferrer">Copernicus data ↗</a>
        <a href="https://gsap.com/docs/v3/Plugins/ScrollTrigger/" target="_blank" rel="noreferrer">GSAP ScrollTrigger ↗</a>
        <a href="/media/landing/font-licenses/Space-Grotesk-OFL.txt">Space Grotesk license ↗</a>
        <a href="/media/landing/font-licenses/Inter-OFL.txt">Inter license ↗</a>
        <a href="/media/landing/font-licenses/IBM-Plex-Mono-OFL.txt">IBM Plex Mono license ↗</a>
      </p>
    </dialog>
  );
}

function ProjectIndex() {
  return (
    <section id="explore" className="cinematic-index" aria-labelledby="cinematic-index-title">
      <div className="cinematic-index-inner">
        <nav className="cinematic-index-nav" aria-label="Explore Sentinel">
          {DESTINATIONS.map(item => (
            <Link key={item.to} to={item.to} className="cinematic-index-link">
              <span className="cinematic-index-link-copy"><strong>{item.title}</strong></span>
              <span className="cinematic-index-arrow" aria-hidden="true">↗</span>
            </Link>
          ))}
        </nav>
        <div className="cinematic-index-heading">
          <h2 id="cinematic-index-title">Start with a real flood case.</h2>
          <p>See the observations first, then inspect how the result was measured.</p>
        </div>
        <div className="cinematic-index-feature">
          <Link to="/case-studies/sindh-2022" className="cinematic-index-image" aria-label="Explore the Sindh, Pakistan case study">
            <span className="cinematic-index-image-half"><img src="/case-studies/sindh-2022/before.jpg" alt="Selected area in Sindh before the 2022 monsoon floods" width="1200" height="800" loading="lazy" /><span>Before</span></span>
            <span className="cinematic-index-image-half"><img src="/case-studies/sindh-2022/after.jpg" alt="The same selected area in Sindh during the 2022 floods" width="1200" height="800" loading="lazy" /><span>After</span></span>
            <span className="cinematic-index-image-caption">Sindh, Pakistan · June–September 2022 · Copernicus Sentinel-2</span>
          </Link>
          <div className="cinematic-index-intro">
            <h3>Sindh, Pakistan</h3>
            <p>Compare two satellite observations of the same selected area. Then see the measured change, the source images, and what the analysis cannot establish.</p>
            <Link className="cinematic-index-primary" to="/case-studies/sindh-2022">Explore the Sindh case <span aria-hidden="true">↗</span></Link>
            <Link className="cinematic-index-app" to="/app">Analyze another area <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function StaticExperience({ dialogRef, startAtIndex = false }: { dialogRef: React.RefObject<HTMLDialogElement | null>; startAtIndex?: boolean }) {
  useEffect(() => {
    if (!startAtIndex) return;
    const frame = requestAnimationFrame(() => document.getElementById("explore")?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [startAtIndex]);

  const stills = [
    { image: POSTER, alt: "Illustrative Landsat 9 spacecraft above Earth", eyebrow: "01 — FLOOD OBSERVATION", title: "SENTINEL", text: "See floods from above. Compare satellite observations to understand where surface water has changed." },
    { image: "/media/landing/stills/exploration.webp", alt: "A close view of Landsat 9 above Earth", eyebrow: "02 — THE SPACECRAFT", title: "Every observation matters.", text: "Cloud cover, timing and resolution shape what an image can reveal." },
    { image: "/media/landing/stills/perspective.webp", alt: "Earth revealed beneath the illustrative satellite", eyebrow: "03 — THE ENVIRONMENT", title: "From orbit to floodplain.", text: "Sentinel compares two Copernicus Sentinel-2 observations of the same place." },
    { image: "/case-studies/sindh-2022/overlay.jpg", alt: "Sentinel-2 flood analysis overlay for Sindh, Pakistan, in 2022", eyebrow: "04 — THE CHANGE", title: "When water changes the map.", text: "In a selected Sindh analysis window, 111.1 km² of newly detected surface water appeared between June and September 2022." },
    { image: "/media/landing/stills/destination.webp", alt: "Landsat 9 passing over Earth at the day-night boundary", eyebrow: "05 — A NEW PERSPECTIVE", title: "See floods clearly.", text: "Explore surface-water change with Sentinel." },
  ];
  return (
    <main className="cinematic-static">
      <header className="cinematic-static-header"><span className="cinematic-brand">SENTINEL</span><a href="#explore">SKIP INTRO ↓</a></header>
      {stills.map((scene, index) => (
        <section className="cinematic-static-scene" key={scene.eyebrow}>
          <img src={scene.image} alt={scene.alt} loading={index === 0 ? "eager" : "lazy"} />
          <div className="cinematic-static-shade" />
          <div className="cinematic-static-copy">
            <span className="cinematic-eyebrow">{scene.eyebrow}</span>
            {index === 0 ? <h1>{scene.title}</h1> : <h2>{scene.title}</h2>}
            <p>{scene.text}</p>
            {index === stills.length - 1 && (
              <div className="cinematic-final-actions">
                <Link className="cinematic-cta" to="/app">Open Sentinel <span aria-hidden="true">↗</span></Link>
                <a className="cinematic-explore" href="#explore">Explore the project <span aria-hidden="true">↓</span></a>
              </div>
            )}
          </div>
        </section>
      ))}
      <ProjectIndex />
      <button className="cinematic-static-credits" type="button" onClick={() => dialogRef.current?.showModal()}>Credits</button>
      <Credits dialogRef={dialogRef} />
    </main>
  );
}

export default function Landing() {
  const reduced = useReducedMotion();
  const [skippedIntro, setSkippedIntro] = useState(false);
  const [filmSource] = useState(() => window.matchMedia("(max-width: 767px)").matches ? FILM.mobile : FILM.desktop);
  const [mediaFailed, setMediaFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [showLoader, setShowLoader] = useState(true);
  const [loaded, setLoaded] = useState(0);
  const [filmReady, setFilmReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const stageRef = useRef<HTMLElement>(null);
  const filmRef = useRef<HTMLVideoElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (reduced || skippedIntro) return;
    let cancelled = false;
    let settled = 0;
    const complete = () => { settled += 1; if (!cancelled) setLoaded(settled); };
    const video = filmRef.current;
    if (!video) return;
    let videoLoaded = false;
    let stopWaiting = () => undefined;
    const videoTask = new Promise<void>((resolve, reject) => {
      const loaded = () => { videoLoaded = true; resolve(); };
      const failed = () => reject(new Error("Cinematic film unavailable"));
      stopWaiting = () => {
        video.removeEventListener("loadeddata", loaded);
        video.removeEventListener("error", failed);
      };
      video.addEventListener("loadeddata", loaded, { once: true });
      video.addEventListener("error", failed, { once: true });
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) loaded();
      else video.load();
    });
    const tasks = [
      preloadImage(POSTER),
      videoTask,
      document.fonts.load('500 16px "Space Grotesk Variable"').then(() => undefined),
      document.fonts.load('400 16px "Inter Variable"').then(() => undefined),
      document.fonts.load('400 12px "IBM Plex Mono"').then(() => undefined),
    ];
    videoTask.then(() => { if (!cancelled) setFilmReady(true); }).catch(() => { if (!cancelled) setMediaFailed(true); });
    tasks.forEach((task) => { task.then(complete).catch(() => undefined); });
    Promise.allSettled(tasks).then((results) => {
      if (cancelled) return;
      if (results[1].status === "rejected") setMediaFailed(true);
      setReady(true);
    });
    const revealTimeout = window.setTimeout(() => { if (!cancelled) setReady(true); }, 4000);
    const failureTimeout = window.setTimeout(() => { if (!cancelled && !videoLoaded) setMediaFailed(true); }, 8000);
    return () => { cancelled = true; stopWaiting(); window.clearTimeout(revealTimeout); window.clearTimeout(failureTimeout); };
  }, [reduced, skippedIntro]);

  useEffect(() => {
    if (!ready) return;
    const timeout = window.setTimeout(() => setShowLoader(false), 450);
    return () => window.clearTimeout(timeout);
  }, [ready]);

  useEffect(() => {
    if (reduced || mediaFailed || skippedIntro || !filmReady || !stageRef.current || !filmRef.current) return;
    const stage = stageRef.current;
    const video = filmRef.current;
    video.pause();
    let wantedTime = 0;
    let seekFrame = 0;
    const seek = () => {
      seekFrame = 0;
      if (video.seeking || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      if (Math.abs(video.currentTime - wantedTime) > 1 / 30) video.currentTime = wantedTime;
    };
    const scheduleSeek = () => { if (!seekFrame) seekFrame = requestAnimationFrame(seek); };
    video.addEventListener("seeked", scheduleSeek);
    const handleError = () => setMediaFailed(true);
    video.addEventListener("error", handleError);
    const playhead = { progress: 0 };
    const tween = gsap.to(playhead, {
      progress: 1,
      ease: "none",
      onUpdate: () => {
        wantedTime = Math.min(video.duration - 1 / 30, playhead.progress * video.duration);
        scheduleSeek();
        setProgress(playhead.progress);
      },
      scrollTrigger: {
        trigger: stage,
        pin: true,
        start: "top top",
        end: () => `+=${Math.round(window.innerHeight * (window.innerWidth < 768 ? 4.2 : 6))}`,
        scrub: window.innerWidth < 768 ? 0.4 : 0.7,
        invalidateOnRefresh: true,
      },
    });
    return () => {
      cancelAnimationFrame(seekFrame);
      video.removeEventListener("seeked", scheduleSeek);
      video.removeEventListener("error", handleError);
      video.pause();
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [filmReady, reduced, mediaFailed, skippedIntro]);

  if (reduced || mediaFailed || skippedIntro) return <StaticExperience dialogRef={dialogRef} startAtIndex={skippedIntro} />;

  const chapterIndex = CHAPTERS.findIndex((chapter) => progress < chapter.end);
  const chapter = CHAPTERS[chapterIndex < 0 ? 4 : chapterIndex];
  const percent = Math.round(progress * 100);
  const finalActive = progress >= 0.95;
  const floodFrame = progress < 0.657 ? "BEFORE · 27 JUN 2022" : progress < 0.724 ? "AFTER · 10 SEP 2022" : "SURFACE WATER CHANGE";

  return (
    <main className="cinematic-landing">
      <section className="cinematic-stage" ref={stageRef} aria-label="Sentinel flood observation introduction">
        <img className="cinematic-poster" src={POSTER} alt="" aria-hidden="true" />
        <video ref={filmRef} className={`cinematic-film${filmReady ? " is-ready" : ""}`} src={filmSource} poster={POSTER} preload="auto" muted playsInline role="img" aria-label={chapter.image} />
        <div className="cinematic-shade" aria-hidden="true" />

        <header className="cinematic-header">
          <span className="cinematic-header-left">FLOOD OBSERVATION</span>
          <span className="cinematic-brand">SENTINEL</span>
          <a className="cinematic-skip" href="#explore" onClick={event => { event.preventDefault(); setSkippedIntro(true); }}>SKIP INTRO <span aria-hidden="true">↓</span></a>
        </header>

        <div className="cinematic-progress" aria-label={`${percent}% through introduction`}>
          <div className="cinematic-progress-track"><span style={{ transform: `scaleY(${progress})` }} /></div>
          <span className="cinematic-progress-number">{String(percent).padStart(2, "0")}%</span>
        </div>
        <div className="cinematic-mobile-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>

        <div className="cinematic-copy cinematic-copy-arrival" style={openingReveal(progress)} aria-hidden={progress > 0.16}>
          <span className="cinematic-eyebrow">01 — FLOOD OBSERVATION</span>
          <h1>SENTINEL</h1>
          <strong>See floods from above.</strong>
          <p>Compare satellite observations to understand where surface water has changed.</p>
        </div>

        <div className="cinematic-copy cinematic-copy-exploration" style={reveal(progress, 0.22, 0.25, 0.32, 0.36)} aria-hidden={progress < 0.22 || progress > 0.36}>
          <span className="cinematic-eyebrow">02 — THE SPACECRAFT</span>
          <h2><span>Every observation</span><span>matters.</span></h2>
          <p>Cloud cover, timing and resolution shape what a flood image can reveal.</p>
        </div>
        <div className="cinematic-annotation" style={reveal(progress, 0.22, 0.25, 0.33, 0.37)} aria-hidden={progress < 0.22 || progress > 0.37}>
          <span>ILLUSTRATIVE SPACECRAFT</span><b>LANDSAT 9</b><span>NASA / USGS</span><i /><span>ANALYSIS IMAGERY: SENTINEL-2</span>
        </div>

        <div className="cinematic-copy cinematic-copy-perspective" style={reveal(progress, 0.4, 0.43, 0.51, 0.56)} aria-hidden={progress < 0.4 || progress > 0.56}>
          <span className="cinematic-eyebrow">03 — THE ENVIRONMENT</span>
          <h2><span>From orbit</span><span>to floodplain.</span></h2>
          <p>Two observations of the same place can reveal where water appeared.</p>
        </div>

        <div className="cinematic-copy cinematic-copy-flood" style={reveal(progress, 0.6, 0.63, 0.755, 0.79)} aria-hidden={progress < 0.6 || progress > 0.79}>
          <span className="cinematic-eyebrow">04 — THE CHANGE</span>
          <h2><span>When water</span><span>changes the map.</span></h2>
          <p>Compare actual Copernicus Sentinel-2 imagery from the 2022 Sindh floods.</p>
          <div className="cinematic-stats">
            <div style={reveal(progress, 0.665, 0.69, 0.755, 0.79)}><strong>111.1 <small>km²</small></strong><span>NEWLY DETECTED WATER IN SELECTED WINDOW</span></div>
            <div style={reveal(progress, 0.715, 0.74, 0.755, 0.79)}><strong>98.1<small>%</small></strong><span>VALID COVERAGE IN SELECTED WINDOW</span></div>
          </div>
          <small className="cinematic-historical">Sindh, Pakistan · June–September 2022 · selected 212 km² window</small>
        </div>
        <span className="cinematic-image-label" style={{ opacity: progress >= 0.59 && progress < 0.79 ? 1 : 0 }} aria-hidden={progress < 0.59 || progress >= 0.79}>COPERNICUS SENTINEL-2 · {floodFrame}</span>

        <div className="cinematic-copy cinematic-copy-finale" style={{ ...reveal(progress, 0.88, 0.92, 1.01, 1.02), pointerEvents: finalActive ? "auto" : "none" }} aria-hidden={progress < 0.88}>
          <span className="cinematic-eyebrow">05 — A NEW PERSPECTIVE</span>
          <h2><span>See floods</span><span>clearly.</span></h2>
          <p>Explore surface-water change with Sentinel.</p>
          <div className="cinematic-final-actions" style={reveal(progress, 0.95, 0.96, 1.01, 1.02)}>
            <Link className="cinematic-cta" to="/app" tabIndex={finalActive ? 0 : -1}>Open Sentinel <span aria-hidden="true">↗</span></Link>
            <a className="cinematic-explore" href="#explore" tabIndex={finalActive ? 0 : -1}>Explore the project <span aria-hidden="true">↓</span></a>
          </div>
        </div>

        <div className="cinematic-chapter">{String(Math.max(0, chapterIndex) + 1).padStart(2, "0")} / 05 — {chapter.label}</div>
        <div className="cinematic-scroll-cue" style={{ opacity: progress < 0.07 ? 1 : 0 }} aria-hidden={progress >= 0.07}><span>SCROLL TO EXPLORE</span><i /></div>
        <button className="cinematic-credits-link" type="button" onClick={() => dialogRef.current?.showModal()} style={{ opacity: progress >= 0.88 ? 1 : 0, pointerEvents: progress >= 0.88 ? "auto" : "none" }} tabIndex={progress >= 0.88 ? 0 : -1}>Credits</button>

        {showLoader && <div className={`cinematic-loading${ready ? " is-ready" : ""}`} role="status" aria-label="Initializing experience">
          <a href="#explore" className="cinematic-loading-skip" onClick={event => { event.preventDefault(); setSkippedIntro(true); }}>SKIP INTRO ↓</a>
          <span className="cinematic-brand">SENTINEL</span>
          <div className="cinematic-loading-track"><span style={{ width: `${(loaded / 5) * 100}%` }} /></div>
          <span className="cinematic-eyebrow">INITIALIZING EXPERIENCE</span>
        </div>}
      </section>
      <ProjectIndex />
      <Credits dialogRef={dialogRef} />
    </main>
  );
}
