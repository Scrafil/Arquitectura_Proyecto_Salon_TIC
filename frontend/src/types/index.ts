/**
 * Modelos de dominio del Salón TIC.
 * Estructuras tipadas que reflejan los contratos de la API NestJS.
 */

export interface Category {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
}

export interface User {
  id: number;
  name?: string;
  email: string;
  role: 'admin' | 'user';
  document_type?: DocumentType;
  document_number?: string | null;
  created_at?: string;
}

export const COLOMBIAN_DOCUMENT_TYPES = [
  { value: 'CC', label: 'Cédula de ciudadanía' },
  { value: 'TI', label: 'Tarjeta de identidad' },
  { value: 'RC', label: 'Registro civil' },
  { value: 'CE', label: 'Cédula de extranjería' },
  { value: 'PA', label: 'Pasaporte' },
  { value: 'PPT', label: 'Permiso por Protección Temporal' },
] as const;

export type DocumentType = (typeof COLOMBIAN_DOCUMENT_TYPES)[number]['value'];

export interface Person {
  id: number;
  full_name: string;
  document_number: string;
  phone: string | null;
  email: string | null;
  created_at: string;
}

export interface InventoryItem {
  id: number;
  name: string;
  internal_code: string | null;
  category_id: number;
  total_quantity: number;
  available_quantity: number;
  registered_at: string;
  status: string;
  created_at: string;
  category?: Category;
}

export interface Loan {
  id: number;
  person_id: number;
  inventory_id: number;
  quantity: number;
  user_id: number;
  checkout_at: string;
  expected_return_at: string | null;
  returned_at: string | null;
  status: 'pending' | 'active' | 'returned' | 'rejected' | 'overdue';
  created_at: string;
  person?: Person;
  inventory?: InventoryItem;
  user?: User;
}

/* DTOs de entrada para crear/actualizar */
export interface CreateInventoryDto {
  name: string;
  internal_code?: string;
  category_id: number;
  total_quantity: number;
}

export interface UpdateInventoryDto {
  name?: string;
  internal_code?: string;
  category_id?: number;
  total_quantity?: number;
  status?: string;
}

export interface CreatePersonDto {
  full_name: string;
  document_type?: DocumentType;
  document_number: string;
  phone?: string;
  email?: string;
}

export interface UpdatePersonDto {
  full_name?: string;
  phone?: string;
  email?: string;
}

export interface CreateCategoryDto {
  name: string;
  description?: string;
}

export interface UpdateCategoryDto {
  name?: string;
  description?: string;
}

export interface CreateLoanDto {
  person_id?: number;
  inventory_id: number;
  quantity?: number;
  expected_return_at?: string;
}

export interface UpdateLoanDto {
  expected_return_at?: string;
}

/* Respuesta paginada o simple */
export interface ApiError {
  statusCode: number;
  message: string | string[];
  error: string;
}
