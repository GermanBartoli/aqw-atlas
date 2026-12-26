export type Insignia = { nombre: string; grupo: string; imagen: string };
export type Perfil = {
  nombre: string;
  nivel: number;
  clase: string;
  id: number;
  insignias: Insignia[];
  inventario: string[] | null;
  fecha: number;
};

export function ficha(html: string) {
  const id = Number(html.match(/\bccid\s*=\s*(\d+)/)?.[1]);
  const nombre = html.match(/<h1>\s*([^<>]+?)\s*<\/h1>/i)?.[1];
  const nivel = Number(html.match(/Level:\s*<\/label>\s*(\d+)/i)?.[1]);
  const clase = html.match(/Class:\s*<\/label>.*?>([^<>]+)<\/a>/i)?.[1] ?? "";
  if (!id || !nombre || !nivel) return null;
  return { id, nombre, nivel, clase: clase.replaceAll("&#39;", "'").replaceAll("&amp;", "&") };
}

export async function leerLimitado(r: Response | Request, max: number) {
  const lector = r.body?.getReader();
  if (!lector || Number(r.headers.get("content-length")) > max) throw Error("Tamaño inválido");
  const dec = new TextDecoder();
  let texto = "";
  while (true) {
    const { done, value } = await lector.read();
    if (done) return texto + dec.decode();
    max -= value.length;
    if (max < 0) {
      await lector.cancel();
      throw Error("Respuesta demasiado grande");
    }
    texto += dec.decode(value, { stream: true });
  }
}

// Las tres rutas son las que consulta la ficha pública. Nunca se reenvían cookies del usuario.
async function consultar(ruta: string) {
  const r = await fetch("https://account.aq.com/CharPage" + ruta, {
    headers: {
      "User-Agent": "AQW-Atlas/1.0 (+https://github.com/GermanBartoli/aqw-atlas)",
      Accept: ruta.startsWith("?") ? "text/html" : "application/json",
    },
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw Error("AQW " + r.status + (ruta.startsWith("?") ? " · ficha" : " · datos"));
  return leerLimitado(r, 2_000_000);
}

export async function sincronizar(nombre: string): Promise<Perfil | null> {
  const html = await consultar("?id=" + encodeURIComponent(nombre));
  const datos = ficha(html);
  if (!datos) {
    if (
      /not found|does not exist|no character|could not find|invalid character|ccid\s*=\s*0/i.test(
        html,
      )
    )
      return null;
    throw Error("Ficha ilegible");
  }
  if (datos.nombre.toLowerCase() !== nombre.toLowerCase()) return null;
  const [badges, bolsa] = await Promise.all([
    consultar("/Badges?ccid=" + datos.id).then(JSON.parse),
    consultar("/Inventory?ccid=" + datos.id)
      .then(JSON.parse)
      .catch(() => null),
  ]);
  if (
    !Array.isArray(badges) ||
    badges.some((b) => !b || typeof b.sTitle !== "string" || typeof b.sCategory !== "string")
  )
    throw Error("Insignias ilegibles");
  const insignias = badges.map((b) => ({
    nombre: b.sTitle.trim(),
    grupo: b.sCategory,
    imagen: String(b.sFileName ?? ""),
  }));
  const inventario = Array.isArray(bolsa)
    ? bolsa.flatMap((i) => (typeof i?.strName === "string" ? [i.strName.trim()] : []))
    : null;
  return { ...datos, insignias, inventario, fecha: Date.now() };
}
