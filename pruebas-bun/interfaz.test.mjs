import test from "node:test";
import assert from "node:assert/strict";
import { diasDelMes, viernes13, siguienteViernes13, temporadaDelMes } from "../web/temporadas.js";
test("El calendario contempla años bisiestos sin cambiar el inicio de la semana", () => {
  assert.deepEqual(diasDelMes(2024, 2), { inicio: 3, cantidad: 29 });
  assert.equal(diasDelMes(2025, 2).cantidad, 28);
});
test("El próximo viernes 13 incluye hoy y busca el año siguiente si hace falta", () => {
  assert.equal(viernes13(2026, 11), true);
  assert.equal(temporadaDelMes(2026, 11)[0][1], "Viernes 13");
  assert.deepEqual(siguienteViernes13("2026-11-13"), { anio: 2026, mes: 11 });
  assert.deepEqual(siguienteViernes13("2026-11-14"), { anio: 2027, mes: 8 });
});
