"use client";

import { useEffect, useRef, useState } from "react";
import { useCalculator } from "@/components/calculator/CalculatorProvider";
import { ConfirmDialog } from "@/components/ui";
import { cloudEnabled, describeCloudError, loadCloudData, saveCloudData, signIn, signOut, watchUser } from "@/lib/cloud";
import { GoogleIcon } from "./GoogleIcon";

const dateFmt = new Intl.DateTimeFormat("es-GT", { dateStyle: "medium", timeStyle: "short" });

function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

function describeSaved(data) {
  const when = data.updatedAt ? dateFmt.format(data.updatedAt) : "fecha desconocida";
  const n = data.scenarios.length;
  return `Guardado el ${when}, con ${n} escenario${n === 1 ? "" : "s"}.`;
}

export function AccountMenu() {
  const { config, scenarios, loadConfig, replaceScenarios, notify } = useCalculator();
  const [user, setUser] = useState(undefined);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null);
  const rootRef = useRef(null);

  useEffect(() => watchUser(setUser), []);

  useEffect(() => {
    if (!open) return;
    function onDown(e) {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!cloudEnabled) return null;

  async function run(task) {
    setBusy(true);
    try {
      await task();
    } catch (error) {
      const message = describeCloudError(error);
      if (message) notify(message, "error");
    } finally {
      setBusy(false);
    }
  }

  const login = () =>
    run(async () => {
      const u = await signIn();
      const data = await loadCloudData(u.uid);
      if (data?.current) setPending({ type: "load", data });
      else notify(`Sesión iniciada como ${u.name}.`, "success");
    });

  const save = () =>
    run(async () => {
      setOpen(false);
      const data = await loadCloudData(user.uid);
      if (data?.current) setPending({ type: "save", data });
      else await commitSave();
    });

  const load = () =>
    run(async () => {
      setOpen(false);
      const data = await loadCloudData(user.uid);
      if (data?.current) setPending({ type: "load", data });
      else notify("Todavía no tienes datos guardados en tu cuenta.", "info");
    });

  const logout = () =>
    run(async () => {
      setOpen(false);
      await signOut();
      notify("Sesión cerrada. Tus datos siguen en este navegador.", "info");
    });

  async function commitSave() {
    await saveCloudData(user.uid, { current: config, scenarios });
    notify("Guardado en tu cuenta de Google.", "success");
  }

  function confirm() {
    const p = pending;
    setPending(null);
    if (p.type === "save") return run(commitSave);
    loadConfig(p.data.current);
    replaceScenarios(p.data.scenarios);
    notify("Se cargaron tus datos guardados.", "success");
  }

  if (user === undefined) return <span className="account-skeleton" aria-hidden="true" />;

  return (
    <div className="account" ref={rootRef}>
      {user ? (
        <>
          <button
            type="button"
            className="avatar"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={`Cuenta de ${user.name}`}
            onClick={() => setOpen(!open)}
            disabled={busy}
          >
            {initials(user.name) || "?"}
          </button>
          {open ? (
            <div className="menu" role="menu" aria-label="Cuenta">
              <div className="menu-head">
                <span className="menu-name">{user.name}</span>
                <span className="menu-email">{user.email}</span>
              </div>
              <button type="button" role="menuitem" className="menu-item" onClick={save}>Guardar en mi cuenta</button>
              <button type="button" role="menuitem" className="menu-item" onClick={load}>Cargar de mi cuenta</button>
              <button type="button" role="menuitem" className="menu-item is-muted" onClick={logout}>Cerrar sesión</button>
            </div>
          ) : null}
        </>
      ) : (
        <button type="button" className="btn btn-google" onClick={login} disabled={busy} title="Inicia sesión para guardar tus cálculos en tu cuenta de Google">
          <GoogleIcon />
          <span>Iniciar sesión</span>
        </button>
      )}

      <ConfirmDialog
        open={pending != null}
        title={pending?.type === "save" ? "¿Reemplazar lo guardado en tu cuenta?" : "¿Cargar tus datos guardados?"}
        confirmLabel={pending?.type === "save" ? "Reemplazar" : "Cargar"}
        onConfirm={confirm}
        onCancel={() => setPending(null)}
      >
        {pending ? (
          <>
            <p>{describeSaved(pending.data)}</p>
            <p>
              {pending.type === "save"
                ? "Se sustituirá por la calculadora y los escenarios que tienes ahora en este navegador."
                : "Se sustituirán la calculadora y los escenarios de este navegador."}
            </p>
          </>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
