"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";

export default function BrandImage() {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (localStorage.getItem("gold-intro")) return;
      localStorage.setItem("gold-intro", "1");
    } catch {
      return;
    }
    image.current?.animate(
      [
        { opacity: 0.65, transform: "translateY(4px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 580, easing: "ease-out" },
    );
  }, []);
  return (
    <Image
      ref={image}
      src="/marca/assinatura.png"
      alt="Gold Summer Store"
      width={130}
      height={93}
      unoptimized
      priority
    />
  );
}
