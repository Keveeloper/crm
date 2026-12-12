import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuoteSync1797114635648 implements MigrationInterface {
  name = 'QuoteSync1797114635648';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "opportunity_items" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "product_id" uuid, "position" integer NOT NULL, "name" character varying(150) NOT NULL, "description" text, "quantity" numeric(10,2) NOT NULL, "unit_price" numeric(14,2) NOT NULL, "billing_period" character varying(20) NOT NULL DEFAULT 'one_time', "condition" character varying(100), "discount_rate" numeric(5,2) NOT NULL DEFAULT '0', "tax_rate" numeric(5,2) NOT NULL DEFAULT '0', "opportunity_id" uuid NOT NULL, CONSTRAINT "PK_738fc05ac44d6ed7f2ec362a03b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ed73f9d1bb7e15e8b85f2d4f8b" ON "opportunity_items" ("opportunity_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" ADD "synced_quote_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" ADD CONSTRAINT "FK_d1870b7de6a0a561ff10560dfe8" FOREIGN KEY ("synced_quote_id") REFERENCES "quotes"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunity_items" ADD CONSTRAINT "FK_b349adf8e12a979c6e1f352c4d1" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunity_items" ADD CONSTRAINT "FK_ed73f9d1bb7e15e8b85f2d4f8b8" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    // Lo ya aceptado es lo que se vende: queda sincronizado, con sus productos en la oportunidad.
    await queryRunner.query(
      `UPDATE "opportunities" o SET "synced_quote_id" = q."id" FROM "quotes" q WHERE q."opportunity_id" = o."id" AND q."status" = 'accepted'`,
    );
    await queryRunner.query(`INSERT INTO "opportunity_items" ("opportunity_id", "product_id", "position", "name", "description", "quantity", "unit_price", "billing_period", "condition", "discount_rate", "tax_rate")
      SELECT o."id", i."product_id", i."position", i."name", i."description", i."quantity", i."unit_price", i."billing_period", i."condition", i."discount_rate", i."tax_rate"
      FROM "opportunities" o JOIN "quote_items" i ON i."quote_id" = o."synced_quote_id"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "opportunity_items" DROP CONSTRAINT "FK_ed73f9d1bb7e15e8b85f2d4f8b8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunity_items" DROP CONSTRAINT "FK_b349adf8e12a979c6e1f352c4d1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" DROP CONSTRAINT "FK_d1870b7de6a0a561ff10560dfe8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" DROP COLUMN "synced_quote_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ed73f9d1bb7e15e8b85f2d4f8b"`,
    );
    await queryRunner.query(`DROP TABLE "opportunity_items"`);
  }
}
