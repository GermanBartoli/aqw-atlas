// Las ventanas habituales provienen de AQW Wiki. Solo Artix confirma la apertura en el juego.
export const temporadas = [
  [[1], "Año Nuevo", "new-years", ["story:new-years"]],
  [[1], "Cumpleaños de Nulgath", "staff-birthday"],
  [[1, 2], "Año Nuevo de Akiba", "akiba-new-year"],
  [[2], "Groundhorc’s Day", "groundhorc-s-day"],
  [[2], "Heroes Heart Day", "heroes-heart-day"],
  [[2], "Carnaval", "carnaval-event"],
  [[3], "Cumpleaños de Dage", "staff-birthday"],
  [[3], "Good Luck Day", "good-luck-day"],
  [[3, 4], "Grenwog", "grenwog-event"],
  [[4], "April Fools’ Day", "april-fools-day", ["charpage:741", "charpage:632", "charpage:465"]],
  [[4], "Día de la Tierra", "earth-day"],
  [[5], "May the 4th", "may-the-4th"],
  [[5], "Cinco de Mayo", "cinco-de-mayo"],
  [[5, 6, 7, 8], "Summer Break", "summer-break"],
  [[6], "Día del Padre", "father-s-day"],
  [[7], "Freedom Day", "freedom-day"],
  [[7], "Frostval en julio", "frostval-in-july"],
  [[8], "Independencia de Indonesia", "indonesian-day", ["charpage:706"]],
  [[8, 9], "Back to School", "back-to-school"],
  [[9], "Talk Like a Pirate Day", "talk-like-a-pirate-day"],
  [[10], "Aniversario de AQWorlds", "aqworlds-birthday"],
  [[10], "Mogloween", "mogloween", ["story:mogloween"]],
  [[11], "Harvest Day", "harvest-day", ["story:harvest-day", "charpage:42"]],
  [[11], "Black Friday", "black-friday"],
  [[11], "Cyber Monday", "cyber-monday"],
  [[12], "Frostval", "frostval", ["story:frostval"]],
];

export const meses = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];
export const dias = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
export const dos = (n) => String(n).padStart(2, "0");
export const fechaDe = (anio, mes, dia) => anio + "-" + dos(mes) + "-" + dos(dia);
export function diasDelMes(anio, mes) {
  const inicio = (new Date(Date.UTC(anio, mes - 1, 1)).getUTCDay() + 6) % 7;
  const cantidad = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  return { inicio, cantidad };
}
export function viernes13(anio, mes) {
  return new Date(Date.UTC(anio, mes - 1, 13)).getUTCDay() === 5;
}
export function temporadaDelMes(anio, mes) {
  const lista = temporadas.filter(([ventana]) => ventana.includes(mes));
  if (viernes13(anio, mes))
    lista.unshift([[mes], "Viernes 13", "friday-13th", ["charpage:407", "charpage:41"]]);
  return lista;
}
export function siguienteViernes13(hoy) {
  const anio = Number(hoy.slice(0, 4));
  for (let a = anio; a <= anio + 1; a++) {
    for (let m = 1; m <= 12; m++) {
      if (viernes13(a, m) && fechaDe(a, m, 13) >= hoy) return { anio: a, mes: m };
    }
  }
}
const traducciones = new Map([
  ["Double ALL Boost", "Oro, XP, reputación y puntos de clase x2"],
  ["Double Class Points Boost", "Puntos de clase x2"],
  ["Double EXP Boost", "Experiencia x2"],
  ["Double Gold Boost", "Oro x2"],
  ["Double Rep Boost", "Reputación x2"],
  ["Resource Boost Break", "Pausa de bonos de recursos"],
  ["Mid-Week Update", "Actualización de mitad de semana"],
  ["Members: Free Keys Available", "Llaves gratis para miembros"],
]);
export function presentar(evento) {
  const titulo = evento.titulo.replace(/\s+\d{1,2}\.\d{1,3}\.\d{2,4}$/, "");
  const tipo = /boost|double|buff/i.test(titulo)
    ? "bono"
    : /mid.?week|update/i.test(titulo)
      ? "novedad"
      : "evento";
  const nombre = traducciones.get(titulo) || titulo.replace(/^(.+) Boost$/i, "Bono de $1");
  return { ...evento, tipo, nombre };
}
