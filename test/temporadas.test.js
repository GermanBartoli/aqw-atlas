import { expect, it } from "vite-plus/test";
import {
  diasDelMes,
  presentar,
  siguienteViernes13,
  temporadaDelMes,
  viernes13,
} from "../web/temporadas.js";

it("clasifica anuncios de Artix y conserva sus nombres originales", () => {
  const bono = { titulo: "Double Rep Boost 3.13.26", fecha: "2026-03-13" };
  expect(presentar(bono)).toEqual({ ...bono, tipo: "bono", nombre: "Reputación x2" });
  expect(presentar({ titulo: "Mid-Week Update 12.29.26" }).tipo).toBe("novedad");
  expect(presentar({ titulo: "Frostval Limited Quantity Sets" }).tipo).toBe("evento");
});

it("calcula meses de lunes a domingo, años bisiestos y el siguiente viernes 13", () => {
  expect(diasDelMes(2024, 2)).toEqual({ inicio: 3, cantidad: 29 });
  expect(diasDelMes(2027, 2)).toEqual({ inicio: 0, cantidad: 28 });
  expect(viernes13(2026, 12)).toBe(false);
  expect(siguienteViernes13("2026-12-27")).toEqual({ anio: 2027, mes: 8 });
  expect(siguienteViernes13("2027-08-13")).toEqual({ anio: 2027, mes: 8 });
  expect(temporadaDelMes(2027, 8)[0][1]).toBe("Viernes 13");
  for (let mes = 1; mes <= 12; mes++) expect(temporadaDelMes(2028, mes).length).toBeGreaterThan(0);
  expect(temporadaDelMes(2028, 12)[0][1]).toBe("Frostval");
});
