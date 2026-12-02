/**
 * Cliente HTTP para la API del Salón TIC.
 * Conecta con el backend NestJS en localhost:3000 (o la URL configurada).
 * Maneja errores HTTP y los tipa como ApiError para renderizarlos en UI.
 * Incluye automáticamente el token JWT de autenticación en cada petición.
 */

import axios, {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
} from 'axios';
import {
  ApiError,
  User,
  InventoryItem,
  Person,
  Category,
  Loan,
  CreateInventoryDto,
  UpdateInventoryDto,
  CreatePersonDto,
  UpdatePersonDto,
  CreateCategoryDto,
  UpdateCategoryDto,
  CreateLoanDto,
  UpdateLoanDto,
  DocumentType,
} from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

const getToken = (): string | null => {
  if (typeof localStorage !== 'undefined') {
    return localStorage.getItem('tic_token');
  }
  return null;
};

export class ApiClient {
  private client: AxiosInstance;

  constructor(baseURL: string) {
    this.client = axios.create({
      baseURL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Inyectar token JWT en cada petición
    this.client.interceptors.request.use((config) => {
      const token = getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Interceptor de respuesta: normaliza errores de NestJS
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError<ApiError>) => {
        const apiError: ApiError = {
          statusCode: error.response?.status ?? 500,
          message: error.response?.data?.message ?? error.message ?? 'Error inesperado',
          error: error.response?.data?.error ?? 'Error',
        };

        // Si el token expiró o no hay autorización, limpiar sesión
        const requestHadToken = Boolean(error.config?.headers?.Authorization);
        if (apiError.statusCode === 401 && requestHadToken) {
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem('tic_token');
            localStorage.removeItem('tic_user');
          }
          if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }

        return Promise.reject(apiError);
      },
    );
  }

  get<T>(path: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.client.get<T>(path, config);
  }

  post<T>(path: string, data?: unknown, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.client.post<T>(path, data, config);
  }

  patch<T>(path: string, data?: unknown, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.client.patch<T>(path, data, config);
  }

  delete<T>(path: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.client.delete<T>(path, config);
  }
}

export const api = new ApiClient(API_BASE_URL);

export interface RegisterRequest {
  email: string;
  document_type: DocumentType;
  document_number: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  user: User;
}

export const authApi = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }),
  register: (data: RegisterRequest) =>
    api.post<AuthResponse>('/auth/register', data),
};

export const usersApi = {
  list: () => api.get<User[]>('/users'),
  updateRole: (id: number, role: User['role']) =>
    api.patch<User>(`/users/${id}`, { role }),
};

/* Helpers específicos por dominio (legibles en los componentes) */

export const inventoryApi = {
  list: () => api.get<InventoryItem[]>('/inventory'),
  available: () => api.get<InventoryItem[]>('/inventory/available'),
  get: (id: number) => api.get<InventoryItem>(`/inventory/${id}`),
  create: (data: CreateInventoryDto) => api.post<InventoryItem>('/inventory', data),
  update: (id: number, data: UpdateInventoryDto) =>
    api.patch<InventoryItem>(`/inventory/${id}`, data),
  remove: (id: number) => api.delete<void>(`/inventory/${id}`),
};

export const personApi = {
  list: () => api.get<Person[]>('/persons'),
  get: (id: number) => api.get<Person>(`/persons/${id}`),
  byDocument: (documentNumber: string) =>
    api.get<Person>(`/persons/document/${encodeURIComponent(documentNumber)}`),
  create: (data: CreatePersonDto) => api.post<Person>('/persons', data),
  update: (id: number, data: UpdatePersonDto) =>
    api.patch<Person>(`/persons/${id}`, data),
  remove: (id: number) => api.delete<void>(`/persons/${id}`),
};

export const categoryApi = {
  list: () => api.get<Category[]>('/categories'),
  get: (id: number) => api.get<Category>(`/categories/${id}`),
  create: (data: CreateCategoryDto) => api.post<Category>('/categories', data),
  update: (id: number, data: UpdateCategoryDto) =>
    api.patch<Category>(`/categories/${id}`, data),
  remove: (id: number) => api.delete<void>(`/categories/${id}`),
};

export const loanApi = {
  list: () => api.get<Loan[]>('/loans'),
  mine: () => api.get<Loan[]>('/loans/me'),
  get: (id: number) => api.get<Loan>(`/loans/${id}`),
  byPerson: (personId: number) => api.get<Loan[]>(`/loans/person/${personId}`),
  create: (data: CreateLoanDto) => api.post<Loan>('/loans', data),
  update: (id: number, data: UpdateLoanDto) =>
    api.patch<Loan>(`/loans/${id}`, data),
  return: (id: number) => api.patch<Loan>(`/loans/${id}/return`, {}),
  approve: (id: number) => api.patch<Loan>(`/loans/${id}/approve`, {}),
  reject: (id: number) => api.patch<Loan>(`/loans/${id}/reject`, {}),
  remove: (id: number) => api.delete<void>(`/loans/${id}`),
};

// Tipos reexportados para uso en hooks/componentes
export type {
  InventoryItem,
  Person,
  Category,
  Loan,
  CreateInventoryDto,
  UpdateInventoryDto,
  CreatePersonDto,
  UpdatePersonDto,
  CreateCategoryDto,
  UpdateCategoryDto,
  CreateLoanDto,
  UpdateLoanDto,
  ApiError,
};
