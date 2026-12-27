import {
  cruzar,
  completarCatalogo,
  estadoDe,
  importar,
  normalizar,
  sugerir,
  vacio,
} from "./progreso.js";
import { icono as ic } from "./iconos.js";
import { crearCalendario } from "./calendario.js";
import {
  bienvenida,
  boton,
  e,
  detalle,
  enlace,
  fila,
  nuevo,
  portada,
  secciones,
  tarjeta,
  titulo,
} from "./vistas.js";

const sesiones = new BroadcastChannel("atlas-sesion");
sesiones.onmessage = () => location.reload();
window.addEventListener("pageshow", (ev) => {
  if (ev.persisted) location.reload();
});
const $ = (selector) => document.querySelector(selector);
const modal = $("dialog"),
  main = $("main");
let perfil, revision, cuenta, clave, activos, catalogo, logros, objetos, actual, pagina, timer;
const tamanoLote = 120;
const cargaAlBajar = new IntersectionObserver(
  (entradas) => {
    for (const { target, isIntersecting } of entradas) {
      if (isIntersecting && target.isConnected && !target.hidden) target.click();
    }
  },
  { rootMargin: "0px 0px 900px" },
);
let p = vacio(),
  filtro = "",
  busqueda = "",
  estadoFiltro = "",
  limite = tamanoLote,
  ocupado = false;

