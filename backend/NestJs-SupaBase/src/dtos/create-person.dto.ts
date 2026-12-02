import { DocumentType } from '../common/enums/document-type.enum.js';

export class CreatePersonDto {
  full_name: string;
  document_type?: DocumentType;
  document_number: string;
  phone?: string;
  email?: string;
}
