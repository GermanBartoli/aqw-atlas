const lineas = {
  calendario:
    "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M8 3v4m8-4v4M3 10h18M8 15h.1m3.9 0h.1m3.9 0h.1",
  inicio: "M3 10 12 3l9 7v11h-6v-7H9v7H3z",
  medalla: "M8 13 6 22l6-3 6 3-2-9 M12 2a6.5 6.5 0 1 0 .01 0 M10 8l1.4 1.4L14 6.8",
  espada:
    "m3 21 5-5m-4-4 8 8M7 15 17 4l5-2-2 5L9 17M3 2l5 2 3 3-3 3-4-3zM14 15l3 3m-3 2 7-7m-4 4 4 4",
  libro: "M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15",
  bolsa: "M6 8h12a3 3 0 0 1 3 3v10H3V11a3 3 0 0 1 3-3M8 7V6a4 4 0 0 1 8 0v1M3 13h18m-11-1v4h4v-4",
  actualizar: "M20 9a8.5 8.5 0 0 0-14-3L3 9m0-6v6h6m-5 6a8.5 8.5 0 0 0 14 3l3-3m0 6v-6h-6",
  perfil: "M12 3a4 4 0 1 0 .01 0M4 21v-2a8 6 0 0 1 16 0v2z",
  flecha: "M4 12h16m-6-6 6 6-6 6",
  ir: "m9 6 6 6-6 6",
  abajo: "m6 9 6 6 6-6",
  cruz: "m6 6 12 12M6 18 18 6",
  mas: "M5 12h14M12 5v14",
  listo: "m5 12 5 5L20 7",
  externo: "M14 3h7v7m0-7L10 14m9 0v6H4V5h6",
  estrella: "m12 2 3.1 6.5L22 10l-5 5 1.2 7-6.2-3.5L5.8 22 7 15l-5-5 6.9-1.5z",
  buscar: "M10 3a7 7 0 1 0 .01 0M15 15l6 6",
  llave: "M14 4a6 6 0 0 0-5 8L2 19v3h4v-3h3v-3h3l1-1A6 6 0 1 0 14 4M17 8h.01",
  reloj: "M12 2a10 10 0 1 0 .01 0M12 6v6l4 2",
  escudo: "M12 2 3 6v5c0 6 5 9 9 11 4-2 9-5 9-11V6zM8 12l3 3 5-6",
  mapa: "M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zM9 3v15m6-12v15",
  nube: "M7 18a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8H7m2-5 2 2 4-4",
};
export const icono = (nombre) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + lineas[nombre] + '"/></svg>';
