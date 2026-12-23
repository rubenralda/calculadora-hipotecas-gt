# Calculadora Hipotecaria GT

Calculadora gratuita de cuota hipotecaria para Guatemala: crédito FHA, subsidio de la Ley de Interés
Preferencial (LIP), Mi Primera Casa (Mi Primera Vivienda), cuota nivelada o sobre saldos, seguro de incendio, IUSI, tabla
de amortización con abonos a capital, comparador de plazos y escenarios. Cada resultado muestra su
fórmula con los números del usuario.

Sitio 100% estático (Next.js `output: "export"`), publicado en GitHub Pages. El inicio de sesión con
Google es opcional y usa Firebase Authentication + Cloud Firestore.

## Desarrollo

```bash
npm install
cp .env.example .env.local   # opcional: solo para probar el inicio de sesión
npm run dev                  # http://localhost:3000
npm test                     # pruebas del modelo financiero (node:test)
npm run lint
npm run build                # genera ./out
npm run preview              # sirve ./out
```

## Publicar en GitHub Pages

1. Sube el repositorio a GitHub con la rama `main`.
2. En **Settings › Pages**, elige **Source: GitHub Actions**.
3. Cada push a `main` ejecuta `.github/workflows/deploy.yml`: lint, pruebas, build y publicación. La subruta
   (`/nombre-del-repo/`) y la URL pública se configuran solas.

## Inicio de sesión con Google (opcional)

Funciona igual que en otras apps estáticas en GitHub Pages: Firebase hace el inicio de sesión en una
ventana de Google y guarda los datos del usuario en el documento `users/{uid}` de Firestore. Desde el
menú de su cuenta, el usuario elige **Guardar en mi cuenta** o **Cargar de mi cuenta**. Sin configurar,
el botón no aparece y la app guarda todo en el navegador.

1. Crea un proyecto en [Firebase](https://console.firebase.google.com) y agrega una **app web**. Copia
   `apiKey`, `authDomain`, `projectId` y `appId`.
2. **Authentication › Sign-in method**: habilita **Google**.
3. **Authentication › Settings › Authorized domains**: agrega `TU_USUARIO.github.io` (y tu dominio propio si
   usas uno).
4. **Firestore Database**: créala en modo producción y publica las reglas de [`firestore.rules`](./firestore.rules)
   (cada usuario solo puede leer y escribir su propio documento).
5. En GitHub, **Settings › Secrets and variables › Actions › Variables**, crea `FIREBASE_API_KEY`,
   `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID` y `FIREBASE_APP_ID`.

Estos valores de Firebase son públicos por diseño; la protección de los datos la dan las reglas de Firestore.

## SEO

- HTML prerenderizado con todo el contenido (calculadora, guía y preguntas frecuentes).
- Metadatos, Open Graph, URL canónica, `robots.txt`, `sitemap.xml`, `manifest.webmanifest`.
- Datos estructurados JSON-LD (`WebApplication` y `FAQPage`).

Después de publicar, registra el sitio en [Google Search Console](https://search.google.com/search-console)
como propiedad de **prefijo de URL** (`https://TU_USUARIO.github.io/NOMBRE-DEL-REPO/`), elige verificar con
**etiqueta HTML**, copia solo el valor de `content` y guárdalo como variable `GOOGLE_SITE_VERIFICATION` en
**Settings › Secrets and variables › Actions › Variables**. Vuelve a ejecutar el workflow, pulsa «Verificar» y envía
`sitemap.xml`. Para Bing Webmaster Tools es igual con la variable `BING_SITE_VERIFICATION`.

## Documentación

- [Modelo financiero](./docs/MODELO-FINANCIERO.md): fórmulas, LIP, abonos.
- [Arquitectura](./docs/ARQUITECTURA.md): capas, flujo de datos y convenciones.
