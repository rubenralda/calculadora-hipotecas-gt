"use client";

import { useEffect, useState } from "react";

// La barra móvil solo aparece mientras se edita el formulario y el resultado no está a la vista.
export function useMobileBar(formId, resultId) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const form = document.getElementById(formId);
    const result = document.getElementById(resultId);
    if (!form || !result || !("IntersectionObserver" in window)) return;
    const state = { form: false, result: false };
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) state[e.target === form ? "form" : "result"] = e.isIntersecting;
      setVisible(state.form && !state.result);
    });
    observer.observe(form);
    observer.observe(result);
    return () => observer.disconnect();
  }, [formId, resultId]);

  return visible;
}
