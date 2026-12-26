import { expect, it } from "vite-plus/test";
import { cruzar, estadoDe, importar, sugerir, vacio } from "../web/progreso.js";

it("el mismo archivo de imagen no da dos logros y se aplican equivalencias", () => {
  const insignias = ["718", "40", "357"].map((n, i) => ({
    id: "charpage:" + n,
    grupo: "Battle",
    nombre: ["PTRrrrr Tester", "PTR Server Tester", "ShadowVault Champion"][i],
    imagen: "x.jpg",
  }));
  const datos = {
    insignias: [
      { nombre: "Server Tester", grupo: "Battle", imagen: "x.jpg" },
      { nombre: "ShadowScythe Champion", grupo: "Battle", imagen: "y.jpg" },
    ],
  };
  expect([...cruzar(insignias, datos)]).toEqual(["charpage:40", "charpage:357"]);
});
it("importa una sola vez y respeta el inventario", () => {
  const p = vacio(),
    obj = { ruta: "objeto#zona", nombre: "Objeto", objeto: "Objeto", pasos: ["Uno", "Dos"] };
  importar([obj, obj], p);
  expect(p.farm).toHaveLength(1);
  expect(estadoDe(p.farm[0], p, new Set(), new Set(["objeto"])).listo).toBe(true);
  expect(() => importar([{ ...obj, ruta: "https://otro.example" }], p)).toThrow();
});
it("omite retiradas, archivadas y completadas, y respeta los favoritos", () => {
  const p = vacio();
  p.fijados = ["c"];
  p.ocultos = ["d"];
  const lista = ["a", "b", "c", "d", "e"].map((id) => ({
    id,
    grupo: "Battle",
    tipo: id === "a" ? "Retirada" : "Normal",
  }));
  expect(sugerir(lista, p, (i) => ({ listo: i.id === "e" })).map((i) => i.id)).toEqual(["c", "b"]);
});
