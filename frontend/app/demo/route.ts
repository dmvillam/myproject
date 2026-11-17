import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-static";

/**
 * Réplica literal del Analytics Dashboard de Admindek.
 *
 * El documento original se guarda en `dashboard.html` y sus recursos en
 * `public/demo-assets/`. Las rutas `assets/...` del HTML se reescriben a
 * `/demo-assets/...` para que funcionen desde `/demo` y en el export estático.
 * (El prefijo `demo-` además encaja con `getBasePath()` del JS del template,
 * que localiza los idiomas en `/demo-assets/json/locales/`.)
 */
export async function GET() {
  const source = await readFile(
    path.join(process.cwd(), "app", "demo", "dashboard.html"),
    "utf8",
  );
  const html = source.replace(/(["'])\.?\/?assets\//g, "$1/demo-assets/");

  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
