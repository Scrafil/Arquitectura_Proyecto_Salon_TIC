import { DocumentType } from '../../common/enums/document-type.enum.js';

export class RegisterDto {
  email: string;
  document_type: DocumentType;
  document_number: string;
  password: string;
}
