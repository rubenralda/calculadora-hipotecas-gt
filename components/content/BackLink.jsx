"use client";

import { takeGuideOrigin } from "@/lib/guide-origin";

export function BackLink() {
  function back(e) {
    const origin = takeGuideOrigin();
    if (!origin) return;
    e.preventDefault();
    origin.scrollIntoView({ behavior: "smooth", block: "center" });
    origin.focus({ preventScroll: true });
  }
  return (
    <a className="guide-back" href="#resultado" onClick={back}>
      Volver a mi cálculo
    </a>
  );
}
