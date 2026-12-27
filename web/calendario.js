import { icono as ic } from "./iconos.js";
import { e } from "./vistas.js";
import { wiki } from "./progreso.js";
import {
  dias,
  diasDelMes,
  dos,
  fechaDe,
  meses,
  presentar,
  siguienteViernes13,
  temporadaDelMes,
} from "./temporadas.js";
import "./calendario.css";

const artix = "https://www.artix.com/calendar/";
const tipos = { evento: "Eventos", bono: "Bonos", novedad: "Actualizaciones" };
const marcador = (tipo) => `<i class="punto ${tipo}" aria-hidden="true"></i>`;
const externo = (url, nombre, clase = "enlace") =>
  `<a class="${clase}" href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(nombre)} ${ic("externo")}</a>`;
const fechaCorta = (s) =>
  `${Number(s.slice(8))} de ${meses[Number(s.slice(5, 7)) - 1].toLowerCase()}`;
const fechaLocal = () => {
  const d = new Date();
  return fechaDe(d.getFullYear(), d.getMonth() + 1, d.getDate());
};

function cuadricula(anio, mes, hoy, dia, eventos) {
  const { inicio, cantidad } = diasDelMes(anio, mes);
  const celdas = [];
  for (let i = 0; i < inicio; i++) celdas.push('<span aria-hidden="true"></span>');
  for (let n = 1; n <= cantidad; n++) {
    const fecha = fechaDe(anio, mes, n);
    const lista = eventos.filter((item) => item.fecha === fecha);
    const puntos = lista.map((item) => marcador(item.tipo)).join("");
    const etiqueta =
      fechaCorta(fecha) +
      " · " +
      (lista.length ? lista.map((x) => x.nombre).join(", ") : "Sin anuncios");
    celdas.push(`<button class="dia ${fecha < hoy ? "pasado" : ""}" data-dia="${n}" aria-label="${e(etiqueta)}"
      aria-pressed="${dia === n}" ${fecha === hoy ? 'aria-current="date"' : ""}>
      <span>${n}</span><span class="marcas">${puntos}</span></button>`);
  }
  return `<div class="semana">${dias.map((d) => `<span>${d}</span>`).join("")}</div><div class="dias-mes">${celdas.join("")}</div>`;
}

function entrada(item, hoy) {
  const mes = meses[Number(item.fecha.slice(5, 7)) - 1];
  return `<a href="${e(item.url)}" target="_blank" rel="noopener noreferrer" class="anuncio" title="${e(item.titulo)}">
    <time datetime="${item.fecha}"><b>${item.fecha.slice(8)}</b>${mes.slice(0, 3)}</time>
    <span><small>${marcador(item.tipo)}${tipos[item.tipo]}${item.fecha === hoy ? " · Hoy" : ""}</small>
    <strong>${e(item.nombre)}</strong></span>${ic("externo")}</a>`;
}

