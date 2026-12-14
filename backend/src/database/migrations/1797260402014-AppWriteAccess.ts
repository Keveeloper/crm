import { MigrationInterface, QueryRunner } from 'typeorm';

export class AppWriteAccess1797260402014 implements MigrationInterface {
  name = 'AppWriteAccess1797260402014';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "activities" ADD "created_via" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "field_history" ADD "via" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "app_connections" ADD "can_write" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "app_connections" DROP COLUMN "can_write"`,
    );
    await queryRunner.query(`ALTER TABLE "field_history" DROP COLUMN "via"`);
    await queryRunner.query(
      `ALTER TABLE "activities" DROP COLUMN "created_via"`,
    );
  }
}
