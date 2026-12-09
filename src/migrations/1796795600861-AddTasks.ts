import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTasks1796795600861 implements MigrationInterface {
    name = 'AddTasks1796795600861'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`tasks\` (\`id\` int NOT NULL AUTO_INCREMENT, \`title\` varchar(140) NOT NULL, \`description\` text NULL, \`priority\` varchar(20) NOT NULL DEFAULT 'Medium', \`status\` varchar(20) NOT NULL DEFAULT 'Pending', \`isDisabled\` tinyint NOT NULL DEFAULT 0, \`dueDate\` varchar(20) NULL, \`assigneeId\` int NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`tasks\` ADD CONSTRAINT \`FK_9a16d2c86252529f622fa53f1e3\` FOREIGN KEY (\`assigneeId\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`tasks\` DROP FOREIGN KEY \`FK_9a16d2c86252529f622fa53f1e3\``);
        await queryRunner.query(`DROP TABLE \`tasks\``);
    }

}
