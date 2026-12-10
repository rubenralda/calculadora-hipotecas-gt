"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const GAP = 8;
const MARGIN = 12;

export function FormulaHint({ label, children }) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const popRef = useRef(null);
  const id = useId();

  useLayoutEffect(() => {
    if (!open || !btnRef.current || !popRef.current) return;
    const b = btnRef.current.getBoundingClientRect();
    const p = popRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const left = Math.min(Math.max(b.left + b.width / 2 - p.width / 2, MARGIN), vw - p.width - MARGIN);
    const below = b.bottom + GAP + p.height <= vh - MARGIN;
    const top = below ? b.bottom + GAP : Math.max(MARGIN, b.top - GAP - p.height);
    setPos({ left, top });
  }, [open]);

  useEffect(() => {
    if (!pinned) return;
    function onDown(e) {
      if (btnRef.current?.contains(e.target) || popRef.current?.contains(e.target)) return;
      close();
    }
    function onKey(e) {
      if (e.key === "Escape") close();
    }
    function close() {
      setPinned(false);
      setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
    };
  }, [pinned]);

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
    if (pinned) {
      setPinned(false);
      setOpen(false);
    } else {
      show();
      setPinned(true);
    }
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={"fx-btn" + (open ? " is-open" : "")}
        aria-label={"Ver cálculo" + (label ? ": " + label : "")}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={toggle}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
      >
        <span aria-hidden="true">ƒ</span>
      </button>
      {open
        ? createPortal(
            <div
              ref={popRef}
              id={id}
              role="tooltip"
              className="fx-pop"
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
