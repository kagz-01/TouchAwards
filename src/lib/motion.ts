import { useEffect, useRef, useState } from "react";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Tracks whether the viewport has scrolled past `threshold` pixels.
 * Uses passive scroll listeners for translucent header transitions.
 */
export function useScrolled(threshold = 12): boolean {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => {
      const next = window.scrollY > threshold;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [threshold]);

  return scrolled;
}

/**
 * Cross-browser IntersectionObserver scroll-reveal hook.
 * Elements stay visible on SSR or when reduced motion is enabled; otherwise they
 * arm synchronously and animate cleanly once intersecting (never stuck hidden).
 */
export function useScrollRevealRef<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      element.dataset.revealed = "true";
      return;
    }

    const rect = element.getBoundingClientRect();
    const alreadyInOrPastViewport = rect.top <= window.innerHeight * 0.96;
    if (alreadyInOrPastViewport) {
      element.dataset.revealed = "true";
      return;
    }

    element.dataset.revealReady = "true";
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight) {
            element.dataset.revealed = "true";
            observer.unobserve(element);
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -36px 0px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return ref;
}

/**
 * Lightweight GPU-only vertical scroll parallax for desktop media frames.
 * Writes `--scroll-parallax-y` on the ref via requestAnimationFrame with zero re-renders.
 */
export function useVerticalParallaxRef<T extends HTMLElement = HTMLElement>(
  maxOffset = 22,
) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const desktopMedia = window.matchMedia("(min-width: 64rem)");
    if (!desktopMedia.matches || prefersReducedMotion()) {
      element.style.setProperty("--scroll-parallax-y", "0px");
      return;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const bounds = element.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 1;
      const progress = (bounds.top + bounds.height * 0.5 - viewportHeight * 0.5) / viewportHeight;
      const clamped = Math.max(-1, Math.min(1, progress));
      const offset = -clamped * maxOffset;
      element.style.setProperty("--scroll-parallax-y", `${offset.toFixed(1)}px`);
    };

    const onScroll = () => {
      if (!desktopMedia.matches || prefersReducedMotion()) return;
      if (rafId === 0) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      element.style.setProperty("--scroll-parallax-y", "0px");
    };
  }, [maxOffset]);

  return ref;
}
