import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGenderToUsers1797000000000 implements MigrationInterface {
    name = 'AddGenderToUsers1797000000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Skip if the column was already added manually (e.g. on production).
        if (!(await queryRunner.hasColumn('users', 'gender'))) {
            await queryRunner.query('ALTER TABLE `users` ADD `gender` varchar(30) NULL');
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        if (await queryRunner.hasColumn('users', 'gender')) {
            await queryRunner.query('ALTER TABLE `users` DROP COLUMN `gender`');
        }
    }
}
