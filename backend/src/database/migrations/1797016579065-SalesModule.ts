import { MigrationInterface, QueryRunner } from 'typeorm';

export class SalesModule1797016579065 implements MigrationInterface {
  name = 'SalesModule1797016579065';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "accounts" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "organization_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_by_id" uuid, "updated_by_id" uuid, "name" character varying(150) NOT NULL, "type" character varying(20) NOT NULL DEFAULT 'prospect', "industry" character varying(20), "tax_id" character varying(30), "website" character varying(200), "phone" character varying(40), "email" character varying(180), "address" character varying(200), "city" character varying(100), "description" text, "drive_folder_url" character varying(500), "owner_id" uuid, "external_id" character varying(100), CONSTRAINT "PK_5a7a02c20412299d198e097a8fe" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_238d61e0f8ac37278f726efac2" ON "accounts" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3c73f9d73d2117e4a3a9b2f362" ON "accounts" ("tax_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_da5cd0ba1cc39c503ae8f4717a" ON "accounts" ("organization_id", "external_id") WHERE "external_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "activities" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "organization_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_by_id" uuid, "updated_by_id" uuid, "type" character varying(20) NOT NULL, "subject" character varying(200) NOT NULL, "description" text, "due_at" TIMESTAMP WITH TIME ZONE, "end_at" TIMESTAMP WITH TIME ZONE, "completed_at" TIMESTAMP WITH TIME ZONE, "related_type" character varying(20) NOT NULL, "related_id" uuid NOT NULL, "assigned_to_id" uuid, CONSTRAINT "PK_7f4004429f731ffb9c88eb486a8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_98a034f3603f95ab549c425914" ON "activities" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_97107d6a5eaad47da3d124fa58" ON "activities" ("assigned_to_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_57ef65ffc8ff0ed2451b5331f8" ON "activities" ("related_type", "related_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "contacts" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "organization_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_by_id" uuid, "updated_by_id" uuid, "account_id" uuid NOT NULL, "name" character varying(150) NOT NULL, "title" character varying(100), "email" character varying(180), "phone" character varying(40), "is_primary" boolean NOT NULL DEFAULT false, "description" text, "external_id" character varying(100), CONSTRAINT "PK_b99cd40cfd66a99f1571f4f72e6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0799185e89f0eec8f7ec05a5bb" ON "contacts" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_85bbf0f254d76347a346a8cbb1" ON "contacts" ("account_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_752866c5247ddd34fd05559537" ON "contacts" ("email") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_58a9f4be23c9fea0d184e9654a" ON "contacts" ("organization_id", "external_id") WHERE "external_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "documents" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "organization_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_by_id" uuid, "updated_by_id" uuid, "parent_type" character varying(20) NOT NULL, "parent_id" uuid NOT NULL, "name" character varying(150) NOT NULL, "type" character varying(30) NOT NULL, "url" character varying(500) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'pending', CONSTRAINT "PK_ac51aa5181ee2036f5ca482857c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_69427761f37533ae7767601a64" ON "documents" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a653877a6eef59015839c5d3f8" ON "documents" ("parent_type", "parent_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "leads" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "organization_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_by_id" uuid, "updated_by_id" uuid, "name" character varying(150) NOT NULL, "company" character varying(150), "title" character varying(100), "email" character varying(180), "phone" character varying(40), "website" character varying(200), "tax_id" character varying(30), "city" character varying(100), "status" character varying(20) NOT NULL DEFAULT 'new', "source" character varying(20) NOT NULL DEFAULT 'other', "description" text, "drive_folder_url" character varying(500), "owner_id" uuid, "external_id" character varying(100), "converted_at" TIMESTAMP WITH TIME ZONE, "converted_account_id" uuid, "converted_contact_id" uuid, CONSTRAINT "PK_cd102ed7a9a4ca7d4d8bfeba406" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3e1b3f24e7d9a8d07c586ace1b" ON "leads" ("organization_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b3eea7add0e16594dba102716c" ON "leads" ("email") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_07c5180cab5c7e37e170fdfa46" ON "leads" ("tax_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_3f873b056cf809e059ed137a90" ON "leads" ("organization_id", "external_id") WHERE "external_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD CONSTRAINT "FK_238d61e0f8ac37278f726efac20" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD CONSTRAINT "FK_759e2bc87529e427faa2f3bfe2b" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD CONSTRAINT "FK_4f37765079eb1ebd2354014db7a" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD CONSTRAINT "FK_e6c1947a61f955558ccca3f7c46" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ADD CONSTRAINT "FK_98a034f3603f95ab549c4259147" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ADD CONSTRAINT "FK_4dd73efe65b7a57c7f8038715a4" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ADD CONSTRAINT "FK_e572740149cb5e9be76a9b5756d" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" ADD CONSTRAINT "FK_97107d6a5eaad47da3d124fa585" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "contacts" ADD CONSTRAINT "FK_0799185e89f0eec8f7ec05a5bb8" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "contacts" ADD CONSTRAINT "FK_4edeb12ebd50bf3349f5ad7296d" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "contacts" ADD CONSTRAINT "FK_5bae254091cbe15e9e9c635786c" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "contacts" ADD CONSTRAINT "FK_85bbf0f254d76347a346a8cbb15" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "FK_69427761f37533ae7767601a64b" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "FK_7f46f4f77acde1dcedba64cb220" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "FK_a58637ebdfd2fb5c56c4be190b5" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "leads" ADD CONSTRAINT "FK_3e1b3f24e7d9a8d07c586ace1b2" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "leads" ADD CONSTRAINT "FK_8f0318e0f95ab5c5895f17d8fd2" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "leads" ADD CONSTRAINT "FK_1c27a2d3e670f23cfbfbcf3fe96" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "leads" ADD CONSTRAINT "FK_4e1b2fdccce9cf66bcd9c6d2492" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "leads" ADD CONSTRAINT "FK_ee66d2c7c5b8567bcbdd5035972" FOREIGN KEY ("converted_account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "leads" ADD CONSTRAINT "FK_40dbbf70a7f15358aa03bfb375b" FOREIGN KEY ("converted_contact_id") REFERENCES "contacts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "leads" DROP CONSTRAINT "FK_40dbbf70a7f15358aa03bfb375b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "leads" DROP CONSTRAINT "FK_ee66d2c7c5b8567bcbdd5035972"`,
    );
    await queryRunner.query(
      `ALTER TABLE "leads" DROP CONSTRAINT "FK_4e1b2fdccce9cf66bcd9c6d2492"`,
    );
    await queryRunner.query(
      `ALTER TABLE "leads" DROP CONSTRAINT "FK_1c27a2d3e670f23cfbfbcf3fe96"`,
    );
    await queryRunner.query(
      `ALTER TABLE "leads" DROP CONSTRAINT "FK_8f0318e0f95ab5c5895f17d8fd2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "leads" DROP CONSTRAINT "FK_3e1b3f24e7d9a8d07c586ace1b2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "FK_a58637ebdfd2fb5c56c4be190b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "FK_7f46f4f77acde1dcedba64cb220"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "FK_69427761f37533ae7767601a64b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "contacts" DROP CONSTRAINT "FK_85bbf0f254d76347a346a8cbb15"`,
    );
    await queryRunner.query(
      `ALTER TABLE "contacts" DROP CONSTRAINT "FK_5bae254091cbe15e9e9c635786c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "contacts" DROP CONSTRAINT "FK_4edeb12ebd50bf3349f5ad7296d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "contacts" DROP CONSTRAINT "FK_0799185e89f0eec8f7ec05a5bb8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" DROP CONSTRAINT "FK_97107d6a5eaad47da3d124fa585"`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" DROP CONSTRAINT "FK_e572740149cb5e9be76a9b5756d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" DROP CONSTRAINT "FK_4dd73efe65b7a57c7f8038715a4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "activities" DROP CONSTRAINT "FK_98a034f3603f95ab549c4259147"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP CONSTRAINT "FK_e6c1947a61f955558ccca3f7c46"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP CONSTRAINT "FK_4f37765079eb1ebd2354014db7a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP CONSTRAINT "FK_759e2bc87529e427faa2f3bfe2b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP CONSTRAINT "FK_238d61e0f8ac37278f726efac20"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3f873b056cf809e059ed137a90"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_07c5180cab5c7e37e170fdfa46"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b3eea7add0e16594dba102716c"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3e1b3f24e7d9a8d07c586ace1b"`,
    );
    await queryRunner.query(`DROP TABLE "leads"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a653877a6eef59015839c5d3f8"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_69427761f37533ae7767601a64"`,
    );
    await queryRunner.query(`DROP TABLE "documents"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_58a9f4be23c9fea0d184e9654a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_752866c5247ddd34fd05559537"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_85bbf0f254d76347a346a8cbb1"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0799185e89f0eec8f7ec05a5bb"`,
    );
    await queryRunner.query(`DROP TABLE "contacts"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_57ef65ffc8ff0ed2451b5331f8"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_97107d6a5eaad47da3d124fa58"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_98a034f3603f95ab549c425914"`,
    );
    await queryRunner.query(`DROP TABLE "activities"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_da5cd0ba1cc39c503ae8f4717a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3c73f9d73d2117e4a3a9b2f362"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_238d61e0f8ac37278f726efac2"`,
    );
    await queryRunner.query(`DROP TABLE "accounts"`);
  }
}
