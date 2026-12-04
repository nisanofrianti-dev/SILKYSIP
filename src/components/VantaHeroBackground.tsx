"use client";

import { useEffect, useRef, useState } from "react";

interface VantaEffect {
  destroy: () => void;
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

export function VantaHeroBackground() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const effectRef = useRef<VantaEffect | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function initVanta() {
      if (!containerRef.current) return;
      if (!isWebGLAvailable()) {
        setFallbackActive(true);
        return;
      }

      try {
        const THREE = await import("three");
        // Vanta expects window.THREE
        (window as unknown as { THREE: typeof THREE }).THREE = THREE;
        const vantaModule = await import("vanta/dist/vanta.net.min");
        const NET = vantaModule.default;

        if (cancelled || !containerRef.current) return;

        effectRef.current = NET({
          el: containerRef.current,
          THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200.0,
          minWidth: 200.0,
          scale: 1.0,
          scaleMobile: 1.0,
          color: 0xc67d38, // Brand Caramel
          backgroundColor: 0xfaf7f2, // Brand Cream
          points: 8.0,
          maxDistance: 21.0,
          spacing: 19.0,
          showDots: true,
        });
      } catch {
        if (!cancelled) {
          setFallbackActive(true);
        }
      }
    }

    initVanta();

    return () => {
      cancelled = true;
      if (effectRef.current) {
        try {
          effectRef.current.destroy();
        } catch {
          // ignore cleanup errors
        }
        effectRef.current = null;
      }
    };
  }, []);

  return (
    <div
      className="absolute inset-0 -z-10 overflow-hidden pointer-events-none bg-brand-cream"
      aria-hidden="true"
    >
      {/* Ambient warm glow base so hero always feels rich even before/without WebGL */}
      <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-brand-caramel/12 blur-3xl" />
      <div className="absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full bg-brand-amber/15 blur-3xl" />
      <div
        ref={containerRef}
        className="w-full h-full opacity-35 transition-opacity duration-700"
      />
      {fallbackActive && (
        <div className="absolute inset-0 bg-gradient-to-br from-brand-cream/85 via-brand-ivory/75 to-brand-latte/45" />
      )}
      {/* Soft cream readability overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-brand-cream/40 via-transparent to-brand-cream/95" />
    </div>
  );
}
