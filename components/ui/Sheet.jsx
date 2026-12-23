"use client";

import { useEffect, useRef, useState } from "react";

// Área desplazable de una tabla. Si hay columnas fuera de la vista a la derecha,
// un desvanecido en el borde lo indica.
export function Sheet({ label, short, children }) {
  const ref = useRef(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    check();
    el.addEventListener("scroll", check, { passive: true });
    const observer = "ResizeObserver" in window ? new ResizeObserver(check) : null;
    observer?.observe(el);
    if (el.firstElementChild) observer?.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", check);
      observer?.disconnect();
    };
  }, []);

  return (
    <div className={"sheet-wrap" + (more ? " has-more" : "")}>
      <div ref={ref} className={"sheet" + (short ? " is-short" : "")} role="region" aria-label={label} tabIndex={0}>
        {children}
      </div>
    </div>
  );
}
