import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuoteProposal1797027801590 implements MigrationInterface {
  name = 'QuoteProposal1797027801590';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "products" ADD "proposal" jsonb`);
    await queryRunner.query(`ALTER TABLE "quotes" ADD "proposal" jsonb`);
    await queryRunner.query(
      `ALTER TABLE "quote_items" ADD "billing_period" character varying(20) NOT NULL DEFAULT 'one_time'`,
    );
    await queryRunner.query(
      `ALTER TABLE "quote_items" ADD "condition" character varying(100)`,
    );
    // Las líneas que ya existen toman el cobro de su producto.
    await queryRunner.query(
      `UPDATE "quote_items" i SET "billing_period" = p."billing_period" FROM "products" p WHERE p."id" = i."product_id"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "quote_items" DROP COLUMN "condition"`,
    );
    await queryRunner.query(
      `ALTER TABLE "quote_items" DROP COLUMN "billing_period"`,
    );
    await queryRunner.query(`ALTER TABLE "quotes" DROP COLUMN "proposal"`);
    await queryRunner.query(`ALTER TABLE "products" DROP COLUMN "proposal"`);
  }
}