async function api(accion, datos) {
  const r = await fetch(
    "/api/" + accion,
    datos
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...datos, cuenta }),
        }
      : { cache: "no-store" },
  );
  const json = await r.json();
  if (!r.ok) {
    if (r.status === 401 && accion === "diario") return null;
    if (r.status === 401 && perfil) location.reload();
    throw Object.assign(Error(json.error || "No se pudo guardar."), { codigo: r.status });
  }
  return json;
}
function aviso(texto) {
  clearTimeout(timer);
  $("#aviso").textContent = texto;
  timer = setTimeout(() => ($("#aviso").textContent = ""), 5000);
}
function abrir(html, fijo = false) {
  modal.innerHTML =
    (fijo
      ? ""
      : '<button class="cerrar icono" data-accion="cerrar" aria-label="Cerrar">' +
        ic("cruz") +
        "</button>") + html;
  modal.setAttribute("closedby", fijo ? "none" : "any");
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function error(err) {
  const msg = err.message || "No se pudo conectar.";
  if (!modal.open) return aviso(msg);
  modal.querySelector(".error")?.remove();
  const campo = document.createElement("p");
  campo.className = "error";
  campo.role = "alert";
  campo.textContent = msg;
  modal.append(campo);
  campo.scrollIntoView({ block: "nearest" });
}
function descargar(nombre, texto, tipo = "text/plain") {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
const estado = (i) => estadoDe(i, p, logros, objetos);
const cantidad = (lista) => lista.filter((i) => estado(i).listo).length;
const porId = (id) => activos.find((i) => i.id === id);
const calendario = crearCalendario(porId, estado);
const recordar = (i) =>
  (p.recientes = [i.id, ...p.recientes.filter((x) => x !== i.id)].slice(0, 40));
const alternar = (lista, id) =>
  lista.includes(id) ? lista.filter((x) => x !== id) : [id, ...lista];

async function cargar(datos) {
  const d = datos === undefined ? await api("diario") : datos;
  perfil = d?.perfil;
  revision = d?.revision;
  cuenta = d?.cuenta;
  p = { ...vacio(), ...d?.progreso };
  logros = perfil
    ? cruzar(
        catalogo.filter((i) => i.clase === "Insignia"),
        perfil,
      )
    : new Set();
  objetos = new Set((perfil?.inventario || []).map(normalizar));
  activos = [...p.farm, ...catalogo];
}
async function guardar(cambio, mensaje = "Guardado en tu diario") {
  const antes = structuredClone(p);
  try {
    cambio();
    const r = await api("guardar", { progreso: p, revision });
    revision = r.revision;
    activos = [...p.farm, ...catalogo];
  } catch (err) {
    p = antes;
    if (err.codigo === 409) {
      modal.close();
      await cargar();
    }
    if (modal.open && actual && modal.querySelector("[data-paso]"))
      abrir(detalle(actual, estado, p));
    render();
    throw err;
  }
  render();
  aviso(mensaje);
}
function cuentaNecesaria() {
  if (perfil) return false;
  abrir(
    titulo("Guardá tu progreso") +
      "<p>Creá un diario para guardar pasos, materiales y notas privadas.</p>" +
      boton("volver", "Crear diario", "flecha", "primario") +
      boton("entrar", "Ya tengo clave", "llave", "enlace"),
  );
  return true;
}
function mostrarClave(valor) {
  clave = valor;
  abrir(
    titulo("Guardá tu clave privada") +
      `<p>Esta clave abre tu diario desde otro dispositivo. Descargala y guardala en un lugar seguro. Quien la tenga podrá entrar.</p>
    <p>Si perdés la clave y cerrás todas las sesiones, no podremos recuperarla con tu nombre de AQW.</p>
    <div class="acciones">${boton("descargar", "Descargar clave", "llave", "primario")}${boton("copiar", "Copiar clave", "")}</div>
    <button data-accion="continuar" class="enlace" disabled>Ya la guardé · Continuar</button>`,
    true,
  );
}
function cabecera() {
  $("nav").innerHTML = Object.entries(secciones)
    .map(
      ([id, [nombre, ico]]) =>
        `<a href="#${id}" ${id === pagina ? 'aria-current="page"' : ""}>${ic(ico)}${nombre}</a>`,
    )
    .join("");
  $("#sesion").innerHTML = perfil
    ? `<button class="usuario" data-accion="cuenta">
    <span class="avatar">${ic("escudo")}</span><span>${e(perfil.nombre)}<small>Nivel ${perfil.nivel}</small></span>${ic("abajo")}</button>`
    : boton("entrar", "Ingresar", "llave");
}

function inicio() {
  const battle = catalogo.filter((i) => i.grupo === "Battle");
  const historias = catalogo.filter((i) => i.clase === "Historia");
  const plan = sugerir(activos, p, estado);
  const destacada = plan[0];
  const faltan = battle.filter((i) => !estado(i).listo && i.tipo !== "Retirada").length;
  const tarjetas = perfil
    ? [
        tarjeta(
          "insignias",
          "Insignias Battle",
          "espada",
          cantidad(battle),
          battle.length,
          faltan + (faltan === 1 ? " pendiente" : " pendientes") + " sin contar retiradas",
          "oro",
        ),
        tarjeta(
          "farm",
          "Farmeo",
          "bolsa",
          cantidad(p.farm),
          p.farm.length,
          "Objetivos completados",
          "lila",
        ),
        tarjeta(
          "historias",
          "Historias",
          "libro",
          cantidad(historias),
          historias.length,
          "Capítulos completados",
          "verde",
        ),
      ]
    : [
        tarjeta(
          "insignias",
          "Insignias",
          "medalla",
          catalogo.filter((i) => i.clase === "Insignia").length,
          null,
          battle.length + " de la categoría Battle",
          "oro",
        ),
        tarjeta(
          "farm",
          "Misiones",
          "bolsa",
          catalogo.filter((i) => i.clase === "Aventura").length,
          null,
          "Aventuras del Book of Lore",
          "lila",
        ),
        tarjeta(
          "historias",
          "Historias",
          "libro",
          historias.length,
          null,
          "Capítulos para explorar",
          "verde",
        ),
      ];
  const agenda = plan.filter((i) => i !== destacada).slice(0, 5);
  main.innerHTML =
    (perfil ? portada(destacada, estado, perfil) : bienvenida()) +
    '<section class="tarjetas">' +
    tarjetas.join("") +
    "</section>" +
    (perfil
      ? `<section class="doble"><div><div class="linea"><h2>Próximos objetivos</h2><a class="enlace" href="#farm">Ver farmeo ${ic("flecha")}</a></div>
      <div class="lista">${agenda.map((i) => fila(i, estado, p)).join("") || "<p>Fijá un objetivo para tenerlo a mano.</p>"}</div></div>
      <div><div class="linea"><h2>Tu personaje</h2></div><div class="panel">
      <div class="perfil"><span class="avatar">${ic("escudo")}</span><div><h3>${e(perfil.nombre)}</h3><small>Nivel ${perfil.nivel} · ${e(perfil.clase)}</small></div></div>
      <p class="linea">Insignias obtenidas <b>${perfil.insignias.length}</b></p>
      <p class="linea">Inventario público <b>${perfil.inventario?.length ?? "Sin datos"}</b></p>
      <small class="metas">${ic("nube")} ${new Date(perfil.fecha).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}</small>
      <a class="enlace" target="_blank" rel="noopener" href="https://account.aq.com/CharPage?id=${encodeURIComponent(perfil.nombre)}">Ver perfil de AQW ${ic("externo")}</a></div></div></section>`
      : "");
}
function recortar() {
  if (pagina === "insignias") return catalogo.filter((i) => i.clase === "Insignia");
  if (pagina === "historias") return catalogo.filter((i) => i.clase === "Historia");
  return [...p.farm, ...catalogo.filter((i) => i.clase === "Aventura")];
}
function resultados() {
  const base = recortar().filter(
    (i) =>
      (!filtro || (filtro === "Mis objetivos" ? i.clase === "Farmeo" : i.grupo === filtro)) &&
      normalizar(
        i.nombre + " " + i.grupo + " " + (i.referencia || "") + " " + (i.guia || ""),
      ).includes(normalizar(busqueda)),
  );
  const retiradas = base.filter((i) => !estado(i).listo && i.tipo === "Retirada").length;
  $("#conteo").textContent = perfil
    ? cantidad(base) +
      " de " +
      base.length +
      " completados" +
      (retiradas ? " · " + retiradas + " retiradas sin obtener" : "")
    : base.length + " en el catálogo";
  const lista = base.filter((i) => {
    const { listo } = estado(i);
    if (estadoFiltro === "Archivados") return p.ocultos.includes(i.id);
    if (p.ocultos.includes(i.id)) return false;
    if (estadoFiltro === "Pendientes") return !listo && i.tipo !== "Retirada";
    if (estadoFiltro === "Completados") return listo;
    if (estadoFiltro === "Fijados") return p.fijados.includes(i.id);
    if (estadoFiltro === "Retiradas") return i.tipo === "Retirada" && !listo;
    return true;
  });
  if (pagina !== "historias")
    lista.sort(
      (a, b) =>
        Number(estado(a).listo) - Number(estado(b).listo) ||
        Number(a.tipo === "Retirada") - Number(b.tipo === "Retirada") ||
        Number(p.fijados.includes(b.id)) - Number(p.fijados.includes(a.id)),
    );
  const contenedor = $("#resultados");
  const mas = $("#mas");
  const pintar = (i, indice) => {
    const corte = pagina === "historias" && lista[indice - 1]?.grupo !== i.grupo;
    return (corte ? `<h3 class="capitulo">${e(i.grupo)}</h3>` : "") + fila(i, estado, p);
  };
  cargaAlBajar.disconnect();
  contenedor.innerHTML = lista.slice(0, limite).map(pintar).join("") ||
    '<p class="vacio">No hay objetivos con estos filtros.</p>';
  mas.hidden = lista.length <= limite;
  mas.onclick = () => {
    const inicio = limite;
    limite += tamanoLote;
    const nuevas = lista.slice(inicio, limite).map((i, n) => pintar(i, inicio + n));
    contenedor.insertAdjacentHTML("beforeend", nuevas.join(""));
    mas.hidden = lista.length <= limite;
    if (mas.hidden) cargaAlBajar.disconnect();
  };
  if (!mas.hidden) cargaAlBajar.observe(mas);
}
function listado() {
  const esFarm = pagina === "farm",
    esHistoria = pagina === "historias";
  const opciones = [...new Set(recortar().map((i) => i.grupo))];
  if (esFarm && perfil) opciones.unshift("Mis objetivos");
  const selector = (
    id,
    nombre,
    opciones,
    valor,
  ) => `<select id="${id}" aria-label="${nombre}"><option value="">${nombre}</option>
    ${opciones.map((x) => `<option ${valor === x ? "selected" : ""}>${e(x)}</option>`).join("")}</select>`;
  main.innerHTML = `<div class="linea encabezado"><div><div class="rotulo"><i></i> DIARIO DE LORE</div><h1>${secciones[pagina][0]}</h1></div>
  <div class="acciones">${
    esFarm
      ? boton("nuevo", "Agregar", "mas", "primario") + boton("importar", "Importar", "libro")
      : esHistoria
        ? boton("historias", "Completar todas", "listo") + enlace("the-story", "The Story")
        : enlace("character-page-badges", "Ver en la wiki")
  }</div></div>
  <div class="filtros"><label class="buscar">${ic("buscar")}<input id="buscar" aria-label="Buscar" placeholder="Buscar por nombre o misión" value="${e(busqueda)}"></label>
  ${selector("grupo", "Todas las categorías", opciones, filtro)}${selector("estado", "Todos los estados", ["Pendientes", "Completados", "Fijados", "Retiradas", "Archivados"], estadoFiltro)}</div>
  <div class="linea"><p id="conteo"></p>${boton("limpiar", "Limpiar filtros", "", "enlace")}</div>
  <div class="lista" id="resultados"></div><button class="secundario" id="mas">Mostrar más</button>`;
  resultados();
}
function render() {
  cargaAlBajar.disconnect();
  cabecera();
  if (pagina === "inicio") inicio();
  else if (pagina === "calendario") calendario(main);
  else listado();
}
function navegar() {
  pagina = Object.hasOwn(secciones, location.hash.slice(1)) ? location.hash.slice(1) : "inicio";
  filtro =
    pagina === "insignias" ? "Battle" : pagina === "farm" && p.farm.length ? "Mis objetivos" : "";
  busqueda = "";
  estadoFiltro = "";
  limite = tamanoLote;
  render();
  window.scrollTo(0, 0);
}
function mostrar(i) {
  actual = i;
  abrir(detalle(i, estado, p));
}
function ingresar() {
  abrir(
    titulo("Ingresar a mi diario") +
      `<form id="entrar"><label>Clave privada de Atlas<input type="password" autocomplete="current-password" name="clave" required placeholder="Pegá tu clave"></label>
  <p>También podés abrir el archivo que descargaste al crear tu diario.</p><input id="leer-clave" type="file" accept=".txt" aria-label="Cargar archivo de clave">
  <button class="primario">Ingresar ${ic("flecha")}</button></form>`,
  );
}
function miCuenta() {
  abrir(
    titulo(perfil.nombre) +
      `<p>Tu diario es privado. El nombre de AQW permite ver tu ficha pública, pero solo tu clave abre este diario.</p>
  <p>La sesión dura 90 días. Usá una clave nueva para revocar la anterior y cerrar las demás sesiones.</p>
  <div class="acciones">${boton("exportar", "Exportar progreso", "libro")}${boton("renovar", "Cambiar clave", "llave")}${boton("salir", "Cerrar sesión", "perfil")}</div>`,
  );
}
async function accion(a, id) {
  const i = porId(id);
  if (a === "cerrar") return modal.close();
  if (a === "volver") {
    modal.close();
    location.hash = "inicio";
    return;
  }
  if (a === "entrar") return ingresar();
  if (a === "detalle") return mostrar(i);
  if (a === "limpiar") {
    filtro = estadoFiltro = busqueda = "";
    limite = tamanoLote;
    listado();
    return;
  }
  if (cuentaNecesaria()) return;
  if (a === "descargar" || a === "copiar") {
    if (a === "descargar") descargar("AQW-Atlas-clave-privada.txt", clave);
    else await navigator.clipboard.writeText(clave);
    $('[data-accion="continuar"]').disabled = false;
    return;
  }
  if (a === "continuar") {
    clave = null;
    modal.close();
    return;
  }
  if (a === "cuenta") return miCuenta();
  if (a === "exportar")
    return descargar("AQW-Atlas-progreso.json", JSON.stringify(p, null, 2), "application/json");
  if (a === "renovar")
    return abrir(
      titulo("Cambiar clave") +
        "<p>La clave anterior dejará de funcionar y se cerrarán las otras sesiones.</p>" +
        boton("confirmar-clave", "Generar nueva clave", "llave", "primario"),
    );
  if (a === "confirmar-clave") {
    const nueva = await api("renovar", {});
    sesiones.postMessage("renovar");
    return mostrarClave(nueva.clave);
  }
  if (a === "salir") {
    await api("salir", {});
    sesiones.postMessage("salir");
    location.replace("/");
    return;
  }
  if (a === "sincronizar") {
    const r = await api("sincronizar", {});
    await cargar();
    if (!perfil) return location.reload();
    render();
    return aviso(
      r.parcial
        ? "Inventario no disponible. Conservamos la última lectura."
        : "Perfil actualizado · " + perfil.insignias.length + " insignias",
    );
  }
  if (a === "nuevo") return abrir(nuevo());
  if (a === "importar")
    return abrir(
      titulo("Importar objetivos") +
        `<form id="importar"><p>Elegí un archivo de Atlas o los favoritos en HTML. Se importan los objetivos de AQW Wiki sin duplicados. El resto de tus marcadores queda en el dispositivo. Las notas y los pasos completados no se reemplazan.</p>
    <input type="file" name="archivo" accept=".html,.json" aria-label="Archivo de objetivos" required><button class="primario">Importar objetivos</button></form>`,
    );
  if (a === "historias")
    return abrir(
      titulo("Completar historias") +
        "<p>Se marcarán todos los capítulos del catálogo. Podés reabrirlos individualmente.</p>" +
        boton("confirmar-historias", "Marcar todos", "listo", "primario"),
    );
  if (a === "confirmar-historias") {
    await guardar(() => {
      for (const j of recortar()) p.hechos[j.id] = [0];
    });
    modal.close();
    return;
  }
  if (!i) return;
  if (a === "fijar") {
    await guardar(() => {
      p.fijados = alternar(p.fijados, id);
      p.ocultos = p.ocultos.filter((x) => x !== id);
    });
    if (modal.open) {
      const b = modal.querySelector('[data-accion="fijar"]');
      if (b) b.innerHTML = ic("estrella") + (p.fijados.includes(id) ? "Desfijar" : "Fijar");
    }
  } else if (a === "archivar" || a === "listo") {
    await guardar(() => {
      if (a === "archivar") p.ocultos = alternar(p.ocultos, id);
      else {
        p.hechos[id] = estado(i).listo ? [] : i.pasos.map((_, n) => n);
        recordar(i);
      }
    });
    modal.close();
  }
}
function desdeUrl(url) {
  const u = new URL(url);
  if (!["http:", "https:"].includes(u.protocol) || u.hostname !== "aqwwiki.wikidot.com")
    throw Error("Usá un enlace de AQW Wiki.");
  return u.pathname.slice(1) + u.hash;
}
async function enviar(form) {
  const datos = Object.fromEntries(new FormData(form));
  if (["crear", "entrar"].includes(form.id)) {
    const r = await api(form.id, datos);
    await cargar();
    if (!perfil) throw Error("No se pudo iniciar la sesión. Habilitá cookies en este sitio.");
    sesiones.postMessage("entrar");
    modal.close();
    location.hash = "inicio";
    navegar();
    if (r.clave) mostrarClave(r.clave);
    return;
  }
  if (form.id === "notas") {
    await guardar(() => {
      p.notas[actual.id] = datos.nota;
      p.cantidades[actual.id] = [+datos.actual, +datos.meta];
      recordar(actual);
    });
  }
  if (form.id === "nuevo" || form.id === "importar") {
    let lista;
    if (form.id === "nuevo") {
      const pasos = datos.pasos
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);
      lista = [
        {
          nombre: datos.nombre.trim(),
          ruta: desdeUrl(datos.url),
          objeto: datos.objeto ? datos.nombre.trim() : "",
          pasos: pasos.length ? pasos : ["Conseguir " + datos.nombre.trim()],
        },
      ];
    } else {
      if (datos.archivo.size > 8e6) throw Error("El archivo supera 8 MB.");
      const t = await datos.archivo.text();
      if (/\.html?$/i.test(datos.archivo.name)) {
        const plantilla = document.createElement("template");
        plantilla.innerHTML = t;
        lista = [...plantilla.content.querySelectorAll("a[href]")].flatMap((a) => {
          try {
            const ruta = desdeUrl(a.getAttribute("href")),
              nombre = a.textContent.replace(/ - AQW$/i, "").trim();
            return [{ ruta, nombre, objeto: nombre, pasos: ["Completar " + nombre] }];
          } catch {
            return [];
          }
        });
      } else {
        const json = JSON.parse(t);
        lista = json.farm || json;
      }
    }
    const antes = p.farm.length;
    await guardar(() => importar(lista, p));
    filtro = "Mis objetivos";
    estadoFiltro = busqueda = "";
    listado();
    aviso(p.farm.length - antes + " objetivos nuevos");
  }
  modal.close();
}
async function ejecutar(fn) {
  if (ocupado) return;
  ocupado = true;
  document.body.setAttribute("aria-busy", "true");
  try {
    await fn();
  } catch (err) {
    error(err);
  } finally {
    ocupado = false;
    document.body.removeAttribute("aria-busy");
  }
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-accion]");
  if (b) ejecutar(() => accion(b.dataset.accion, b.dataset.id));
});
document.addEventListener("submit", (ev) => {
  ev.preventDefault();
  ejecutar(() => enviar(ev.target));
});
document.addEventListener("change", (ev) => {
  const el = ev.target;
  if (el.matches("[data-paso]"))
    ejecutar(async () => {
      if (cuentaNecesaria()) return;
      const i = actual;
      await guardar(() => {
        p.hechos[i.id] = alternar(p.hechos[i.id] || [], +el.dataset.paso);
        recordar(i);
      });
      if (!modal.open || actual !== i) return;
      const contador = modal.querySelector("h3 + small");
      if (contador) contador.textContent = estado(i).hechos.length + " / " + i.pasos.length;
      const listo = modal.querySelector('[data-accion="listo"]');
      if (listo) listo.innerHTML = ic("listo") + (estado(i).listo ? "Reabrir" : "Marcar listo");
    });
  if (el.id === "leer-clave" && el.files[0])
    ejecutar(async () => {
      $("#entrar input[name=clave]").value = (await el.files[0].text()).trim();
    });
  if (el.id === "grupo" || el.id === "estado") {
    filtro = $("#grupo").value;
    estadoFiltro = $("#estado").value;
    limite = tamanoLote;
    resultados();
  }
});
document.addEventListener("input", (ev) => {
  if (ev.target.id === "buscar") {
    busqueda = ev.target.value;
    limite = tamanoLote;
    resultados();
  }
});
document.addEventListener(
  "error",
  (ev) => {
    if (ev.target.matches?.(".emblema img")) ev.target.remove();
  },
  true,
);
// Compatibilidad con navegadores que aún no implementan el cierre exterior de <dialog>.
if (!("closedBy" in modal)) {
  let inicioFuera = false;
  const fuera = (ev) => {
    if (ev.target !== modal || modal.getAttribute("closedby") !== "any") return false;
    const { left, right, top, bottom } = modal.getBoundingClientRect();
    return ev.clientX < left || ev.clientX > right || ev.clientY < top || ev.clientY > bottom;
  };
  modal.addEventListener("pointerdown", (ev) => { inicioFuera = fuera(ev); });
  modal.addEventListener("click", (ev) => {
    if (inicioFuera && fuera(ev)) modal.close();
    inicioFuera = false;
  });
  modal.addEventListener("cancel", (ev) => {
    if (modal.getAttribute("closedby") === "none") ev.preventDefault();
  });
}
window.addEventListener("hashchange", () => {
  if (catalogo) navegar();
});
try {
  const [diario, ...listas] = await Promise.all([
    api("sesion"),
    ...["insignias", "historias", "aventuras"].map((x) =>
      fetch("/" + x + ".json").then((r) => r.json()),
    ),
  ]);
  catalogo = completarCatalogo(...listas);
  await cargar(diario);
  navegar();
} catch {
  main.innerHTML = '<p>No pudimos abrir el diario. <a href="/">Volver a intentar</a></p>';
}
