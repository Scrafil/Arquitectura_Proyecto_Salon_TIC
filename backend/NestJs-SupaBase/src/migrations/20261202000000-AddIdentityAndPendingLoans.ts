import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableIndex,
} from 'typeorm';

export class AddIdentityAndPendingLoans20261202000000
  implements MigrationInterface
{
  name = 'AddIdentityAndPendingLoans20261202000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const userTable = await queryRunner.getTable('users');
    const personTable = await queryRunner.getTable('persons');
    const loanTable = await queryRunner.getTable('loans');
    if (!userTable || !personTable || !loanTable) {
      throw new Error(
        'Base schema is missing. Create the inventory/users/persons/loans tables before applying this migration.',
      );
    }

    if (!userTable.findColumnByName('document_type')) {
      await queryRunner.addColumn(
        'users',
        new TableColumn({
          name: 'document_type',
          type: 'varchar',
          length: '8',
          default: "'CC'",
        }),
      );
    }
    if (!userTable.findColumnByName('document_number')) {
      await queryRunner.addColumn(
        'users',
        new TableColumn({
          name: 'document_number',
          type: 'varchar',
          length: '50',
          isNullable: true,
        }),
      );
    }
    if (!personTable.findColumnByName('document_type')) {
      await queryRunner.addColumn(
        'persons',
        new TableColumn({
          name: 'document_type',
          type: 'varchar',
          length: '8',
          default: "'CC'",
        }),
      );
    }

    const refreshedUsers = await queryRunner.getTable('users');
    const refreshedPersons = await queryRunner.getTable('persons');
    if (
      refreshedUsers &&
      !refreshedUsers.indices.some(
        (index) => index.name === 'UQ_users_document_identity',
      )
    ) {
      await queryRunner.createIndex(
        'users',
        new TableIndex({
          name: 'UQ_users_document_identity',
          columnNames: ['document_type', 'document_number'],
          isUnique: true,
        }),
      );
    }
    if (
      refreshedPersons &&
      !refreshedPersons.indices.some(
        (index) => index.name === 'UQ_persons_document_identity',
      )
    ) {
      await queryRunner.createIndex(
        'persons',
        new TableIndex({
          name: 'UQ_persons_document_identity',
          columnNames: ['document_type', 'document_number'],
          isUnique: true,
        }),
      );
    }

    const checkoutAt = loanTable.findColumnByName('checkout_at');
    if (checkoutAt && !checkoutAt.isNullable) {
      await queryRunner.changeColumn(
        'loans',
        checkoutAt,
        new TableColumn({ ...checkoutAt, isNullable: true }),
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const checkoutAt = (await queryRunner.getTable('loans'))?.findColumnByName(
      'checkout_at',
    );
    if (checkoutAt?.isNullable) {
      await queryRunner.query(
        "UPDATE loans SET checkout_at = CURRENT_TIMESTAMP WHERE checkout_at IS NULL",
      );
      await queryRunner.changeColumn(
        'loans',
        checkoutAt,
        new TableColumn({ ...checkoutAt, isNullable: false }),
      );
    }
    const personTable = await queryRunner.getTable('persons');
    if (
      personTable?.indices.some(
        (index) => index.name === 'UQ_persons_document_identity',
      )
    ) {
      await queryRunner.dropIndex('persons', 'UQ_persons_document_identity');
    }
    const userTable = await queryRunner.getTable('users');
    if (
      userTable?.indices.some(
        (index) => index.name === 'UQ_users_document_identity',
      )
    ) {
      await queryRunner.dropIndex('users', 'UQ_users_document_identity');
    }
    if (personTable?.findColumnByName('document_type')) {
      await queryRunner.dropColumn('persons', 'document_type');
    }
    if (userTable?.findColumnByName('document_number')) {
      await queryRunner.dropColumn('users', 'document_number');
    }
    if (userTable?.findColumnByName('document_type')) {
      await queryRunner.dropColumn('users', 'document_type');
    }
  }
}
