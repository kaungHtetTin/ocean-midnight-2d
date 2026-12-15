import { useEffect, useRef, useState } from "react";
import { moonPixels, moonState } from "../lib/moon";

let texturePromise: Promise<ImageData> | undefined;
function loadTexture() {
  texturePromise ??= (async () => {
    const image = new Image();
    image.src = import.meta.env.DEV ? "/brand/moon-map.jpg"
      : new URL("brand/moon-map.jpg", document.baseURI).href;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Moon texture canvas unavailable");
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  })().catch((error: unknown) => {
    texturePromise = undefined;
    throw error;
  });
  return texturePromise;
}

export function LiveMoon() {
  const [now, setNow] = useState(() => new Date());
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = moonState(now);
  const dateLabel = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Yangon", day: "numeric", month: "short", year: "numeric",
  }).format(now);
  const label = `${state.name} · ${(state.fraction * 100).toFixed(1)}% illuminated · ${dateLabel} (Myanmar time)`;

  useEffect(() => {
    const refresh = () => setNow(new Date());
    const visible = () => { if (!document.hidden) refresh(); };
    const timer = window.setInterval(refresh, 60 * 60 * 1000);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);

  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    let cancelled = false;
    const current = moonState(now);
    const draw = (texture?: ImageData) => {
      if (!cancelled) ctx.putImageData(new ImageData(moonPixels(node.width, current, texture), node.width, node.height), 0, 0);
    };
    draw();
    void loadTexture().then(draw).catch(() => { /* Keep the calculated disk if the texture fails. */ });
    return () => { cancelled = true; };
  }, [now]);

  return (
    <span className="mascot hero-mascot live-moon" role="img" aria-label={label} title={label}>
      <span className="moon-cloud moon-cloud-back" aria-hidden="true" />
      <canvas ref={canvas} width={320} height={320} aria-hidden="true" />
      <span className="moon-cloud moon-cloud-front" aria-hidden="true" />
      <span className="moon-cloud moon-cloud-wisp" aria-hidden="true" />
    </span>
  );
}
