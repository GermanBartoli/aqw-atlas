import { DurableObject } from "cloudflare:workers";
import type { Perfil } from "./perfil";

export const vigencia = 60 * 60 * 24 * 90;
export type Estado = { revision: number; perfil: Perfil; progreso: string };

export class Diario extends DurableObject<Env> {
  private get sql() {
    return this.ctx.storage.sql;
  }

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS cuenta (id INTEGER PRIMARY KEY CHECK(id=1), clave TEXT, perfil TEXT, progreso TEXT, revision INTEGER)",
    );
    this.sql.exec("CREATE TABLE IF NOT EXISTS sesiones (huella TEXT PRIMARY KEY, vence INTEGER)");
  }

  private autorizar(huella: string) {
    this.sql.exec("DELETE FROM sesiones WHERE vence <= ?", Date.now());
    this.sql.exec("INSERT INTO sesiones VALUES (?, ?)", huella, Date.now() + vigencia * 1000);
    this.sql.exec(
      "DELETE FROM sesiones WHERE huella IN (SELECT huella FROM sesiones ORDER BY vence DESC LIMIT -1 OFFSET 15)",
    );
  }

  crear(clave: string, huella: string, perfil: Perfil) {
    this.sql.exec("INSERT INTO cuenta VALUES (1, ?, ?, '{}', 0)", clave, JSON.stringify(perfil));
    this.autorizar(huella);
  }

  entrar(clave: string, huella: string) {
    if (!this.sql.exec("SELECT id FROM cuenta WHERE clave = ?", clave).toArray().length)
      return false;
    this.autorizar(huella);
    return true;
  }

  private valida(huella: string) {
    return (
      this.sql
        .exec("SELECT vence FROM sesiones WHERE huella=? AND vence>?", huella, Date.now())
        .toArray().length > 0
    );
  }

  leer(huella: string): Estado | null {
    if (!this.valida(huella)) return null;
    const fila = this.sql
      .exec<{ revision: number; perfil: string; progreso: string }>(
        "SELECT revision, perfil, progreso FROM cuenta",
      )
      .one();
    return { ...fila, perfil: JSON.parse(fila.perfil) };
  }

  guardar(huella: string, revision: number, progreso: string) {
    if (!this.valida(huella)) return 401;
    return this.sql.exec(
      "UPDATE cuenta SET progreso=?, revision=revision+1 WHERE revision=?",
      progreso,
      revision,
    ).rowsWritten
      ? 200
      : 409;
  }

  actualizar(huella: string, perfil: Perfil) {
    const actual = this.leer(huella);
    if (!actual || actual.perfil.id !== perfil.id) return false;
    if (actual.perfil.fecha > perfil.fecha) return true;
    if (perfil.inventario === null) perfil.inventario = actual.perfil.inventario;
    this.sql.exec("UPDATE cuenta SET perfil=? WHERE id=1", JSON.stringify(perfil));
    return true;
  }

  cerrar(huella: string) {
    this.sql.exec("DELETE FROM sesiones WHERE huella=?", huella);
  }

  renovar(huella: string, clave: string) {
    if (!this.valida(huella)) return false;
    this.sql.exec("UPDATE cuenta SET clave=?", clave);
    this.sql.exec("DELETE FROM sesiones WHERE huella<>?", huella);
    return true;
  }
}
