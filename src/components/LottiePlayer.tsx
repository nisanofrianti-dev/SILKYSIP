"use client";

import { useEffect, useRef, useState } from "react";
import type { AnimationItem } from "lottie-web";
import { cn } from "@/lib/utils";

interface LottiePlayerProps {
  src: string;
  className?: string;
  speed?: number;
  ariaLabel?: string;
  fallback?: React.ReactNode;
}

export function LottiePlayer({
  src,
  className = "w-16 h-16",
  speed = 0.55,
  ariaLabel = "Animasi fitur SILKY & SIP",
  fallback = null,
}: LottiePlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [ready, setReady] = useState(false);

  // Lazy load when in viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "160px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible || !containerRef.current) return;

    let anim: AnimationItem | null = null;
    let cancelled = false;

    async function loadAnimation() {
      try {
        const lottie = (await import("lottie-web")).default;
        const response = await fetch(src);
        if (!response.ok) return;
        const animationData = await response.json();

        if (cancelled || !containerRef.current) return;

        containerRef.current.innerHTML = "";
        const loaded = lottie.loadAnimation({
          container: containerRef.current,
          renderer: "svg",
          loop: true,
          autoplay: true,
          animationData,
        });
        anim = loaded;
        loaded.setSpeed(speed);
        if (containerRef.current.querySelector("svg")) {
          setReady(true);
        } else {
          loaded.addEventListener("DOMLoaded", () => {
            if (!cancelled) setReady(true);
          });
        }
      } catch {
        if (!cancelled) setReady(false);
      }
    }

    loadAnimation();

    return () => {
      cancelled = true;
      if (anim) {
        anim.destroy();
      }
    };
  }, [isVisible, src, speed]);

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={cn("relative flex items-center justify-center", className)}
    >
      <div
        ref={containerRef}
        className={cn(
          "w-full h-full transition-opacity duration-300",
          ready ? "opacity-100" : "opacity-0"
        )}
      />
      {!ready && fallback && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {fallback}
        </div>
      )}
    </div>
  );
}
