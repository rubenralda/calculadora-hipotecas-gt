"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const GAP = 8;
const MARGIN = 12;

// Al pasar el mouse, la fórmula se muestra como vista previa (Escape la cierra). Al hacer clic
// (o Enter), se abre como diálogo no modal: recibe el foco para que el lector de pantalla la lea,
// y Escape o Tab devuelven el foco al botón. Con `text`, el botón muestra su acción en palabras.
export function FormulaHint({ label, text, children }) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const popRef = useRef(null);
  const shown = useRef(false);
  const id = useId();

  function place() {
    if (!btnRef.current || !popRef.current) return null;
    const b = btnRef.current.getBoundingClientRect();
    const p = popRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (b.bottom < 0 || b.top > vh) return null;
    const left = Math.min(Math.max(b.left + b.width / 2 - p.width / 2, MARGIN), vw - p.width - MARGIN);
    const below = b.bottom + GAP + p.height <= vh - MARGIN;
    const top = below ? b.bottom + GAP : Math.max(MARGIN, b.top - GAP - p.height);
    return { left, top };
  }

  useLayoutEffect(() => {
    // Medir el botón y la ventana en el DOM antes de pintar para ubicarla sin parpadeo.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) setPos(place());
  }, [open]);

  useEffect(() => {
    shown.current = open && pos != null;
    if (pinned && pos) popRef.current?.focus({ preventScroll: true });
  }, [open, pinned, pos]);

  // La vista previa (sin fijar) también se cierra con Escape (WCAG 1.4.13).
  useEffect(() => {
    if (!open || pinned) return;
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, pinned]);

  useEffect(() => {
    if (!pinned) return;
    function onDown(e) {
      if (btnRef.current?.contains(e.target) || popRef.current?.contains(e.target)) return;
      close(false);
    }
    // La ventana fija sigue a su botón al desplazarse y se cierra si el botón sale de la pantalla.
    function onScroll(e) {
      if (popRef.current?.contains(e.target)) return;
      const next = place();
      if (next) setPos(next);
      else if (shown.current) close(false);
    }
    function onKey(e) {
      if (e.key === "Escape") close(true);
    }
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [pinned]);

  function close(restoreFocus) {
    setPinned(false);
    setOpen(false);
    if (restoreFocus) btnRef.current?.focus();
  }

  function show() {
    if (!open) {
      setPos(null);
      setOpen(true);
    }
  }

  function hide() {
    if (!pinned) setOpen(false);
  }

  function toggle(e) {
    e.stopPropagation();
    e.preventDefault();
    if (pinned) return close(true);
    if (!open) {
      setPos(null);
      setOpen(true);
    }
    setPinned(true);
  }

  function onPopKeyDown(e) {
    if (e.key === "Tab") {
      e.preventDefault();
      close(true);
    }
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={"fx-btn" + (text ? " fx-btn-text" : "") + (open ? " is-open" : "")}
        aria-label={text ? undefined : "Ver cálculo" + (label ? ": " + label : "")}
        aria-haspopup="dialog"
        aria-expanded={pinned}
        aria-controls={open ? id : undefined}
        onClick={toggle}
        onMouseEnter={show}
        onMouseLeave={hide}
        onBlur={hide}
      >
        <span className="fx-glyph" aria-hidden="true">ƒ</span>
        {text ? (
          <span className="fx-text">
            {text}
            {label ? <span className="sr-only"> ({label})</span> : null}
          </span>
        ) : null}
      </button>
      {open
        ? createPortal(
            <div
              ref={popRef}
              id={id}
              role={pinned ? "dialog" : "tooltip"}
              aria-label={"Cálculo" + (label ? ": " + label : "")}
              tabIndex={-1}
              className="fx-pop"
              onKeyDown={onPopKeyDown}
              style={pos ? { left: pos.left, top: pos.top } : { visibility: "hidden", left: 0, top: 0 }}
            >
              {children}
            </div>,
            document.body
          )
        : null}
    </>
  );
}
