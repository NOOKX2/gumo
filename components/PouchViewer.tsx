"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { preload } from "react-dom";
import { BRAND } from "@/lib/brand";

/**
 * Interactive 3D pouch. Shows nothing until the GLB is ready (no PNG flash).
 * Static children are only used as a permanent fallback when WebGL /
 * model-viewer is unavailable or the user has Save-Data on. Drag spins
 * left/right only — vertical tilt is locked.
 */
export function PouchViewer({ children }: { children: ReactNode }) {
  // Hint the browser to fetch the GLB early (deduped across renders/SSR).
  preload(BRAND.pouchModel, { as: "fetch", crossOrigin: "anonymous" });

  const ref = useRef<HTMLElement | null>(null);
  const [mode, setMode] = useState<"boot" | "3d" | "fallback">("boot");
  const [loaded, setLoaded] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  // Zoom is only active while the user is pressing/dragging, so page scroll is never hijacked.
  const [zoomOn, setZoomOn] = useState(false);

  useEffect(() => {
    const saveData =
      (navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection?.saveData === true;
    if (saveData) {
      setMode("fallback");
      return;
    }

    let cancelled = false;
    import("@google/model-viewer")
      .then(() => {
        if (cancelled) return;
        setReduceMotion(
          window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        );
        setMode("3d");
      })
      .catch(() => {
        if (!cancelled) setMode("fallback");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (mode !== "3d" || !el) return;

    const markLoaded = () => setLoaded(true);
    // model-viewer exposes `loaded` once the model is ready.
    if ((el as HTMLElement & { loaded?: boolean }).loaded) {
      markLoaded();
      return;
    }
    const onError = () => setMode("fallback");
    el.addEventListener("load", markLoaded);
    el.addEventListener("error", onError);
    return () => {
      el.removeEventListener("load", markLoaded);
      el.removeEventListener("error", onError);
    };
  }, [mode]);

  return (
    <div className="relative h-full w-full">
      {/* PNG only when 3D cannot run — never as a loading poster. */}
      {mode === "fallback" && (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {children}
        </div>
      )}

      {mode === "3d" && (
        <model-viewer
          ref={ref}
          src={BRAND.pouchModel}
          alt="GUMO Daily pouch, 3D model"
          loading="eager"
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
          className="absolute inset-0 z-10 h-full w-full outline-none"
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
