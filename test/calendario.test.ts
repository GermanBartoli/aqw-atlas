import { expect, it } from "vite-plus/test";
import { exports } from "cloudflare:workers";
import { extraerEventos } from "../src/calendario";

function pagina(...entradas: string[]) {
  return "cal.fullCalendar({events: [" + entradas.join(", ") + "]});";
}
const muestra = String.raw`{title: 'Dage\u0027s Birthday',url: 'http://www.artix.com/calendar/dage/' + '?d=3%2f13%2f2026+11%3a00%3a00+AM',start: '2026-03-13'}`;

it("conserva las fechas de Artix y distingue anuncios simultáneos y ediciones", () => {
  const bono =
    "{title: 'Double Rep Boost 3.13.26',url: 'https://www.artix.com/calendar/rep/',start: '2026-03-13'}";
  const datos = extraerEventos(
    pagina(muestra.replace("2026-03", "2027-03"), muestra, bono, muestra),
  );
  expect(datos).toHaveLength(3);
  expect(datos[0]).toEqual({
    fecha: "2026-03-13",
    titulo: "Dage's Birthday",
    url: "https://www.artix.com/calendar/dage/?d=3%2f13%2f2026+11%3a00%3a00+AM",
  });
  expect(datos[1].titulo).toBe("Double Rep Boost 3.13.26");
  expect(datos[2].fecha).toBe("2027-03-13");
});

it("rechaza páginas sin agenda y descarta enlaces ajenos o fechas imposibles", () => {
  expect(() => extraerEventos("<html>Sin calendario</html>")).toThrow();
  expect(() => extraerEventos(pagina(muestra.replace("www.artix.com", "otro.example")))).toThrow();
  expect(extraerEventos(pagina(muestra, muestra.replace("2026-03-13", "2026-02-30")))).toHaveLength(
    1,
  );
});

it("el calendario público no admite escrituras ni necesita una cookie para leer la caché", async () => {
  const url = "https://example.org/api/calendario";
  const copia = { consulta: Date.now(), eventos: extraerEventos(pagina(muestra)) };
  await caches.default.put(
    url,
    Response.json(copia, {
      headers: { "Cache-Control": "public, max-age=3600", "X-Consulta": String(copia.consulta) },
    }),
  );
  const r = await exports.default.fetch(url + "?origen=prueba");
  expect(r.status).toBe(200);
  expect(r.headers.has("Set-Cookie")).toBe(false);
  expect(await r.json()).toEqual(copia);
  expect((await exports.default.fetch(url, { method: "POST" })).status).toBe(403);
});
