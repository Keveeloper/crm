import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuoteTemplates1797118971875 implements MigrationInterface {
  name = 'QuoteTemplates1797118971875';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "quote_templates" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "organization_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_by_id" uuid, "updated_by_id" uuid, "name" character varying(100) NOT NULL, "is_default" boolean NOT NULL DEFAULT false, "title" character varying(60) NOT NULL, "color" character varying(7) NOT NULL, "logo" text, "company_fields" text array NOT NULL, "client_fields" text array NOT NULL, "quote_fields" text array NOT NULL, "item_columns" text array NOT NULL, "show_notes" boolean NOT NULL, "signature" text, "signer_name" character varying(100), "signer_role" character varying(100), "client_signature" boolean NOT NULL, CONSTRAINT "PK_2e8d667d054d3744028936f9c33" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a2127eb02cd9e4c82bfba6acd1" ON "quote_templates" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_d39ab463e6c2f458a596844da4" ON "quote_templates" ("organization_id") WHERE "is_default"`,
    );
    await queryRunner.query(`ALTER TABLE "products" DROP COLUMN "proposal"`);
    await queryRunner.query(`ALTER TABLE "quotes" DROP COLUMN "proposal"`);
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD "tax_id_type" character varying(20) NOT NULL DEFAULT 'NIT'`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD "tax_id_type" character varying(20) NOT NULL DEFAULT 'NIT'`,
    );
    await queryRunner.query(
      `ALTER TABLE "quote_templates" ADD CONSTRAINT "FK_a2127eb02cd9e4c82bfba6acd18" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quote_templates" ADD CONSTRAINT "FK_198acefb7678d9ed6b6db554b40" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quote_templates" ADD CONSTRAINT "FK_a9db6f0490a86294525f4159ebd" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "quote_templates" DROP CONSTRAINT "FK_a9db6f0490a86294525f4159ebd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quote_templates" DROP CONSTRAINT "FK_198acefb7678d9ed6b6db554b40"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quote_templates" DROP CONSTRAINT "FK_a2127eb02cd9e4c82bfba6acd18"`,
    );
    await queryRunner.query(`ALTER TABLE "accounts" DROP COLUMN "tax_id_type"`);
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP COLUMN "tax_id_type"`,
    );
    await queryRunner.query(`ALTER TABLE "quotes" ADD "proposal" jsonb`);
    await queryRunner.query(`ALTER TABLE "products" ADD "proposal" jsonb`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d39ab463e6c2f458a596844da4"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a2127eb02cd9e4c82bfba6acd1"`,
    );
    await queryRunner.query(`DROP TABLE "quote_templates"`);
  }
}
