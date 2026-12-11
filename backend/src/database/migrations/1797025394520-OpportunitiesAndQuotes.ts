import { MigrationInterface, QueryRunner } from 'typeorm';

export class OpportunitiesAndQuotes1797025394520 implements MigrationInterface {
  name = 'OpportunitiesAndQuotes1797025394520';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "opportunities" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "organization_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_by_id" uuid, "updated_by_id" uuid, "name" character varying(150) NOT NULL, "account_id" uuid NOT NULL, "contact_id" uuid, "type" character varying(20) NOT NULL DEFAULT 'new_business', "stage" character varying(20) NOT NULL DEFAULT 'qualify', "probability" integer NOT NULL DEFAULT '10', "amount" numeric(14,2) NOT NULL DEFAULT '0', "close_date" date, "closed_at" TIMESTAMP WITH TIME ZONE, "lost_reason" character varying(300), "description" text, "owner_id" uuid, "external_id" character varying(100), CONSTRAINT "PK_4bd9cd12ddc0ff48a5a97ddebce" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bd0c6dbc38bfbc1e441e20b666" ON "opportunities" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b382ff2fc824b078245faddc84" ON "opportunities" ("account_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_141d6340ee442a4e6f77f51d15" ON "opportunities" ("organization_id", "external_id") WHERE "external_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3a6f4410bc7ed59d24323c2fc4" ON "opportunities" ("organization_id", "stage") `,
    );
    await queryRunner.query(
      `CREATE TABLE "products" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "organization_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_by_id" uuid, "updated_by_id" uuid, "name" character varying(150) NOT NULL, "code" character varying(50), "family" character varying(20) NOT NULL DEFAULT 'software', "price" numeric(14,2) NOT NULL DEFAULT '0', "tax_rate" numeric(5,2) NOT NULL DEFAULT '19', "billing_period" character varying(20) NOT NULL DEFAULT 'one_time', "is_active" boolean NOT NULL DEFAULT true, "description" text, "external_id" character varying(100), CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2d404aa7aa4a0404eafd184091" ON "products" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_60bc61d684dc2034e35ca390bb" ON "products" ("organization_id", "external_id") WHERE "external_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_89fe19adff3170afc5959d1698" ON "products" ("organization_id", "code") WHERE "code" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "quotes" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "organization_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_by_id" uuid, "updated_by_id" uuid, "number" character varying(20) NOT NULL, "opportunity_id" uuid NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'draft', "valid_until" date, "notes" text, "subtotal" numeric(14,2) NOT NULL DEFAULT '0', "discount" numeric(14,2) NOT NULL DEFAULT '0', "tax" numeric(14,2) NOT NULL DEFAULT '0', "total" numeric(14,2) NOT NULL DEFAULT '0', CONSTRAINT "PK_99a0e8bcbcd8719d3a41f23c263" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7b97bd191d680f9e37bf22899d" ON "quotes" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_82a5795f114b5d9e85c5915d51" ON "quotes" ("opportunity_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_8f3e89bda788b11ce1dde1d4c0" ON "quotes" ("opportunity_id") WHERE "status" = 'accepted'`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_7d7cbf98df946d3316d5ccbf3b" ON "quotes" ("organization_id", "number") `,
    );
    await queryRunner.query(
      `CREATE TABLE "quote_items" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "quote_id" uuid NOT NULL, "product_id" uuid, "position" integer NOT NULL, "name" character varying(150) NOT NULL, "description" text, "quantity" numeric(10,2) NOT NULL, "unit_price" numeric(14,2) NOT NULL, "discount_rate" numeric(5,2) NOT NULL DEFAULT '0', "tax_rate" numeric(5,2) NOT NULL DEFAULT '0', CONSTRAINT "PK_135ad3f02b5abcf65fb5cb20ad2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c11d594b8cf436caaee20122fd" ON "quote_items" ("quote_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD "address" character varying(200)`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD "city" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD "phone" character varying(40)`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD "email" character varying(180)`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD "website" character varying(200)`,
    );
    await queryRunner.query(`ALTER TABLE "organizations" ADD "logo" text`);
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD "quote_terms" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" ADD "last_quote_number" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" ADD CONSTRAINT "FK_bd0c6dbc38bfbc1e441e20b666c" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" ADD CONSTRAINT "FK_e4d637b0c36c0d4eb8e36a652c8" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" ADD CONSTRAINT "FK_533af8cd4241a0509e20fa0a17e" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" ADD CONSTRAINT "FK_b382ff2fc824b078245faddc84c" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" ADD CONSTRAINT "FK_4b83e10e8719b1cbb59c7cdabdd" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" ADD CONSTRAINT "FK_2362d42ea9f49481175ca450fab" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ADD CONSTRAINT "FK_2d404aa7aa4a0404eafd1840915" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ADD CONSTRAINT "FK_6dc43b3c8cbde659f3cf9765198" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ADD CONSTRAINT "FK_473eb9b26cb37ea01e58ee6bbe7" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" ADD CONSTRAINT "FK_7b97bd191d680f9e37bf22899d2" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" ADD CONSTRAINT "FK_a3157228a807d95fbe8ac041712" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" ADD CONSTRAINT "FK_872b58da6c098997385d3f7c100" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" ADD CONSTRAINT "FK_82a5795f114b5d9e85c5915d511" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quote_items" ADD CONSTRAINT "FK_c11d594b8cf436caaee20122fd8" FOREIGN KEY ("quote_id") REFERENCES "quotes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "quote_items" ADD CONSTRAINT "FK_d7d549103d96596ae10c47dca40" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "quote_items" DROP CONSTRAINT "FK_d7d549103d96596ae10c47dca40"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quote_items" DROP CONSTRAINT "FK_c11d594b8cf436caaee20122fd8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" DROP CONSTRAINT "FK_82a5795f114b5d9e85c5915d511"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" DROP CONSTRAINT "FK_872b58da6c098997385d3f7c100"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" DROP CONSTRAINT "FK_a3157228a807d95fbe8ac041712"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quotes" DROP CONSTRAINT "FK_7b97bd191d680f9e37bf22899d2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" DROP CONSTRAINT "FK_473eb9b26cb37ea01e58ee6bbe7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" DROP CONSTRAINT "FK_6dc43b3c8cbde659f3cf9765198"`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" DROP CONSTRAINT "FK_2d404aa7aa4a0404eafd1840915"`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" DROP CONSTRAINT "FK_2362d42ea9f49481175ca450fab"`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" DROP CONSTRAINT "FK_4b83e10e8719b1cbb59c7cdabdd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" DROP CONSTRAINT "FK_b382ff2fc824b078245faddc84c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" DROP CONSTRAINT "FK_533af8cd4241a0509e20fa0a17e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" DROP CONSTRAINT "FK_e4d637b0c36c0d4eb8e36a652c8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "opportunities" DROP CONSTRAINT "FK_bd0c6dbc38bfbc1e441e20b666c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP COLUMN "last_quote_number"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP COLUMN "quote_terms"`,
    );
    await queryRunner.query(`ALTER TABLE "organizations" DROP COLUMN "logo"`);
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP COLUMN "website"`,
    );
    await queryRunner.query(`ALTER TABLE "organizations" DROP COLUMN "email"`);
    await queryRunner.query(`ALTER TABLE "organizations" DROP COLUMN "phone"`);
    await queryRunner.query(`ALTER TABLE "organizations" DROP COLUMN "city"`);
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP COLUMN "address"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c11d594b8cf436caaee20122fd"`,
    );
    await queryRunner.query(`DROP TABLE "quote_items"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_7d7cbf98df946d3316d5ccbf3b"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8f3e89bda788b11ce1dde1d4c0"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_82a5795f114b5d9e85c5915d51"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_7b97bd191d680f9e37bf22899d"`,
    );
    await queryRunner.query(`DROP TABLE "quotes"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_89fe19adff3170afc5959d1698"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_60bc61d684dc2034e35ca390bb"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_2d404aa7aa4a0404eafd184091"`,
    );
    await queryRunner.query(`DROP TABLE "products"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3a6f4410bc7ed59d24323c2fc4"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_141d6340ee442a4e6f77f51d15"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b382ff2fc824b078245faddc84"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_bd0c6dbc38bfbc1e441e20b666"`,
    );
    await queryRunner.query(`DROP TABLE "opportunities"`);
  }
}
