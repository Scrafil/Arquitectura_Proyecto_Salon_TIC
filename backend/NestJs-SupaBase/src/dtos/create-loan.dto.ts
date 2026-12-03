export class CreateLoanDto {
  person_id?: number;
  inventory_id: number;
  quantity?: number;
  borrower_user_id?: number;
  expected_return_at?: Date;
}
