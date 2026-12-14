import { MigrationInterface, QueryRunner } from 'typeorm';

export class Connections1797220717681 implements MigrationInterface {
  name = 'Connections1797220717681';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "oauth_clients" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "name" character varying(100) NOT NULL, "redirect_uris" text array NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_c4759172d3431bae6f04e678e0d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "app_connections" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "user_id" uuid NOT NULL, "client_id" uuid NOT NULL, "redirect_uri" text NOT NULL, "code_challenge" character varying(64) NOT NULL, "code_hash" character varying(64), "access_hash" character varying(64), "access_expires_at" TIMESTAMP WITH TIME ZONE, "refresh_hash" character varying(64), "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "last_used_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_b7c540193e499c51f5fe2c398af" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bba894e59db568b13c79fc3b0d" ON "app_connections" ("user_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "app_connections" ADD CONSTRAINT "FK_bba894e59db568b13c79fc3b0d5" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "app_connections" ADD CONSTRAINT "FK_8dc89705de0dfc645f430abbfe8" FOREIGN KEY ("client_id") REFERENCES "oauth_clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "app_connections" DROP CONSTRAINT "FK_8dc89705de0dfc645f430abbfe8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "app_connections" DROP CONSTRAINT "FK_bba894e59db568b13c79fc3b0d5"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_bba894e59db568b13c79fc3b0d"`,
    );
    await queryRunner.query(`DROP TABLE "app_connections"`);
    await queryRunner.query(`DROP TABLE "oauth_clients"`);
  }
}
