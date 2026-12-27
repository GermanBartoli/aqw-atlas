import { icono as ic } from "./iconos.js";
import { wiki } from "./progreso.js";

export const e = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const enlace = (ruta, nombre) =>
  `<a class="boton secundario" href="${e(wiki(ruta))}" target="_blank" rel="noopener noreferrer">${e(nombre)} ${ic("externo")}</a>`;
export const boton = (accion, texto, icono, clase = "secundario", id = "") =>
  `<button type="button" data-accion="${accion}" data-id="${e(id)}" class="${clase}">${icono ? ic(icono) : ""}${e(texto)}</button>`;
export const secciones = {
  inicio: ["Inicio", "inicio"],
  insignias: ["Insignias", "medalla"],
  farm: ["Farmeo", "bolsa"],
  historias: ["Historias", "libro"],
  calendario: ["Calendario", "calendario"],
};
export const titulo = (s, extra = "") =>
  `<div class="linea"><h2 id="titulo-dialogo">${e(s)}</h2>${extra}</div>`;
const claseIcono = (i) =>
  i.clase === "Historia" || i.clase === "Aventura"
    ? "libro"
    : i.clase === "Farmeo"
      ? "bolsa"
      : i.grupo === "Battle"
        ? "espada"
        : "medalla";
const tipo = (i) =>
  i.tipo && i.tipo !== "Normal"
    ? `<span class="etiqueta ${i.tipo === "Retirada" ? "gris" : ""}">${e(i.tipo)}</span>`
    : "";
export function caratula(i) {
  const img = i.imagen && /^[\w.-]+\.(?:jpe?g|gif|png)$/i.test(i.imagen) && i.imagen.length > 13;
  return `<span class="emblema ${i.clase === "Farmeo" ? "lila" : i.clase === "Historia" ? "verde" : ""}">${ic(claseIcono(i))}${img ? `<img loading="lazy" referrerpolicy="no-referrer" alt="" width="54" height="50" src="https://game.aq.com/game/gamefiles/badges/${e(i.imagen)}">` : ""}</span>`;
}
export function fila(i, estado, p) {
  const { hechos, listo, automatico } = estado(i);
  const fijado = p.fijados.includes(i.id);
  return `<div class="fila">
    <button class="abrir" data-accion="detalle" data-id="${e(i.id)}">${caratula(i)}
      <span class="texto"><strong>${e(i.nombre)}</strong><small>${e(i.grupo)}${p.cantidades[i.id] ? " · " + e(p.cantidades[i.id].join(" / ")) + " materiales" : ""} ${tipo(i)}${p.ocultos.includes(i.id) ? " · Archivado" : ""}</small></span>
      ${
        listo
          ? `<span class="bien">${ic("listo")}<span>${automatico ? "En perfil" : "Listo"}</span></span>`
          : `<span class="pasos">${hechos.length} / ${i.pasos.length}<progress value="${hechos.length}" max="${i.pasos.length}"></progress></span>`
      }
    </button>
    <button title="${fijado ? "Quitar de favoritos" : "Fijar objetivo"}" aria-label="${fijado ? "Desfijar" : "Fijar"} ${e(i.nombre)}" aria-pressed="${fijado}" class="icono favorito" data-accion="fijar" data-id="${e(i.id)}">${ic("estrella")}</button>
    <span class="chevron">${ic("ir")}</span></div>`;
}

