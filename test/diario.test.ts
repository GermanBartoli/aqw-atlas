import { exports } from "cloudflare:workers";
import { it, expect } from "vite-plus/test";
import { ficha } from "../src/perfil";

const perfil = {
  id: 5,
  nombre: "Prueba",
  nivel: 90,
  clase: "Mage",
  insignias: [],
  inventario: ["Hacha"],
  fecha: 1,
};
const nuevo = () => exports.Diario.getByName(crypto.randomUUID());

it("separa dos diarios para un mismo perfil público", async () => {
  const a = nuevo(),
    b = nuevo();
  await a.crear("clave1", "sesion1", perfil);
  await b.crear("clave2", "sesion2", perfil);
  expect(await a.guardar("sesion1", 0, '{"nota":"privada"}')).toBe(200);
  expect(await b.leer("sesion1")).toBeNull();
  expect(await a.leer("sesion2")).toBeNull();
  expect(await b.guardar("sesion1", 0, "{}")).toBe(401);
  expect((await b.leer("sesion2"))?.progreso).toBe("{}");
  expect(await a.entrar("Prueba", "otra")).toBe(false);
  expect(await a.entrar("clave1", "otro")).toBe(true);
  expect((await a.leer("otro"))?.progreso).toContain("privada");
});
it("conserva el progreso y rechaza escrituras desactualizadas", async () => {
  const a = nuevo();
  await a.crear("clave", "sesion", perfil);
  expect(await a.guardar("sesion", 0, '{"objetivos":3}')).toBe(200);
  expect(await a.guardar("sesion", 0, "{}")).toBe(409);
  expect(await a.actualizar("sesion", { ...perfil, id: 6 })).toBe(false);
  expect(await a.actualizar("sesion", { ...perfil, nivel: 91, fecha: 2, inventario: null })).toBe(
    true,
  );
  const estado = await a.leer("sesion");
  expect(estado?.perfil.inventario).toEqual(["Hacha"]);
  expect(estado?.perfil.nivel).toBe(91);
  expect(estado?.progreso).toContain("objetivos");
});
it("revoca las otras sesiones y la clave anterior", async () => {
  const a = nuevo();
  await a.crear("clave", "sesion", perfil);
  await a.entrar("clave", "otra");
  expect(await a.renovar("ajena", "nueva")).toBe(false);
  expect(await a.renovar("sesion", "nueva")).toBe(true);
  expect(await a.entrar("clave", "prueba")).toBe(false);
  expect(await a.leer("otra")).toBeNull();
  expect(await a.entrar("nueva", "tercera")).toBe(true);
  await a.cerrar("sesion");
  expect(await a.leer("sesion")).toBeNull();
});

it("exige sesión y origen propio en las rutas privadas", async () => {
  const pedir = exports.default.fetch.bind(exports.default);
  const invitado = await pedir("https://example.com/api/sesion");
  expect(invitado.status).toBe(200);
  expect(await invitado.json()).toBeNull();
  expect(invitado.headers.get("Cache-Control")).toContain("no-store");
  const r = await pedir("https://example.com/api/diario");
  expect(r.status).toBe(401);
  expect(r.headers.get("Cache-Control")).toContain("no-store");
  expect(
    (
      await pedir("https://example.com/api/guardar", {
        method: "POST",
        headers: { Origin: "https://otro.example" },
        body: "{}",
      })
    ).status,
  ).toBe(403);
  const opciones = {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://example.com" },
    body: '{"nombre":"???!"}',
  };
  expect((await pedir("https://example.com/api/crear", opciones)).status).toBe(400);
  expect((await pedir("https://example.com/api/guardar", opciones)).status).toBe(401);
});

it("solo interpreta páginas de personaje válidas", () => {
  expect(ficha("<h1>Prueba</h1><label>Level:</label> 90<br>var ccid = 5;")).toMatchObject({
    id: 5,
    nivel: 90,
    nombre: "Prueba",
  });
  expect(ficha("<h1>Sin personaje</h1>")).toBeNull();
});
