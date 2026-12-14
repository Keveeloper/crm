import { MigrationInterface, QueryRunner } from 'typeorm';

/** Las llamadas y notas ya existían como actividades: solo falta el permiso de sus módulos. */
export class CallsAndNotes1797262523980 implements MigrationInterface {
  name = 'CallsAndNotes1797262523980';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Para los usuarios que ya existían, según su rol.
    // A las API Keys no se les amplía el acceso: se activa a mano.
    for (const module of ['calls', 'notes'])
      await queryRunner.query(
        `UPDATE "users" SET "permissions" = "permissions" || jsonb_build_object($1::text, CASE
            WHEN "role" IN ('admin', 'sales', 'support') THEN '{"view": true, "edit": true, "delete": true}'::jsonb
            ELSE '{"view": true, "edit": false, "delete": false}'::jsonb
          END)
          WHERE "role" <> 'integration' AND "permissions"->$1::text IS NULL`,
        [module],
      );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "users" SET "permissions" = "permissions" - 'calls' - 'notes'`,
    );
  }
}
