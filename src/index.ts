import { exports } from "cloudflare:workers";
import { calendario } from "./calendario";
import { vigencia } from "./diario";
import { leerLimitado, sincronizar } from "./perfil";
export { Diario } from "./diario";

const cookie = "__Host-atlas";
const aleatorio = (n = 32) => crypto.getRandomValues(new Uint8Array(n)).toHex();
const huella = async (s: string) =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))).toHex();

function respuesta(datos: unknown, status = 200, sesion?: string) {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  if (sesion !== undefined)
    headers.set(
      "Set-Cookie",
      cookie +
        "=" +
        sesion +
        "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
        (sesion ? vigencia : 0),
    );
  return Response.json(datos, { status, headers });
}

const error = (mensaje: string, status = 400) => respuesta({ error: mensaje }, status);
const vencida = () => respuesta({ error: "Ingresá con tu clave de Atlas." }, 401, "");

async function atender(req: Request, env: Env): Promise<Response> {
  const { pathname, origin } = new URL(req.url);
  const inicio = pathname === "/api/sesion" && req.method === "GET";
  const lectura = inicio || (pathname === "/api/diario" && req.method === "GET");
  if (
    !lectura &&
    (req.method !== "POST" ||
      req.headers.get("Origin") !== origin ||
      !req.headers.get("Content-Type")?.startsWith("application/json"))
  )
    return error("Solicitud inválida.", 403);
  let datos: Record<string, unknown> = {};
  if (!lectura) {
    try {
      datos = JSON.parse(await leerLimitado(req, pathname === "/api/guardar" ? 300000 : 1024));
      if (!datos || Array.isArray(datos) || typeof datos !== "object")
        return error("Datos inválidos.");
    } catch {
      return error("Datos inválidos o demasiado grandes.");
    }
  }
  if (["/api/crear", "/api/entrar", "/api/sincronizar"].includes(pathname)) {
    const { success } = await env.LIMITE.limit({
      key: req.headers.get("CF-Connecting-IP") || "local",
    });
    if (!success) return error("Esperá un minuto para volver a intentar.", 429);
  }

  if (pathname === "/api/crear") {
    const nombre = String(datos.nombre ?? "").trim();
    if (!/^[a-zA-Z0-9 _-]{1,32}$/.test(nombre)) return error("Revisá el nombre de tu personaje.");
    const perfil = await sincronizar(nombre);
    if (!perfil) return error("No encontramos ese personaje en AQW.", 404);
    const id = aleatorio(16),
      clave = aleatorio(),
      token = aleatorio();
    await exports.Diario.getByName(id).crear(await huella(clave), await huella(token), perfil);
    return respuesta({ clave: id + "." + clave }, 201, id + "." + token);
  }
  if (pathname === "/api/entrar") {
    const acceso = String(datos.clave ?? "").trim();
    if (!/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(acceso)) return error("Clave de Atlas inválida.");
    const [id, clave] = acceso.split(".");
    const token = aleatorio();
    if (!(await exports.Diario.getByName(id).entrar(await huella(clave), await huella(token))))
      return error("Clave de Atlas inválida.", 401);
    return respuesta({ ok: true }, 200, id + "." + token);
  }

  const sesion = req.headers
    .get("Cookie")
    ?.split(/;\s*/)
    .find((c) => c.startsWith(cookie + "="))
    ?.split("=")[1];
  if (inicio && !sesion) return respuesta(null);
  if (!sesion || !/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(sesion)) return vencida();
  const [id, token] = sesion.split(".");
  if (!lectura && datos.cuenta !== id)
    return error("Cambió la sesión. Volvé a abrir el diario.", 409);
  const diario = exports.Diario.getByName(id);
  const sello = await huella(token);
  if (pathname === "/api/salir") {
    await diario.cerrar(sello);
    return respuesta({ ok: true }, 200, "");
  }
  if (pathname === "/api/renovar") {
    const clave = aleatorio();
    if (!(await diario.renovar(sello, await huella(clave)))) return vencida();
    return respuesta({ clave: id + "." + clave });
  }
  if (pathname === "/api/guardar") {
    if (
      !Number.isSafeInteger(datos.revision) ||
      !datos.progreso ||
      typeof datos.progreso !== "object" ||
      Array.isArray(datos.progreso)
    )
      return error("Progreso inválido.");
    const codigo = await diario.guardar(
      sello,
      Number(datos.revision),
      JSON.stringify(datos.progreso),
    );
    if (codigo === 401) return vencida();
    if (codigo === 409)
      return error("Otra sesión actualizó tu diario. Revisá los cambios y volvé a intentar.", 409);
    return respuesta({ revision: Number(datos.revision) + 1 });
  }
  if (!lectura && pathname !== "/api/sincronizar") return error("Ruta desconocida.", 404);
  const estado = await diario.leer(sello);
  if (!estado) return inicio ? respuesta(null, 200, "") : vencida();
  if (!lectura) {
    const perfil = await sincronizar(estado.perfil.nombre);
    if (!perfil || perfil.id !== estado.perfil.id)
      return error("El personaje cambió. Conservamos tus datos anteriores.", 409);
    const parcial = !perfil.inventario;
    if (!(await diario.actualizar(sello, perfil))) return vencida();
    return respuesta({ parcial });
  }
  return respuesta({ ...estado, cuenta: id, progreso: JSON.parse(estado.progreso) });
}

export default {
  async fetch(req, env, ctx): Promise<Response> {
    if (req.method === "GET" && new URL(req.url).pathname === "/api/calendario") {
      return calendario(req, ctx);
    }
    try {
      return await atender(req, env);
    } catch (err) {
      const detalle =
        err instanceof Error &&
        /^(AQW \d{3} · (ficha|datos)|Ficha ilegible|Insignias ilegibles)$/.test(err.message)
          ? err.message
          : "Error de conexión";
      return error(detalle + ". No pudimos actualizar tu perfil. Intentá más tarde.", 502);
    }
  },
} satisfies ExportedHandler<Env>;
