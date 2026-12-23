"use client";

import { useEffect, useState } from "react";

// La barra móvil aparece mientras se edita el formulario y la cuota no está a la vista: ni el resultado ni la franja
// con la cuota bajo el título. No aparece antes de que el usuario toque el formulario, para no tapar campos al llegar.
export function useMobileBar(formId, amountId, glanceId) {
  const [inView, setInView] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const form = document.getElementById(formId);
    const result = document.getElementById(amountId);
    const glance = glanceId ? document.getElementById(glanceId) : null;
    if (!form || !result || !("IntersectionObserver" in window)) return;
    const state = { form: false, result: false, glance: false };
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const key = e.target === form ? "form" : e.target === glance ? "glance" : "result";
        state[key] = e.isIntersecting;
      }
      setInView(state.form && !state.result && !state.glance);
    });
    observer.observe(form);
    observer.observe(result);
    if (glance) observer.observe(glance);
    const touch = () => setTouched(true);
    // focusin y pointerdown ocurren antes de escribir: no interfieren con el evento input de un campo.
    form.addEventListener("focusin", touch, { once: true });
    form.addEventListener("pointerdown", touch, { once: true });
    return () => {
      observer.disconnect();
      form.removeEventListener("focusin", touch);
      form.removeEventListener("pointerdown", touch);
    };
  }, [formId, amountId, glanceId]);

  return inView && touched;
}
