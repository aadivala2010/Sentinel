/** Adapted from GSAP's imageSequenceScrub helper: a playhead selects a canvas
 * frame, but nearby images are loaded on demand instead of all at once.
 * https://gsap.com/docs/v3/HelperFunctions/helpers/imageSequenceScrub/
 */

export type MediaVariant = "desktop" | "mobile";

export interface LandingManifest {
  clips: Record<string, {
    variants: Record<MediaVariant, { path: string; frameCount: number }>;
  }>;
}

interface Segment {
  start: number;
  end: number;
  clip?: string;
  still?: string;
}

const segments: Segment[] = [
  { start: 0, end: 0.2, clip: "arrival" },
  { start: 0.2, end: 0.38, clip: "exploration" },
  { start: 0.38, end: 0.53, clip: "perspective" },
  { start: 0.53, end: 0.58, clip: "orbital-motion" },
  { start: 0.58, end: 0.655, still: "/case-studies/sindh-2022/before.jpg" },
  { start: 0.655, end: 0.715, still: "/case-studies/sindh-2022/after.jpg" },
  { start: 0.715, end: 0.8, still: "/case-studies/sindh-2022/overlay.jpg" },
  { start: 0.8, end: 1, clip: "destination" },
];

function frameUrl(path: string, index: number): string {
  return `${path}${String(index).padStart(4, "0")}.webp`;
}

export function createCinematicFrames(
  canvas: HTMLCanvasElement,
  manifest: LandingManifest,
  variant: MediaVariant,
) {
  const context = canvas.getContext("2d");
  if (!context) return null;

  const cache = new Map<string, HTMLImageElement>();
  const loading = new Map<string, HTMLImageElement>();
  const failed = new Set<string>();
  const maxFrames = variant === "desktop" ? 18 : 24;
  let queue: string[] = [];
  let currentProgress = 0;
  let currentUrl = "";
  let lastDrawnUrl = "";
  let lastImage: HTMLImageElement | null = null;
  let disposed = false;

  function draw(image: HTMLImageElement, url: string, force = false) {
    if (!force && lastDrawnUrl === url) return;
    const width = canvas.width;
    const height = canvas.height;
    const sourceWidth = image.naturalWidth;
    const sourceHeight = image.naturalHeight;
    if (!width || !height || !sourceWidth || !sourceHeight) return;

    const isFlood = url.includes("/case-studies/");
    const portrait = width / height < 1.2;
    const ratio = isFlood || portrait
      ? Math.min(width / sourceWidth, height / sourceHeight)
      : Math.max(width / sourceWidth, height / sourceHeight);
    const drawnWidth = sourceWidth * ratio;
    const drawnHeight = sourceHeight * ratio;
    const x = isFlood && !portrait ? width - drawnWidth : (width - drawnWidth) / 2;
    const y = (height - drawnHeight) / 2;

    context!.fillStyle = "#020304";
    context!.fillRect(0, 0, width, height);
    context!.imageSmoothingEnabled = true;
    context!.imageSmoothingQuality = "high";
    context!.drawImage(image, x, y, drawnWidth, drawnHeight);
    lastDrawnUrl = url;
    lastImage = image;
  }

  function drawCurrent() {
    const exact = cache.get(currentUrl);
    if (exact) {
      cache.delete(currentUrl);
      cache.set(currentUrl, exact);
      draw(exact, currentUrl);
      return;
    }
    // Keep the current image until the destination is ready. A nearby decoded
    // frame is useful when someone scrolls faster than the network can load.
    if (currentUrl.endsWith(".webp")) {
      const path = currentUrl.slice(0, currentUrl.lastIndexOf("/") + 1);
      const index = Number(currentUrl.slice(-9, -5));
      for (let distance = 1; distance <= 8; distance++) {
        for (const candidate of [index - distance, index + distance]) {
          if (candidate < 0) continue;
          const url = frameUrl(path, candidate);
          const image = cache.get(url);
          if (image) {
            draw(image, url);
            return;
          }
        }
      }
    }
  }

  function pump() {
    while (!disposed && loading.size < 4 && queue.length) {
      const url = queue.shift()!;
      if (cache.has(url) || loading.has(url) || failed.has(url)) continue;
      const image = new Image();
      image.decoding = "async";
      loading.set(url, image);
      image.onload = () => {
        loading.delete(url);
        if (disposed) return;
        cache.set(url, image);
        while (cache.size > maxFrames) cache.delete(cache.keys().next().value!);
        drawCurrent();
        pump();
      };
      image.onerror = () => {
        loading.delete(url);
        failed.add(url);
        pump();
      };
      image.src = url;
    }
  }

  function frameAt(progress: number) {
    const segment = segments.find((part) => progress < part.end) ?? segments.at(-1)!;
    if (segment.still) return { segment, url: segment.still, index: 0 };
    const variantInfo = manifest.clips[segment.clip!]?.variants[variant];
    if (!variantInfo) return null;
    const end = segment.clip === "destination" ? 0.96 : segment.end;
    const local = Math.min(progress, end);
    const fraction = Math.max(0, Math.min(1, (local - segment.start) / (end - segment.start)));
    const index = Math.round(fraction * (variantInfo.frameCount - 1));
    return { segment, url: frameUrl(variantInfo.path, index), index };
  }

  function render(progress: number) {
    if (disposed) return;
    currentProgress = Math.max(0, Math.min(1, progress));
    const frame = frameAt(currentProgress);
    if (!frame) return;
    currentUrl = frame.url;
    drawCurrent();

    const wanted = [frame.url];
    if (frame.segment.clip) {
      const source = manifest.clips[frame.segment.clip].variants[variant];
      for (const offset of [-1, 1, -2, 2, -4, 4, -8, 8]) {
        const index = frame.index + offset;
        if (index >= 0 && index < source.frameCount) wanted.push(frameUrl(source.path, index));
      }
    }
    const next = segments.find((part) => part.start > currentProgress);
    if (next && next.start - currentProgress < 0.04) {
      wanted.push(next.still ?? frameUrl(manifest.clips[next.clip!].variants[variant].path, 0));
    }
    queue = [...new Set(wanted)].filter((url) => !cache.has(url) && !loading.has(url) && !failed.has(url));
    pump();
  }

  function resize() {
    if (disposed) return;
    const bounds = canvas.getBoundingClientRect();
    const cap = variant === "desktop" ? 1.5 : 1.25;
    const ratio = Math.min(window.devicePixelRatio || 1, cap);
    const width = Math.round(bounds.width * ratio);
    const height = Math.round(bounds.height * ratio);
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    const previousUrl = lastDrawnUrl;
    lastDrawnUrl = "";
    if (cache.has(currentUrl)) draw(cache.get(currentUrl)!, currentUrl, true);
    else if (lastImage) draw(lastImage, previousUrl, true);
    render(currentProgress);
  }

  return {
    render,
    resize,
    dispose() {
      disposed = true;
      queue = [];
      loading.forEach((image) => { image.onload = null; image.onerror = null; image.src = ""; });
      loading.clear();
      cache.clear();
      lastImage = null;
    },
  };
}
