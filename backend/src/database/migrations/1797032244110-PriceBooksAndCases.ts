import { MigrationInterface, QueryRunner } from 'typeorm';

export class PriceBooksAndCases1797032244110 implements MigrationInterface {
  name = 'PriceBooksAndCases1797032244110';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "price_book_entries" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "price_book_id" uuid NOT NULL, "product_id" uuid NOT NULL, "price" numeric(14,2) NOT NULL, CONSTRAINT "PK_759ea0236488dcf92d47d48ee5d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b5148da03bfe5760f2e0898b28" ON "price_book_entries" ("product_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_099b6d281db92737d752e5b9af" ON "price_book_entries" ("price_book_id", "product_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "price_books" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "organization_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_by_id" uuid, "updated_by_id" uuid, "name" character varying(150) NOT NULL, "description" text, "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_e9999c434e93f27e9e3ee547d2d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_23fef9dd86aa33388cabe9bce5" ON "price_books" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_0d6fdb5177ddf4e0650e37f619" ON "price_books" ("organization_id", "name") `,
    );
    await queryRunner.query(
      `CREATE TABLE "cases" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "organization_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_by_id" uuid, "updated_by_id" uuid, "number" character varying(20) NOT NULL, "subject" character varying(200) NOT NULL, "description" text, "status" character varying(20) NOT NULL DEFAULT 'new', "priority" character varying(20) NOT NULL DEFAULT 'medium', "type" character varying(20) NOT NULL DEFAULT 'question', "origin" character varying(20) NOT NULL DEFAULT 'phone', "account_id" uuid, "contact_id" uuid, "owner_id" uuid, "resolution" text, "closed_at" TIMESTAMP WITH TIME ZONE, "external_id" character varying(100), CONSTRAINT "PK_264acb3048c240fb89aa34626db" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c47a144982a0234b25f91e0771" ON "cases" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_23d6581b66bb2cdcc7e72ba9be" ON "cases" ("account_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_235467ca40e0930d12441c0f37" ON "cases" ("contact_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_43c1dd522a86fee9a4a1f1e1af" ON "cases" ("organization_id", "external_id") WHERE "external_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0299ab0b99c92b16d8e7bbfe0a" ON "cases" ("organization_id", "status") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_c3a8a932d728710739b52157bd" ON "cases" ("organization_id", "number") `,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD "last_case_number" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(`ALTER TABLE "accounts" ADD "price_book_id" uuid`);
    await queryRunner.query(`ALTER TABLE "quotes" ADD "price_book_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "price_book_entries" ADD CONSTRAINT "FK_8d60c7b94f73e957200b0f83693" FOREIGN KEY ("price_book_id") REFERENCES "price_books"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "price_book_entries" ADD CONSTRAINT "FK_b5148da03bfe5760f2e0898b28f" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "price_books" ADD CONSTRAINT "FK_23fef9dd86aa33388cabe9bce53" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "price_books" ADD CONSTRAINT "FK_7fec5830cfd4eaa67de5a06d5fa" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "price_books" ADD CONSTRAINT "FK_7c39e855e90aa16fd19d2b1d236" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD CONSTRAINT "FK_f75f6d63a2ef1ee8921d6625291" FOREIGN KEY ("price_book_id") REFERENCES "price_books"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cases" ADD CONSTRAINT "FK_c47a144982a0234b25f91e07717" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cases" ADD CONSTRAINT "FK_7115e99d3a72c8a9eb7742915ab" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cases" ADD CONSTRAINT "FK_3bbc4333779954fb77844586515" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cases" ADD CONSTRAINT "FK_23d6581b66bb2cdcc7e72ba9bec" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cases" ADD CONSTRAINT "FK_235467ca40e0930d12441c0f373" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cases" ADD CONSTRAINT "FK_db631d0b7f9d9ed808d6a51331c" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" ADD CONSTRAINT "FK_0826ff419031406946a82a2c475" FOREIGN KEY ("price_book_id") REFERENCES "price_books"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "quotes" DROP CONSTRAINT "FK_0826ff419031406946a82a2c475"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cases" DROP CONSTRAINT "FK_db631d0b7f9d9ed808d6a51331c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cases" DROP CONSTRAINT "FK_235467ca40e0930d12441c0f373"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cases" DROP CONSTRAINT "FK_23d6581b66bb2cdcc7e72ba9bec"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cases" DROP CONSTRAINT "FK_3bbc4333779954fb77844586515"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cases" DROP CONSTRAINT "FK_7115e99d3a72c8a9eb7742915ab"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cases" DROP CONSTRAINT "FK_c47a144982a0234b25f91e07717"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP CONSTRAINT "FK_f75f6d63a2ef1ee8921d6625291"`,
    );
    await queryRunner.query(
      `ALTER TABLE "price_books" DROP CONSTRAINT "FK_7c39e855e90aa16fd19d2b1d236"`,
    );
    await queryRunner.query(
      `ALTER TABLE "price_books" DROP CONSTRAINT "FK_7fec5830cfd4eaa67de5a06d5fa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "price_books" DROP CONSTRAINT "FK_23fef9dd86aa33388cabe9bce53"`,
    );
    await queryRunner.query(
      `ALTER TABLE "price_book_entries" DROP CONSTRAINT "FK_b5148da03bfe5760f2e0898b28f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "price_book_entries" DROP CONSTRAINT "FK_8d60c7b94f73e957200b0f83693"`,
    );
    await queryRunner.query(`ALTER TABLE "quotes" DROP COLUMN "price_book_id"`);
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP COLUMN "price_book_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP COLUMN "last_case_number"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c3a8a932d728710739b52157bd"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0299ab0b99c92b16d8e7bbfe0a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_43c1dd522a86fee9a4a1f1e1af"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_235467ca40e0930d12441c0f37"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_23d6581b66bb2cdcc7e72ba9be"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c47a144982a0234b25f91e0771"`,
    );
    await queryRunner.query(`DROP TABLE "cases"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0d6fdb5177ddf4e0650e37f619"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_23fef9dd86aa33388cabe9bce5"`,
    );
    await queryRunner.query(`DROP TABLE "price_books"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_099b6d281db92737d752e5b9af"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b5148da03bfe5760f2e0898b28"`,
    );
    await queryRunner.query(`DROP TABLE "price_book_entries"`);
  }
}
