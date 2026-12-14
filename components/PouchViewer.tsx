"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BRAND } from "@/lib/brand";

/**
 * Interactive 3D pouch. Children (the static PNG) are shown until the GLB has
 * loaded, and permanently on reduced-data connections or when WebGL /
 * model-viewer is unavailable. Drag spins left/right only — vertical tilt
 * is locked.
 */
export function PouchViewer({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  // Zoom is only active while the user is pressing/dragging, so page scroll is never hijacked.
  const [zoomOn, setZoomOn] = useState(false);

  useEffect(() => {
    const saveData =
      (navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection?.saveData === true;
    if (saveData) return;

    let cancelled = false;
    import("@google/model-viewer")
      .then(() => {
        if (cancelled) return;
        setReduceMotion(
          window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        );
        setEnabled(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    const onLoad = () => {
      setLoaded(true);
    };
    el.addEventListener("load", onLoad);
    return () => el.removeEventListener("load", onLoad);
  }, [enabled]);

  return (
    <div className="relative h-full w-full">
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-700"
        style={{ opacity: loaded ? 0 : 1 }}
        aria-hidden={loaded}
      >
        {children}
      </div>

      {enabled && (
        <model-viewer
          ref={ref}
          src={BRAND.pouchModel}
          alt="GUMO Daily pouch, 3D model"
          loading="lazy"
          reveal="auto"
          camera-controls=""
          auto-rotate={reduceMotion ? undefined : ""}
          auto-rotate-delay="800"
          rotation-per-second="12deg"
          disable-zoom={zoomOn ? undefined : ""}
          // Lock phi (vertical) so drag only spins left/right.
          min-camera-orbit="auto 84deg 55%"
          max-camera-orbit="auto 84deg auto"
          onPointerDown={() => setZoomOn(true)}
          onPointerLeave={() => setZoomOn(false)}
          disable-pan=""
          interaction-prompt="none"
          touch-action="none"
          camera-orbit="-18deg 84deg auto"
          field-of-view="22deg"
          environment-image="neutral"
          tone-mapping="neutral"
          exposure="1"
          environment-intensity="0.45"
          shadow-intensity="0.15"
          shadow-softness="1"
          className="absolute inset-0 z-10 h-full w-full outline-none transition-opacity duration-700"
          style={{
            opacity: loaded ? 1 : 0,
            pointerEvents: loaded ? "auto" : "none",
            cursor: loaded ? "grab" : "default",
            background: "transparent",
            ["--poster-color" as string]: "transparent",
          }}
        />
      )}
    </div>
  );
}