export function bienvenida() {
  return `<section class="portada nueva"><div><div class="rotulo"><i></i> ADVENTUREQUEST WORLDS</div>
    <h1>Tu diario de Lore</h1><p>Descubrí qué insignias te faltan, armá tu lista de farmeo y retomá cada misión donde la dejaste.</p>
    <form id="crear"><label for="nombre">Nombre de tu personaje</label>
      <div class="campo"><input maxlength="32" id="nombre" name="nombre" placeholder="Personaje de AQW" autocomplete="off" required>
      <button class="primario">Crear diario ${ic("flecha")}</button></div></form>
    <p class="fino">Solo consultamos tu perfil público. Guardá la clave de Atlas para volver a entrar.</p>
    <button class="enlace" data-accion="entrar">${ic("llave")} Ya tengo una clave</button></div></section>
    <div class="linea"><h2>Explorar sin cuenta</h2>${enlace("book-of-lore", "Book of Lore")}</div>`;
}
export function portada(i, estado, perfil) {
  if (!i)
    return '<section class="portada"><div><h1>Todo al día</h1><a class="boton primario" href="#farm">Buscar objetivos</a></div></section>';
  const { hechos } = estado(i);
  const siguiente = i.pasos.find((_, n) => !hechos.includes(n));
  return `<section class="portada"><div>
    <div class="rotulo"><i></i> CONTINUAR MI PROGRESO</div>
    <h1>${e(i.nombre)}</h1>
    <div class="metas">${ic(claseIcono(i))} ${e(i.grupo)} ${tipo(i)}<span>·</span> ${hechos.length} de ${i.pasos.length} pasos</div>
    <p>${e(siguiente)}</p><div class="acciones">
      ${boton("detalle", "Continuar", "flecha", "primario invertir", i.id)}
      ${enlace(i.guia || i.id, i.guia?.includes("quest") ? "Ver misión" : "Ver wiki")}</div>
    </div></section>
    <div class="linea resumen"><h2>Mi progreso</h2>
      <button class="enlace" data-accion="sincronizar" title="Actualizar desde AQW">${ic("actualizar")} Sincronizar perfil</button></div>`;
}
export function tarjeta(ruta, titulo, icono, valor, total, leyenda, color) {
  return `<a href="#${ruta}" class="tarjeta ${color}"><div class="linea"><span class="metas">${ic(icono)} ${titulo}</span>${ic("ir")}</div>
    <div class="numero">${valor} ${total !== null ? `<small>/ ${total}</small>` : ""}</div>
    ${total !== null ? `<progress value="${valor}" max="${total || 1}"></progress>` : ""}<small>${e(leyenda)}</small></a>`;
}
export function detalle(i, estado, p) {
  const { hechos, listo, automatico } = estado(i);
  const cant = p.cantidades[i.id] || [0, 1];
  return `<div class="metas">${ic(claseIcono(i))}${e(i.grupo)} ${tipo(i)}</div>${titulo(i.nombre)}
  <div class="acciones">${enlace(i.ruta || (i.clase === "Aventura" ? i.guia : i.id), "Abrir wiki")}
    ${i.guia && i.guia !== (i.ruta || i.id) && i.clase !== "Aventura" ? enlace(i.guia, i.guia.includes("quest") ? "Ver misión" : "Ver requisito") : ""}
    ${i.alternativa ? enlace(i.alternativa, "Otra versión") : ""}
    ${boton("fijar", p.fijados.includes(i.id) ? "Desfijar" : "Fijar", "estrella", "secundario", i.id)}</div>
  ${i.tipo === "Retirada" ? "<p>La wiki la marca como retirada. No se incluye en tus sugerencias.</p>" : ""}
  ${automatico ? '<p class="bien">Confirmado en tu perfil público de AQW.</p>' : ""}
  <div class="linea"><h3>Pasos del objetivo</h3><small>${hechos.length} / ${i.pasos.length}</small></div>
  ${i.pasos.map((paso, n) => `<label class="paso"><input type="checkbox" data-paso="${n}" ${hechos.includes(n) ? "checked" : ""} ${automatico ? "disabled" : ""}><span>${e(paso)}</span></label>`).join("")}
  <form id="notas"><label>Notas privadas<textarea name="nota" placeholder="Mapa, materiales o próximo paso…" maxlength="1500">${e(p.notas[i.id])}</textarea></label>
  <div class="acciones"><label>Conseguido<input type="number" name="actual" min="0" max="999999999" value="${cant[0]}" required></label>
  <label>Meta<input type="number" name="meta" min="1" max="999999999" value="${cant[1]}" required></label><button class="secundario">Guardar</button></div></form>
  <div class="acciones pie">${automatico ? "" : boton("listo", listo ? "Reabrir" : "Marcar listo", "listo", "primario", i.id)}
  ${boton("archivar", p.ocultos.includes(i.id) ? "Volver a mostrar" : "Archivar", "", "secundario", i.id)}</div>`;
}
export const nuevo = () =>
  titulo("Agregar objetivo") +
  `<form id="nuevo">
  <label>Nombre<input name="nombre" required maxlength="120" placeholder="Objeto, clase o misión"></label>
  <label>Enlace de AQW Wiki<input type="url" name="url" required placeholder="https://aqwwiki.wikidot.com/…"></label>
  <label>Pasos, uno por línea<textarea name="pasos" placeholder="Visitar al NPC&#10;Reunir materiales&#10;Entregar la misión"></textarea></label>
  <label class="paso"><input type="checkbox" name="objeto" checked>Comparar el nombre con mi inventario</label>
  <button class="primario">Agregar al farmeo</button></form>`;
