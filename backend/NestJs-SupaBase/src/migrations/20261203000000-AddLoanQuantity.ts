import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddLoanQuantity20261203000000 implements MigrationInterface {
  name = 'AddLoanQuantity20261203000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const loanTable = await queryRunner.getTable('loans');
    if (!loanTable) {
      throw new Error('Loans table is missing. Create the inventory schema first.');
    }

    if (!loanTable.findColumnByName('quantity')) {
      await queryRunner.addColumn(
        'loans',
        new TableColumn({
          name: 'quantity',
          type: 'int',
          default: 1,
        }),
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const quantity = (await queryRunner.getTable('loans'))?.findColumnByName(
      'quantity',
    );
    if (quantity) {
      await queryRunner.dropColumn('loans', quantity);
    }
  }
}