export function crearCalendario(porId, estado) {
  let hoy = fechaLocal(),
    anio = +hoy.slice(0, 4),
    mes = +hoy.slice(5, 7);
  let vista = "mes",
    dia = 0,
    tipo = "",
    completo = false;
  let agenda = [],
    consulta = 0,
    anterior = false,
    fallo = false,
    cargando = false;
  let contenedor;

  function objetivo(id) {
    const i = porId(id);
    if (!i) return "";
    const listo = estado(i).listo;
    return `<button class="objetivo-evento ${listo ? "obtenido" : ""}" data-accion="detalle" data-id="${e(i.id)}">${ic(listo ? "listo" : i.clase === "Historia" ? "libro" : "medalla")} ${e(i.nombre)} ${ic("ir")}</button>`;
  }

  function recurrentes(m) {
    return temporadaDelMes(anio, m)
      .map(([ventana, nombre, ruta, ids = []]) => {
        const periodo =
          ventana.length > 1 ? meses[ventana[0] - 1] + " – " + meses[ventana.at(-1) - 1] : "";
        return `<div class="temporada">${externo(wiki(ruta), nombre)}
        ${periodo ? `<small>${periodo}</small>` : ""}
        ${ids.length ? `<div class="acciones">${ids.map(objetivo).join("")}</div>` : ""}</div>`;
      })
      .join("");
  }

  function anual() {
    return `<p class="leyenda-anual">Meses habituales según AQW Wiki. Artix confirma las fechas de cada edición en la agenda mensual.</p>
      <div class="grilla-anual">${meses
        .map(
          (nombre, n) => `<section class="panel">
        <button data-mes="${n + 1}" class="titulo-temporada"><span>${dos(n + 1)}</span>${nombre} ${ic("ir")}</button>
        ${recurrentes(n + 1)}</section>`,
        )
        .join("")}</div>`;
  }

  function mensual() {
    const prefijo = fechaDe(anio, mes, 1).slice(0, 7);
    const delMes = agenda.filter((i) => i.fecha.startsWith(prefijo));
    const visibles = delMes.filter((i) => !tipo || i.tipo === tipo);
    const fecha = fechaDe(anio, mes, dia);
    const desdeHoy = !dia && !completo && prefijo === hoy.slice(0, 7);
    const lista = visibles.filter((i) => (dia ? i.fecha === fecha : !desdeHoy || i.fecha >= hoy));
    const titulo = dia ? fechaCorta(fecha) : desdeHoy ? "Desde hoy" : "Agenda del mes";
    const sinDatos = fallo
      ? "No se pudo leer la agenda de Artix."
      : !delMes.length
        ? "La agenda de Artix no tiene anuncios para este mes."
        : dia
          ? "Sin anuncios para este día."
          : desdeHoy
            ? "No quedan anuncios este mes con este filtro."
            : "Sin anuncios para este filtro.";
    const texto = consulta
      ? new Date(consulta).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })
      : "";
    return `<div class="agenda-mensual">
      <section class="panel almanaque">
        <div class="filtros-agenda" aria-label="Filtrar por tipo">
        <button data-tipo="" aria-pressed="${!tipo}">Todo</button>
        ${Object.entries(tipos)
          .map(
            ([id, nombre]) =>
              `<button data-tipo="${id}" aria-pressed="${tipo === id}">${marcador(id)}${nombre}</button>`,
          )
          .join("")}
        </div>
        ${cuadricula(anio, mes, hoy, dia, visibles)}
        <div class="pie-agenda"><span>${visibles.length} ${visibles.length === 1 ? "anuncio" : "anuncios"} en ${meses[mes - 1].toLowerCase()}</span>
          ${consulta ? `<span>${anterior ? "Última copia disponible" : "Consulta"} · ${e(texto)}</span>` : ""}</div>
      </section>
      <section class="panel lista-agenda" aria-label="Anuncios de Artix" aria-live="polite">
        <div class="linea"><h3>${titulo}</h3>${dia || desdeHoy ? '<button class="enlace" data-cal="todos">Ver mes</button>' : ""}</div>
        <div class="anuncios">
          ${cargando ? '<p role="status">Consultando Artix…</p>' : lista.map((item) => entrada(item, hoy)).join("") || `<p>${sinDatos}</p>`}
          ${fallo || anterior ? '<button data-cal="reintentar" class="enlace">Volver a consultar</button>' : ""}
        </div>
      </section>
    </div>
    <div class="linea cabecera-temporada"><h2>Temporadas de ${meses[mes - 1].toLowerCase()}</h2><button class="enlace" data-vista="anual">Ver todo el año ${ic("flecha")}</button></div>
    <p class="leyenda-anual">Guía de la wiki. La fecha de regreso puede variar cada año.</p>
    <div class="panel resumen-temporadas">${recurrentes(mes)}</div>`;
  }

  function pintar() {
    if (!contenedor?.isConnected) return;
    const foco = document.activeElement;
    const conservar = contenedor.contains(foco)
      ? ["cal", "vista", "tipo", "dia"].find((k) => k in foco.dataset)
      : "";
    const anualActiva = vista === "anual";
    const proximo = siguienteViernes13(hoy);
    const titulo = anualActiva ? anio : meses[mes - 1] + " " + anio;
    const intervalo = anualActiva ? "Año" : "Mes";
    contenedor.innerHTML = `<div class="linea encabezado">
      <div><div class="rotulo"><i></i> EVENTOS DE AQWORLDS</div><h1>Calendario</h1></div>
      ${externo(artix, "Calendario de Artix", "boton secundario")}
    </div>
    <div class="mandos-agenda">
      <div class="modos-agenda"><button data-vista="mes" aria-pressed="${!anualActiva}">Agenda mensual</button><button data-vista="anual" aria-pressed="${anualActiva}">Eventos anuales</button></div>
      <div class="periodo"><button data-cal="anterior" aria-label="${intervalo} anterior">${ic("ir")}</button>
        <h2 aria-live="polite">${titulo}</h2>
        <button data-cal="siguiente" aria-label="${intervalo} siguiente">${ic("ir")}</button>
        <button data-cal="hoy" class="hoy">Hoy</button></div>
    </div>
    ${anualActiva ? anual() : mensual()}
    <section class="panel proximo-viernes">
      <div>${ic("calendario")}<strong>Próximo viernes 13</strong></div>
      <button class="enlace" data-viernes>13 de ${meses[proximo.mes - 1].toLowerCase()} de ${proximo.anio} ${ic("ir")}</button>
      ${objetivo("charpage:407")}
      <small>El día se calcula según el calendario. Consultá el anuncio de Artix para confirmar la apertura del evento.</small>
    </section>`;
    if (conservar)
      contenedor
        .querySelector(`[data-${conservar}="${foco.dataset[conservar]}"]`)
        ?.focus({ preventScroll: true });
  }

  async function consultar() {
    if (cargando) return;
    cargando = true;
    pintar();
    try {
      const respuesta = await fetch("/api/calendario");
      if (!respuesta.ok) throw Error();
      const datos = await respuesta.json();
      agenda = datos.eventos.map(presentar);
      consulta = datos.consulta;
      anterior = respuesta.headers.get("X-Agenda") === "anterior";
      fallo = false;
    } catch {
      fallo = !agenda.length;
      anterior = !fallo;
    } finally {
      cargando = false;
      pintar();
    }
  }

  function manejar(ev) {
    const control = ev.target.closest("button");
    if (!control || control.hasAttribute("data-accion")) return;
    const d = control.dataset;
    if (d.cal === "reintentar") return consultar();
    let subir = false;
    if (d.vista) {
      vista = d.vista;
      dia = 0;
      completo = false;
      subir = true;
    } else if (d.mes || "viernes" in d || d.cal === "hoy") {
      hoy = fechaLocal();
      const siguiente = siguienteViernes13(hoy);
      if (d.mes) mes = +d.mes;
      else {
        anio = "viernes" in d ? siguiente.anio : +hoy.slice(0, 4);
        mes = "viernes" in d ? siguiente.mes : +hoy.slice(5, 7);
      }
      vista = "mes";
      dia = "viernes" in d ? 13 : 0;
      tipo = "";
      completo = false;
      subir = true;
    } else if (d.cal === "siguiente" || d.cal === "anterior") {
      const paso = d.cal === "siguiente" ? 1 : -1;
      const fecha = new Date(Date.UTC(anio, mes - 1 + (vista === "mes" ? paso : paso * 12), 1));
      if (fecha.getUTCFullYear() < 2008 || fecha.getUTCFullYear() > 9998) return;
      anio = fecha.getUTCFullYear();
      mes = fecha.getUTCMonth() + 1;
      dia = 0;
      completo = true;
    } else if (d.cal === "todos") {
      dia = 0;
      completo = true;
    } else if ("tipo" in d) {
      tipo = d.tipo;
      dia = 0;
      completo = true;
    } else if (d.dia) {
      dia = dia === +d.dia ? 0 : +d.dia;
      completo = true;
    }
    pintar();
    if (subir) window.scrollTo(0, 0);
  }

  return (main) => {
    hoy = fechaLocal();
    main.innerHTML = '<div class="calendario"></div>';
    contenedor = main.firstElementChild;
    contenedor.addEventListener("click", manejar);
    if (!cargando && Date.now() - consulta >= 3600000) consultar();
    else pintar();
  };
}
