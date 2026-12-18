"use client";

import { dira2050 } from "@/lib/site";

/** Fixed DIRA 2050 badge — bottom-left of the viewport */
export function FloatingDira() {
  return (
    <div
      className="fixed right-auto z-[10000] flex items-center justify-center"
      style={{
        bottom: "max(10px, env(safe-area-inset-bottom))",
        left: "max(10px, env(safe-area-inset-left))",
      }}
    >
      <a
        href={dira2050.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="DIRA 2050 — Dira ya Taifa ya Maendeleo 2050 (PDF)"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={dira2050.image}
          alt="DIRA 2050"
          width={100}
          height={100}
          className="h-[100px] w-[100px] cursor-pointer origin-center motion-safe:animate-dira-float motion-reduce:animate-none"
        />
      </a>
    </div>
  );
}