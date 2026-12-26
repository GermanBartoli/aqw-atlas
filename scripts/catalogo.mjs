// Genera una instantánea reproducible y reutiliza la caché local para no sobrecargar la wiki.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { setTimeout as esperar } from "node:timers/promises";
import { join } from "node:path";

const base = process.argv[2] || ".cache";
await mkdir(base, { recursive: true });
const texto = (s) =>
  s
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&nbsp;", " ")
    .replace(/\s+/g, " ")
    .trim();
async function wiki(ruta) {
  const archivo = join(base, ruta.replace(":", "-") + ".html");
  try {
    return await readFile(archivo, "utf8");
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  await esperar(1000);
  const res = await fetch("https://aqwwiki.wikidot.com/" + ruta, {
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw Error(ruta + " · " + res.status);
  const html = await res.text();
  await writeFile(archivo, html);
  return html;
}

const grupos = {
  Battle: "battle-badges",
  "Epic Hero": "epic-hero-badges",
  Legendary: "legendary-badges",
  Support: "support-badges",
  Exclusive: "exclusive-badges",
  "Artix Entertainment": "artix-entertainment-badges",
  HeroMart: "heromart-badges-cp",
};
const insignias = [];
for (const [grupo, pagina] of Object.entries(grupos)) {
  const html = await wiki(pagina);
  const filas = html.matchAll(/charpage:(\d+).*?src="([^"]+)" alt=.*?<strong>(.*?)<\/strong>/g);
  for (const [, codigo, url, titulo] of filas) {
    const id = "charpage:" + codigo;
    const imagen = url.split("/").at(-1);
    const nombre = texto(titulo);
    const otra = insignias.find(
      (i) => i.nombre === nombre && i.grupo === grupo && i.imagen === imagen,
    );
    if (otra) {
      otra.alternativa = id;
      if (id === "charpage:30") {
        otra.tipo = "Normal";
        otra.guia = "story:mount-doomskull";
        otra.referencia = "Mount Doomskull";
      }
      continue;
    }
    const item = { id, nombre, grupo, imagen };
    if (grupo === "Battle" || grupo === "Epic Hero") {
      const detalle = await wiki(id);
      item.tipo =
        id === "charpage:40" || detalle.includes("/tag/rare#")
          ? "Retirada"
          : detalle.includes("/tag/seasonal#")
            ? "Temporada"
            : detalle.includes("/tag/legend#")
              ? "Legend"
              : "Normal";
      const requisitos =
        detalle.split("<strong>Requirements:</strong>")[1]?.split("<strong>Note")[0] || "";
      const enlaces = [...requisitos.matchAll(/<a href="\/([\w:#-]+)">([^<]+)<\/a>/g)];
      const destino = enlaces.find((e) => e[1].includes("quest")) ?? enlaces[0];
      if (destino) {
        item.guia = destino[1];
        item.referencia = texto(destino[2]);
      }
    }
    insignias.push(item);
  }
}
const historias = [];
const libro = await wiki("book-of-lore");
const principal = libro.split('id="wiki-tab-0-0"')[1].split('id="wiki-tab-0-1"')[0];
const zonas = new Map(
  [...principal.matchAll(/href="\/([^"]+)">([^<]+)/g)].map(([, id, t]) => [id, texto(t)]),
);
const historia = await wiki("the-story");
let grupo;
for (const [, seccion, ruta, titulo] of historia.matchAll(
  /alpha_echoregular';">([^<]+)|<div class="box"><a href="\/([^"]+)">.*?\n<div class="box-caption">\s*<p>([\s\S]*?)<\/p>/g,
)) {
  if (seccion) {
    grupo = texto(seccion);
    continue;
  }
  const zona = zonas.get(ruta);
  const nombre = zona && zona !== texto(titulo) ? zona + " · " + texto(titulo) : texto(titulo);
  historias.push({ id: ruta, nombre, grupo });
}
historias.unshift({
  id: "oaklore-keep",
  nombre: "Tutorial · Oaklore Keep",
  grupo: historias[0].grupo,
});
const aventuras = [
  ...libro
    .split('id="wiki-tab-0-1"')[1]
    .split('id="wiki-tab-0-2"')[0]
    .matchAll(/href="\/([^"]+)">([^<]+)<\/a>(.*)/g),
].map(([, id, t, etiquetas]) => ({
  id,
  nombre: texto(t),
  grupo: "Aventuras",
  tipo: etiquetas.includes("seasonal")
    ? "Temporada"
    : etiquetas.includes("raresmall")
      ? "Retirada"
      : etiquetas.includes("legendsmall")
        ? "Legend"
        : "Normal",
}));
if (insignias.length < 800 || historias.length < 53 || aventuras.length < 55)
  throw Error("Revisá el formato de la wiki");
for (const [nombre, lista] of Object.entries({ insignias, historias, aventuras })) {
  console.log(nombre, lista.length);
  await writeFile(
    "public/" + nombre + ".json",
    "[\r\n" + lista.map((v) => "  " + JSON.stringify(v)).join(",\r\n") + "\r\n]\r\n",
  );
}
