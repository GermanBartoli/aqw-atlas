# AQW Atlas

[**Abrir AQW Atlas**](https://aqw-atlas.bartoligerman497.workers.dev/) · [Insignias](https://aqw-atlas.bartoligerman497.workers.dev/#insignias) · [Historias](https://aqw-atlas.bartoligerman497.workers.dev/#historias) · [Calendario](https://aqw-atlas.bartoligerman497.workers.dev/#calendario) · [Reportar un problema](https://github.com/GermanBartoli/aqw-atlas/issues)

![Caballero frente a un castillo de Lore al atardecer](public/lore.png)

Un diario privado para quienes juegan a **AdventureQuest Worlds**. Compara tu personaje con AQW Wiki, te muestra qué insignias te faltan y guarda el paso exacto donde dejaste cada misión.

## Empezá a jugar

1. Escribí el nombre de tu personaje y elegí **Crear diario**. Atlas consulta la [ficha pública de AQW](https://account.aq.com/CharPage). Nunca ingreses tu contraseña del juego.
2. **Guardá la clave privada** en un gestor de contraseñas. Desde otro dispositivo usá **Ingresar** y pegá la clave o abrí el archivo descargado.
3. En **Insignias**, elegí *Battle* y filtrá por *Pendientes*. Las retiradas tienen un filtro aparte. Las de temporada pueden requerir que vuelva un evento.
4. Abrí una ficha, fijala con la estrella y seguí el enlace de la misión. Marcá los pasos mientras jugás. Con **Guardar** podés anotar el mapa, la cantidad reunida y la meta.
5. Al volver, **Continuar** indica el siguiente paso. Usá **Sincronizar perfil** cuando consigas una insignia o cambie tu inventario.

Por ejemplo, [Zorbak Punter](https://aqwwiki.wikidot.com/charpage:407) se consigue durante un evento. La ficha enlaza a [Punt Zorbak](https://aqwwiki.wikidot.com/punt-s-quests#Zorbak) y separa el acceso al mapa, el minijuego y la entrega. Podés fijar otro objetivo mientras esperás.

## Qué se puede seguir

| Sección | Contenido |
| --- | --- |
| Insignias | 801 fichas de siete categorías. Las 87 de Battle incluyen el estado de disponibilidad según la wiki y las fechas de las pruebas PTR. |
| Farmeo | Objetivos propios con enlace, pasos, notas, cantidades, favoritos y archivo. Incluye 60 aventuras del Book of Lore. |
| Historias | 53 capítulos, incluido el tutorial, agrupados por saga. Podés completarlos juntos y volver a abrir cada uno. |
| Calendario | Agenda oficial de Artix, filtros por día y tipo, temporadas anuales y accesos al progreso del diario. |
| Inicio | Primero aparecen los favoritos, después lo que estuviste haciendo y las sugerencias. Se omiten objetivos completados, archivados y retirados. |

Los pasos y las historias se registran manualmente. El perfil público no indica el estado interno de cada misión, el contenido completo del banco ni el calendario de eventos. Algunas fichas tienen un recorrido detallado y otras enlazan los requisitos de la wiki. Las coincidencias automáticas se distinguen con **En perfil**.

### Calendario de eventos

En la [agenda mensual](https://aqw-atlas.bartoligerman497.workers.dev/#calendario) elegí un día para ver sus anuncios. Podés filtrar por eventos, bonos y actualizaciones. **Hoy** vuelve al mes en curso y muestra lo que queda del mes. **Ver mes** incluye los días anteriores. Cada anuncio abre la publicación original en [Artix](https://www.artix.com/calendar/).

**Eventos anuales** reúne las temporadas habituales según [AQW Wiki](https://aqwwiki.wikidot.com/events). Elegí un mes para consultar las fechas publicadas o abrí una insignia o historia para revisar tu avance. El próximo viernes 13 se calcula a partir de la fecha de tu dispositivo. La apertura del evento y sus recompensas dependen del anuncio de Artix.

El Worker conserva los días tal como los publica Artix, sin convertirlos a otra zona horaria. Cuando se consulta la agenda, reutiliza la lectura de la última hora. Si la fuente falla y todavía hay una copia en caché, muestra la fecha de esa copia. La guía anual se puede abrir aunque la agenda no esté disponible.

### Traé tus favoritos

En **Farmeo → Importar** elegí el HTML de favoritos exportado por tu navegador. Atlas procesa el archivo localmente y conserva solo objetivos de `aqwwiki.wikidot.com`. No modifica tus favoritos. También admite un JSON como este.

```json
[
  {
    "nombre": "Kathool Adept",
    "ruta": "kathool-adept",
    "guia": "the-depths-of-your-madness-quests",
    "objeto": "Kathool Adept",
    "pasos": ["Bottom Feeder", "Top of the Food Chain", "Call of Kathool"]
  }
]
```

El menú del personaje permite exportar el progreso en JSON. Al importar ese archivo se agregan los objetivos que falten, sin restaurar notas, sesiones ni marcas anteriores.

## Cuenta y privacidad

Cada diario tiene un identificador aleatorio y su propia clave de acceso. **El nombre público no autentica al jugador.** Dos personas pueden tomar como referencia el mismo personaje y mantienen diarios independientes. Atlas no certifica la titularidad de una cuenta de Artix.

- Cada cuenta tiene un Durable Object con almacenamiento SQLite. Se guardan allí el último perfil sincronizado, objetivos, notas, cantidades, marcas y huellas de credenciales.
- El navegador conserva una cookie de sesión `HttpOnly`, `Secure` y `SameSite=Strict` por hasta 90 días. Las respuestas privadas se envían con `no-store`. Cerrá la sesión en equipos compartidos.
- **Cambiar clave** invalida la anterior y cierra las demás sesiones. Si perdés la clave y todas las sesiones, el nombre de personaje no alcanza para recuperar el diario.
- La sesión y la clave son secretos diferentes. La clave descargada es un archivo de texto. Guardalo de forma segura y no lo adjuntes a reportes. El servicio no ofrece cifrado de extremo a extremo.
- Una revisión por escritura evita que dos dispositivos sobrescriban avances simultáneos. Si falla la sincronización se conserva el último perfil disponible.

## Desarrollo

Se usa Node.js 26, pnpm y la CLI de Cloudflare con Vite. El sitio se publica con [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) y [Durable Objects](https://developers.cloudflare.com/durable-objects/). El entorno de desarrollo usa almacenamiento local.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm run build
```

| Ruta | Responsabilidad |
| --- | --- |
| [web](web) | Interfaz, búsqueda, objetivos, reglas de prioridad y cruce de insignias e inventario. |
| [src/index.ts](src/index.ts) | API, autenticación, límites de solicitudes y comprobación de origen. |
| [src/diario.ts](src/diario.ts) | Persistencia por cuenta, sesiones, rotación de claves y control de versiones. |
| [src/perfil.ts](src/perfil.ts) | Lectura limitada de las respuestas públicas de AQW. |
| [src/calendario.ts](src/calendario.ts) | Consulta y caché de los anuncios públicos de Artix, independientes de las cuentas. |
| [test](test) | Pruebas de integración en el entorno de Workers y de las reglas del diario. |
| [scripts/catalogo.mjs](scripts/catalogo.mjs) | Actualización de los catálogos a partir de la wiki. |

Para actualizar el catálogo, ejecutá `node scripts/catalogo.mjs .cache/nueva-edicion` con un directorio vacío. El script espacia las consultas y conserva las páginas para poder reanudar el proceso. Revisá las diferencias de nombres, categorías, requisitos y etiquetas antes de publicar. La generación no consulta perfiles personales.

El [flujo de GitHub Actions](.github/workflows/publicar.yml) valida las solicitudes de cambios y despliega los envíos a `main`. Usa la variable `CLOUDFLARE_ACCOUNT_ID` y el secreto `CLOUDFLARE_API_TOKEN`. Para desplegar una copia, elegí otro nombre en [cloudflare.config.ts](cloudflare.config.ts) y configurá tus propias credenciales.

## Fuentes y créditos

Proyecto independiente de fans. AdventureQuest Worlds, sus personajes e imágenes de insignias pertenecen a Artix Entertainment. Las miniaturas se consultan en el servidor del juego. La portada es una ilustración original generada para Atlas.

Los catálogos adaptan y organizan información de los colaboradores de [AQWorlds Wiki](https://aqwwiki.wikidot.com/), en particular [Character Page Badges](https://aqwwiki.wikidot.com/character-page-badges), [Battle Badges](https://aqwwiki.wikidot.com/battle-badges), [Book of Lore](https://aqwwiki.wikidot.com/book-of-lore) y [The Story](https://aqwwiki.wikidot.com/the-story). Los datos derivados y las adaptaciones de las guías se comparten bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Cada ficha incluye un enlace a su fuente.
