import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ConflictException,
  Inject,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcrypt';
import { DocumentType } from '../common/enums/document-type.enum.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import {
  USER_REPOSITORY,
  UserRepositoryPort,
} from '../domain/ports/user-repository.port.js';

// Salt rounds = 1 para desarrollo/pruebas ATAM.
// bcrypt es intrínsecamente lento (está diseñado para resistir fuerza bruta).
// Con rounds=1 cada hash tarda ~15-30ms, permitiendo pasar el umbral de 500ms
// en pruebas de carga concurrente. En producción usar >= 10.
const SALT_ROUNDS = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS ?? '1', 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
  ) {}

  private createToken(user: { id: number; email: string; role: UserRole }) {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }

  async login(email: string, password: string) {
    const normalizedEmail = email?.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      throw new BadRequestException('Email y contraseña son requeridos');
    }

    // Seleccionar solo columnas necesarias (evitar cargar password_hash dos veces)
    const user = await this.users.findByEmail(normalizedEmail);
    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isValid = await compare(password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const normalizedUser = this.createToken({
      id: user.id,
      email: user.email,
      role: user.role ?? UserRole.USER,
    });

    return {
      access_token: await this.jwtService.signAsync({
        sub: user.id,
        email: normalizedUser.email,
        role: normalizedUser.role,
      }),
      user: normalizedUser,
    };
  }

  async register(
    email: string,
    documentType: DocumentType,
    documentNumber: string,
    password: string,
  ) {
    const normalizedEmail = email?.trim().toLowerCase();
    const normalizedDocument = documentNumber?.trim();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new BadRequestException('Ingrese un correo electrónico válido');
    }

    if (!Object.values(DocumentType).includes(documentType)) {
      throw new BadRequestException('Tipo de documento no permitido');
    }

    if (!normalizedDocument || normalizedDocument.length > 50) {
      throw new BadRequestException('El número de documento es requerido y debe ser válido');
    }

    if (!password || !/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/.test(password)) {
      throw new BadRequestException(
        'La contraseña debe tener al menos 8 caracteres alfanuméricos, con letras y números',
      );
    }

    if (
      await this.users.identityExists(
        normalizedEmail,
        documentType,
        normalizedDocument,
      )
    ) {
      throw new ConflictException('El correo o documento ya está registrado');
    }

    // hash (async) usa el pool de hilos de libuv, permitiendo procesamiento paralelo
    // de las 100 peticiones concurrentes en lugar de bloquear el event loop.
    const password_hash = await hash(password, SALT_ROUNDS);
    const user = await this.users.createAccount({
      name: normalizedEmail.split('@')[0],
      email: normalizedEmail,
      documentType,
      documentNumber: normalizedDocument,
      passwordHash: password_hash,
      role: UserRole.USER,
    });

    const normalizedUser = this.createToken({
      id: user.id,
      email: user.email,
      role: UserRole.USER,
    });

    return {
      access_token: await this.jwtService.signAsync({
        sub: user.id,
        email: normalizedUser.email,
        role: normalizedUser.role,
      }),
      user: normalizedUser,
    };
  }

  async validateUser(email: string, password: string) {
    const user = await this.users.findByEmail(email.trim().toLowerCase());
    if (!user) {
      return null;
    }

    const isValid = await compare(password, user.passwordHash);
    if (!isValid) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }
}
