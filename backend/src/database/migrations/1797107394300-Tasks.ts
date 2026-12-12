import { MigrationInterface, QueryRunner } from 'typeorm';

export class Tasks1797107394300 implements MigrationInterface {
  name = 'Tasks1797107394300';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "activities" ADD "status" character varying(20) NOT NULL DEFAULT 'pending'`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ADD "priority" character varying(20) NOT NULL DEFAULT 'medium'`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ALTER COLUMN "related_type" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ALTER COLUMN "related_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `UPDATE "activities" SET "status" = 'completed' WHERE "completed_at" IS NOT NULL`,
    );
    // Permiso del módulo nuevo para los usuarios que ya existían, según su rol.
    // A las API Keys no se les amplía el acceso: se activa a mano.
    await queryRunner.query(
      `UPDATE "users" SET "permissions" = "permissions" || CASE
          WHEN "role" IN ('admin', 'sales', 'support') THEN '{"tasks": {"view": true, "edit": true, "delete": true}}'::jsonb
          ELSE '{"tasks": {"view": true, "edit": false, "delete": false}}'::jsonb
        END
        WHERE "role" <> 'integration' AND "permissions"->'tasks' IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "users" SET "permissions" = "permissions" - 'tasks'`,
    );
    // Las tareas generales no existían antes: sin registro no se pueden conservar.
    await queryRunner.query(
      `DELETE FROM "activities" WHERE "related_id" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ALTER COLUMN "related_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ALTER COLUMN "related_type" SET NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "activities" DROP COLUMN "priority"`);
    await queryRunner.query(`ALTER TABLE "activities" DROP COLUMN "status"`);
  }
}
