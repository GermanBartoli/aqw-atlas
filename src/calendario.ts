import { leerLimitado } from "./perfil";

const origen = "https://www.artix.com/calendar/";
const hora = 3_600_000;

type Evento = { fecha: string; titulo: string; url: string };

// Artix publica la agenda en la configuración de FullCalendar. Leemos solo sus datos.
export function extraerEventos(html: string): Evento[] {
  const bloque = html.match(/\bevents\s*:\s*\[([\s\S]*?)\]\s*,?\s*\}\s*\)/)?.[1];
  if (!bloque) throw Error("No se encontró la agenda de Artix");
  const eventos = new Map<string, Evento>();
  const patron =
    /\{\s*title\s*:\s*'((?:\\.|[^'\\]){1,240})'\s*,\s*url\s*:\s*'https?:\/\/www\.artix\.com\/calendar\/([\w-]+)\/'(\s*\+\s*'\?d=[\d%a-zA-Z+.-]+')?\s*,\s*start\s*:\s*'(\d{4}-\d{2}-\d{2})'\s*\}/g;
  for (const [, texto, ruta, parametro, fecha] of bloque.matchAll(patron)) {
    const dia = new Date(fecha);
    if (Number.isNaN(dia.getTime()) || !dia.toISOString().startsWith(fecha)) continue;
    const titulo = texto
      .replace(/\\u([\da-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/\\(['"\\])/g, "$1")
      .trim();
    const url = origen + ruta + "/" + (parametro?.split("'")[1] ?? "");
    if (titulo) eventos.set(fecha + "/" + ruta, { fecha, titulo, url });
  }
  if (!eventos.size) throw Error("El calendario no contiene fechas válidas");
  return [...eventos.values()].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export async function calendario(req: Request, ctx: ExecutionContext) {
  // Solo la agenda pública comparte caché. La clave nunca incluye cookies ni parámetros del visitante.
  const clave = new Request(new URL("/api/calendario", req.url));
  const cache = caches.default;
  const copia = await cache.match(clave).catch(() => undefined);
  const consulta = Number(copia?.headers.get("X-Consulta"));
  const responder = (r: Response, anterior = false) =>
    new Response(r.body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": anterior ? "no-store" : "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
        "X-Agenda": anterior ? "anterior" : "vigente",
      },
    });
  if (copia && Date.now() - consulta < hora) return responder(copia);
  try {
    const r = await fetch(origen, {
      headers: {
        "User-Agent": "AQW-Atlas/1.0 (+https://github.com/GermanBartoli/aqw-atlas)",
        Accept: "text/html",
      },
      redirect: "error",
      signal: AbortSignal.timeout(9000),
    });
    if (!r.ok) throw Error("Artix no disponible");
    const eventos = extraerEventos(await leerLimitado(r, 2_000_000));
    const fecha = Date.now();
    const nueva = Response.json(
      { eventos, consulta: fecha },
      {
        headers: { "Cache-Control": "public, max-age=604800", "X-Consulta": String(fecha) },
      },
    );
    ctx.waitUntil(cache.put(clave, nueva.clone()).catch(() => undefined));
    return responder(nueva);
  } catch {
    if (copia) return responder(copia, true);
    return Response.json(
      { error: "No se pudo consultar el calendario de Artix." },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
