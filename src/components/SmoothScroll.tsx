import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { useRouter } from "@tanstack/react-router";

interface SmoothScrollProps {
  children: React.ReactNode;
}

export default function SmoothScroll({ children }: SmoothScrollProps) {
  const lenisRef = useRef<Lenis | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Reset default browser scroll restoration behavior
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
    });

    lenisRef.current = lenis;

    lenis.on("scroll", (e) => {
      // Custom log from user script
      console.log("Lenis Scroll Event:", e);
    });

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }

    rafId = requestAnimationFrame(raf);

    // Global reference for potential external hooks
    (window as any).lenis = lenis;

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Handle route navigation by scrolling to top smoothly or immediately
  useEffect(() => {
    const unsubscribe = router.subscribe("onResolved", () => {
      if (lenisRef.current) {
        // Scroll to top instantly to replicate normal route changes
        lenisRef.current.scrollTo(0, { immediate: true });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [router]);

  return <>{children}</>;
}
