import { MigrationInterface, QueryRunner } from 'typeorm';

export class Invitations1797895351601 implements MigrationInterface {
  name = 'Invitations1797895351601';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "password_links" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "user_id" uuid NOT NULL, "purpose" character varying(10) NOT NULL, "token_hash" character varying(64) NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_ac2d6833bc67a2684b10875ac4c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5df8ca33044c0215813e3bb68b" ON "password_links" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_66e3415c64e32460ee0c5cb5dd" ON "password_links" ("token_hash") `,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "password_set_at" TIMESTAMP WITH TIME ZONE`,
    );
    // Los usuarios que ya tienen contraseña no quedan como "invitación pendiente".
    await queryRunner.query(
      `UPDATE "users" SET "password_set_at" = "created_at" WHERE "password_hash" IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "password_set_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_66e3415c64e32460ee0c5cb5dd"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5df8ca33044c0215813e3bb68b"`,
    );
    await queryRunner.query(`DROP TABLE "password_links"`);
  }
}
