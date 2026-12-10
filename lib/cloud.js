import { normalizeConfig } from "./config.js";
import { normalizeScenarios } from "./storage.js";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const cloudEnabled = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId);

const COLLECTION = "users";
const DATA_VERSION = 1;

let servicesPromise = null;

// Firebase se carga bajo demanda: no pesa en la carga inicial de la calculadora.
function services() {
  if (!servicesPromise) {
    servicesPromise = Promise.all([import("firebase/app"), import("firebase/auth"), import("firebase/firestore")]).then(
      ([app, auth, store]) => {
        const instance = app.getApps()[0] || app.initializeApp(firebaseConfig);
        return { auth: auth.getAuth(instance), db: store.getFirestore(instance), authLib: auth, store };
      }
    );
  }
  return servicesPromise;
}

function toUser(u) {
  return u ? { uid: u.uid, name: u.displayName || u.email || "Usuario", email: u.email || "" } : null;
}

export function watchUser(callback) {
  if (!cloudEnabled) return () => {};
  let unsubscribe = () => {};
  let cancelled = false;
  services().then(({ auth, authLib }) => {
    if (!cancelled) unsubscribe = authLib.onAuthStateChanged(auth, (u) => callback(toUser(u)));
  });
  return () => {
    cancelled = true;
    unsubscribe();
  };
}

export async function signIn() {
  const { auth, authLib } = await services();
  const provider = new authLib.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const { user } = await authLib.signInWithPopup(auth, provider);
  return toUser(user);
}

export async function signOut() {
  const { auth, authLib } = await services();
  await authLib.signOut(auth);
}

export async function loadCloudData(uid) {
  const { db, store } = await services();
  const snap = await store.getDoc(store.doc(db, COLLECTION, uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    current: data.current ? normalizeConfig(data.current) : null,
    scenarios: normalizeScenarios(data.scenarios),
    updatedAt: data.updatedAt?.toDate?.() ?? null,
  };
}

export async function saveCloudData(uid, { current, scenarios }) {
  const { db, store } = await services();
  await store.setDoc(store.doc(db, COLLECTION, uid), {
    version: DATA_VERSION,
    current,
    scenarios,
    updatedAt: store.serverTimestamp(),
  });
}

export function describeCloudError(error) {
  const code = error?.code || "";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return null;
  if (code === "auth/popup-blocked") return "El navegador bloqueó la ventana de Google. Permite las ventanas emergentes e intenta de nuevo.";
  if (code === "auth/unauthorized-domain") return "Este dominio no está autorizado en Firebase. Agrégalo en Authentication › Settings.";
  if (code === "permission-denied") return "No hay permiso para leer o guardar tus datos. Revisa las reglas de Firestore.";
  if (code === "unavailable" || code === "auth/network-request-failed") return "Sin conexión. Revisa tu internet e intenta de nuevo.";
  return "No se pudo completar la acción con tu cuenta de Google. Intenta de nuevo.";
}
