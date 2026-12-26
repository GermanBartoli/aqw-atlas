// Las etiquetas públicas de Artix no siempre coinciden con los títulos de la wiki.
const equivalencias = new Map([
  ["charpage:40", "Server Tester"],
  ["charpage:357", "ShadowScythe Champion"],
  ["charpage:718", "PTRrrrr Tester"],
]);
export const normalizar = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]/g, "");
export const wiki = (ruta) => "https://aqwwiki.wikidot.com/" + ruta;
export const rutaValida = (ruta) => typeof ruta === "string" && /^[\w:-]+(?:#[\w-]+)?$/.test(ruta);

export function cruzar(insignias, perfil) {
  const obtenidas = new Set();
  const asignadas = new Set();
  // Una imagen puede repetirse. Primero reservar coincidencias por título, luego por archivo único.
  for (const porImagen of [false, true]) {
    for (const [n, logro] of perfil.insignias.entries()) {
      if (asignadas.has(n)) continue;
      const candidatas = insignias.filter(
        (i) =>
          !obtenidas.has(i.id) &&
          i.grupo === logro.grupo &&
          (porImagen
            ? i.imagen.toLowerCase() === logro.imagen.toLowerCase()
            : normalizar(equivalencias.get(i.id) || i.nombre) === normalizar(logro.nombre)),
      );
      if (candidatas.length === 1) {
        obtenidas.add(candidatas[0].id);
        asignadas.add(n);
      }
    }
  }
  return obtenidas;
}

export const rutas = {
  "charpage:407": [
    "Esperá el evento de viernes 13 y entrá a /join punt.",
    "Tocá el signo de admiración sobre Hargoyle y aceptá Punt Zorbak.",
    "Conseguí 13 puntos en el minijuego para obtener Zorbak Be Punted.",
    "Entregá la misión y sincronizá tu perfil.",
  ],
  "charpage:597": [
    "Alcanzá el nivel 100 y visitá a Vohu en /join ultraspeaker.",
    "Reuní Fire Champion’s Armor y Empowered Drakath Armor.",
    "Conseguí Void Beetle Warlord y Malgor the ShadowLord.",
    "Completá el equipo con Classic Hollowborn Paladin Armor y Awescended.",
    "Entregá Goddess of War y 5 Malgor Insignia en The Goddess of War.",
    "Con la armadura en el inventario, aceptá Radiant Goddess of War Badge.",
    "Derrotá a The Mainyu, conseguí Licorice Scale y entregá la misión.",
  ],
  "charpage:507": [
    "Visitá a Lae y revisá los requisitos de Hollowborn DoomKnight.",
    "Completá A Dark Knight Returns.",
  ],
  "charpage:772": ["Abrí las misiones de la Nación con Lae.", "Completá Tug and Pull."],
  "charpage:683": ["Buscá la sección Dianoia de Aranx.", "Completá Luctus in Perpetuum."],
  "charpage:695": [
    "Consultá la receta de Hollowborn Vindicator.",
    "Conseguí Hollowborn Vindicator.",
  ],
};

export function completarCatalogo(insignias, historias, aventuras) {
  return [
    ...insignias.map((i) => ({
      ...i,
      clase: "Insignia",
      pasos:
        rutas[i.id] ||
        (i.referencia
          ? ["Revisar los requisitos de la insignia", i.referencia, "Confirmar la obtención en AQW"]
          : ["Revisar los requisitos en la wiki", "Conseguir la insignia"]),
    })),
    ...historias.map((i) => ({ ...i, clase: "Historia", pasos: ["Completar el capítulo"] })),
    ...aventuras.map((i) => ({
      ...i,
      id: "aventura:" + i.id,
      guia: i.id,
      clase: "Aventura",
      pasos: ["Completar la aventura"],
    })),
  ];
}

export function validarObjetivo(i) {
  if (
    !i ||
    !rutaValida(i.ruta) ||
    !i.nombre ||
    typeof i.nombre !== "string" ||
    i.nombre.length > 120 ||
    !Array.isArray(i.pasos) ||
    !i.pasos.length ||
    i.pasos.length > 120 ||
    !i.pasos.every((p) => typeof p === "string" && p.length && p.length <= 220)
  )
    throw Error("Revisá el nombre, el enlace y los pasos.");
  return {
    id: "farm:" + i.ruta,
    clase: "Farmeo",
    nombre: i.nombre,
    guia: rutaValida(i.guia) ? i.guia : i.ruta,
    ruta: i.ruta,
    grupo: ["Legend", "Seasonal", "Farm", "AQW"].includes(i.grupo) ? i.grupo : "Farm",
    pasos: i.pasos,
    objeto: typeof i.objeto === "string" ? i.objeto : "",
    insignia: rutaValida(i.insignia) ? i.insignia : "",
  };
}

export function importar(lista, progreso) {
  if (!Array.isArray(lista) || !lista.length || lista.length > 250)
    throw Error("Usá una lista de 1 a 250 objetivos.");
  const nuevos = lista.map(validarObjetivo);
  for (const i of nuevos) {
    if (!progreso.farm.some((x) => x.id === i.id)) progreso.farm.push(i);
  }
}

export const vacio = () => ({
  farm: [],
  hechos: {},
  notas: {},
  fijados: [],
  recientes: [],
  cantidades: {},
  ocultos: [],
});

export function estadoDe(i, progreso, logros, objetos) {
  const automatico =
    logros.has(i.id) ||
    logros.has(i.insignia) ||
    Boolean(i.objeto && objetos.has(normalizar(i.objeto)));
  const hechos = automatico ? i.pasos.map((_, n) => n) : progreso.hechos[i.id] || [];
  return { automatico, hechos, listo: hechos.length === i.pasos.length };
}

export function sugerir(lista, progreso, estado) {
  const orden = [...new Set([...progreso.fijados, ...progreso.recientes])];
  const prioridad = (i) => {
    const posicion = orden.indexOf(i.id);
    if (posicion >= 0) return posicion;
    if (i.grupo === "Battle" && i.tipo === "Normal") return 10000;
    if (i.clase === "Farmeo") return 10001;
    if (i.grupo === "Epic Hero" && i.tipo === "Normal") return 10002;
    if (i.grupo === "Battle") return 10003;
    return 10004;
  };
  return lista
    .filter(
      (i) =>
        i.tipo !== "Retirada" &&
        !estado(i).listo &&
        !progreso.ocultos.includes(i.id) &&
        (orden.includes(i.id) ||
          i.clase === "Farmeo" ||
          i.clase === "Historia" ||
          ["Battle", "Epic Hero"].includes(i.grupo)),
    )
    .sort((a, b) => prioridad(a) - prioridad(b));
}
