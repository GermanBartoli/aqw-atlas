import test from "node:test";
import assert from "node:assert/strict";
import { presentar } from "../web/temporadas.js";
test("La agenda traduce las novedades y distingue bonos de eventos", () => {
  assert.deepEqual(presentar({ titulo: "Mid-Week Update 12.04.2026" }), {
    titulo: "Mid-Week Update 12.04.2026",
    nombre: "Actualización de mitad de semana",
    tipo: "novedad",
  });
  assert.equal(presentar({ titulo: "Extra Boost" }).nombre, "Bono de Extra");
  assert.equal(presentar({ titulo: "Double Gold Boost" }).tipo, "bono");
  assert.equal(presentar({ titulo: "Feria" }).tipo, "evento");
});
