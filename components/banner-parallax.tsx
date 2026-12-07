"use client";

import { useEffect } from "react";

export function BannerParallax() {
  useEffect(() => {
    const home = document.querySelector<HTMLElement>(".gold-home");
    if (!home) return;

    const scenes = [
      ...home.querySelectorAll<HTMLElement>(".gold-scene, .gold-bridge"),
    ];
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visualScroll = window.scrollY;
    let previousTime = 0;

    function render(time: number) {
      frame = 0;
      if (motion.matches) {
        home?.removeAttribute("data-scene-motion");
        visualScroll = window.scrollY;
        previousTime = 0;
        return;
      }

      const scroll = window.scrollY;
      const elapsed = previousTime ? Math.min(time - previousTime, 50) : 16;
      visualScroll += (scroll - visualScroll) * (1 - Math.exp(-elapsed / 105));
      const moving = Math.abs(scroll - visualScroll) > 0.15;
      if (!moving) visualScroll = scroll;
      previousTime = moving ? time : 0;

      const viewport = window.innerHeight;
      const layers = scenes.map((scene) => {
        const box = scene.getBoundingClientRect();
        const center = box.top + box.height / 2 + scroll - visualScroll;
        const distance = Math.max(
          -1,
          Math.min(1, (center - viewport / 2) / viewport),
        );
        return distance;
      });

      home?.setAttribute("data-scene-motion", "");
      for (const [index, distance] of layers.entries()) {
        const { style } = scenes[index];
        style.setProperty("--gold-photo-drift", -distance * 13 + "px");
        style.setProperty("--gold-copy-drift", distance * 17 + "px");
        style.setProperty("--gold-petal-drift", -distance * 68 + "px");
      }
      if (moving) schedule();
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(render);
    }

    const observer = new ResizeObserver(schedule);
    observer.observe(home);
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
      home.removeAttribute("data-scene-motion");
    };
  }, []);

  return null;
}
