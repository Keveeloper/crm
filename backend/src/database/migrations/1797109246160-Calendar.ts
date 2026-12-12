import { MigrationInterface, QueryRunner } from 'typeorm';

export class Calendar1797109246160 implements MigrationInterface {
  name = 'Calendar1797109246160';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "calendar_shares" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "organization_id" uuid NOT NULL, "owner_id" uuid NOT NULL, "shared_with_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_98c7e13649770edaad823599623" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8d73982a259f86c937191835c1" ON "calendar_shares" ("shared_with_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_1056bd2e691fd9378bad9f7345" ON "calendar_shares" ("owner_id", "shared_with_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ADD "location" character varying(255)`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_shares" ADD CONSTRAINT "FK_d647f13ca6aceed56e8699c658e" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_shares" ADD CONSTRAINT "FK_8d73982a259f86c937191835c19" FOREIGN KEY ("shared_with_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    // Permiso del módulo nuevo para los usuarios que ya existían, según su rol.
    // A las API Keys no se les amplía el acceso: se activa a mano.
    await queryRunner.query(`UPDATE "users" SET "permissions" = "permissions" || CASE
          WHEN "role" IN ('admin', 'sales', 'support') THEN '{"calendar": {"view": true, "edit": true, "delete": true}}'::jsonb
          ELSE '{"calendar": {"view": true, "edit": false, "delete": false}}'::jsonb
        END
        WHERE "role" <> 'integration' AND "permissions"->'calendar' IS NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "users" SET "permissions" = "permissions" - 'calendar'`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_shares" DROP CONSTRAINT "FK_8d73982a259f86c937191835c19"`,
    );
    await queryRunner.query(
      `ALTER TABLE "calendar_shares" DROP CONSTRAINT "FK_d647f13ca6aceed56e8699c658e"`,
    );
    await queryRunner.query(`ALTER TABLE "activities" DROP COLUMN "location"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_1056bd2e691fd9378bad9f7345"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8d73982a259f86c937191835c1"`,
    );
    await queryRunner.query(`DROP TABLE "calendar_shares"`);
  }
}
