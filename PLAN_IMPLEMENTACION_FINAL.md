# PLAN DE IMPLEMENTACIÓN FINAL — Salón TIC (Inventario y Préstamos)

> **Estado:** Plan consolidado. El backend ya tiene autenticación JWT, RBAC (admin/user), MySQL/MariaDB, arquitectura MVC + puertos (hexagonal), y flujo de préstamos (pending/approve/reject/return). El frontend necesita completar: AuthProvider, registro, botones "back", RBAC visual y flujo de préstamos.

---

## 1. Arquitectura objetivo

```
React SPA (Vite + Tailwind)
      │ HTTPS / JSON + JWT Bearer
      ▼
Backend NestJS (TypeScript)
  ├── Controllers (adaptadores HTTP, con Guards @Roles + @UseGuards(JwtAuthGuard))
  ├── Services (reglas de negocio, transacciones atómicas)
  ├── Repositories (puerto de persistencia TypeORM → MySQL)
  ├── Domain/Ports (interfaces independientes de infraestructura)
  └── Auth (login, register, JWT, bootstrap admin)
      │ TypeORM / SQL
      ▼
MySQL/MariaDB (único motor de persistencia, synchronize: false, migraciones)
      │ AMQP (opcional, no bloqueante)
      ▼
RabbitMQ (eventos de préstamo/stock, degrade con gracia si no está disponible)
```

**Base de datos:** MySQL/MariaDB exclusivamente. Sin SQLite. Sin Supabase.

**Roles:**
- `admin`: CRUD completo de usuarios, categorías, inventario, préstamos; aprobar/rechazar solicitudes; asignar roles.
- `user`: ver inventario/disponibilidad, solicitar préstamo (queda `pending`), ver sus propios préstamos, no ve datos confidenciales de otros usuarios.

---

## 2. Backend — Estado y correcciones necesarias

### Ya implementado (revisado y correcto)
| Componente | Estado |
|------------|--------|
| `database.config.ts` — MySQL solo, `synchronize: false`, migraciones | ✅ |
| Entidades: `User`, `Person`, `Category`, `Inventory`, `Loan` | ✅ |
| `User` con `document_type`, `document_number`, `role` | ✅ |
| `DocumentType` enum: CC, TI, RC, CE, PA, PPT | ✅ |
| `UserRole` enum: admin, user | ✅ |
| `domain/ports/user-repository.port.ts` — puerto hexagonal | ✅ |
| `repositories/user.repository.ts` — implementa el puerto | ✅ |
| `auth/auth.service.ts` — register/login con validaciones (email, doc tipo/numero, password 8+ alfanum) | ✅ |
| `auth/auth.controller.ts` — `/auth/login`, `/auth/register`, `/auth/me` (públicos) | ✅ |
| `auth/jwt.strategy.ts`, `auth/guards/jwt-auth.guard.ts`, `auth/guards/roles.guard.ts` | ✅ |
| `auth/decorators/public.decorator.ts`, `roles.decorator.ts` | ✅ |
| Controllers con `@Roles()` y `@ApiBearerAuth()` | ✅ |
| Loan workflow: `pending` → `approve`/`reject` → `active`/`returned`, stock atómico | ✅ |
| `reserveOneUnit()` con condición `available_quantity > 0` (evita sobreventa) | ✅ |
| RabbitMQ degrade con gracia (no bloquea si no hay broker) | ✅ |

### Correcciones menores pendientes en backend
1. **`controllers/inventory.controller.ts`**: El `findAll` filtra por rol del usuario. El servicio `findVisible()` debe existir en `inventory.service.ts`. Verificar.
2. **`services/inventory.service.ts`**: Asegurar que expone `findVisible()` para usuarios no-admin.
3. **`seed-mysql.ts`**: Crear admin por defecto (`admin@tic.edu / admin123`) y usuario común (`usuario@tic.edu / usuario123`) en MySQL.
4. **`app.module.ts`**: Asegurar que `APP_GUARD` no se duplica con guards locales en controladores (actualmente los controllers usan `@UseGuards` implícito vía `@Roles` + `JwtAuthGuard` global no está configurado como `APP_GUARD`; se usa por controlador). Esto es aceptable.

---

## 3. Frontend — Implementación pendiente

### 3.1 `main.tsx` — Envolver con `AuthProvider`
Agregar `AuthProvider` alrededor de `<App />` y restaurar sesión desde `localStorage`.

### 3.2 `App.tsx` — Rutas protegidas y RBAC
- `/login` — público
- `/register` — público
- Rutas dentro de `<RequireAuth>`: `/dashboard`, `/inventory`, `/loans`, `/persons`, `/categories`
- Rutas admin-only dentro de `<RequireAuth><RequireAdmin>`: `/admin/users`
- Redirigir `/` al dashboard si autenticado, o a `/login` si no.

### 3.3 Páginas con botón "back"
Cada página de CRUD debe tener un botón "Volver al inicio" (`<Link to="/dashboard">` con `ArrowLeft`).

### 3.4 RBAC en UI
- Sidebar: mostrar/ocultar items según `isAdmin`
- Páginas: ocultar botones de crear/editar/eliminar para `user`
- `/admin/users`: solo admin
- `/categories`, `/inventory` (crear/editar/eliminar): solo admin
- `/loans`: user puede solicitar (crea `pending`), admin puede aprobar/rechazar/devolver

### 3.5 Nueva página: `RegisterPage`
Campos: correo, tipo de documento (CC/TI/RC/CE/PA/PPT), número de documento, contraseña (8+ alfanum). Llama a `POST /auth/register`.

### 3.6 `LoginPage` — ya creada, integrar en App.tsx

### 3.7 `Topbar` — mostrar email del usuario, rol, y botón cerrar sesión

---

## 4. Scripts Python ejecutables (evaluación)

Ya existen y funcionan. Se revisan y se mantienen:

| Script | Ruta | Propósito | Salida |
|--------|------|-----------|--------|
| `atam_performance_test.py` | `evaluation/` | 100 registros concurrentes a `/auth/register`, umbral 500ms | consola + CSV + JSON + PNG + HTML |
| `run_specs.py` | `evaluation/` | Ejecutar specs de arquitectura y API | consola + CSV + JSON + PNG + HTML |
| `generate_c4.py` | `evaluation/` | Diagrama C4 C1/C2 en HTML Mermaid | HTML |
| `generate_risk_register.py` | `evaluation/` | Registro de riesgos MD/HTML/JSON | MD/HTML/JSON |
| `generate_charts.py` | `evaluation/metrics/` | Gráficas de latencia desde CSV | PNG + JSON |
| `debt_scanner.py` | `evaluation/metrics/` | Escaneo de deuda técnica TS/Python | consola + JSON + PNG + HTML |

Todos imprimen resultado en consola y generan artefactos reproducibles.

---

## 5. Comandos de ejecución (PowerShell)

### Backend
```powershell
# 1. MySQL debe estar corriendo (XAMPP o servicio)
# 2. Crear base de datos
& "C:\xampp\mysql\bin\mysql.exe" -u root -e "CREATE DATABASE IF NOT EXISTS tic_inventory CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 3. Instalar dependencias
Set-Location backend\NestJs-SupaBase
npm install

# 4. Configurar .env (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET)
Copy-Item .env.example .env -ErrorAction SilentlyContinue

# 5. Ejecutar migraciones
npx typeorm migration:run -d src/config/database.config.ts
# o directamente: la app usa synchronize: false, las migraciones se aplican con typeorm CLI

# 6. Seed (crea admin y usuario por defecto)
npx tsx src/seed-mysql.ts

# 7. Levantar backend
node --require reflect-metadata dist/main.js
# (primero: npx tsc -p tsconfig.json)
```

### Frontend
```powershell
Set-Location frontend
@'
VITE_API_BASE_URL=http://localhost:3000
'@ | Set-Content .env
npm install
npm run dev
# → http://localhost:5173
```

### Evaluación Python
```powershell
Set-Location evaluation
.\.venv\Scripts\Activate.ps1  # o python -m venv .venv && pip install -r requirements.txt

# Specs de arquitectura (no necesita API)
python run_specs.py --suite architecture

# Specs HTTP (necesita API en tic_inventory_test)
python run_specs.py --suite api --confirm-test-db tic_inventory_test

# Carga ATAM (necesita API en tic_inventory_perf)
python atam_performance_test.py --scenario auth-register --requests 100 --concurrency 100 --threshold-ms 500

# C4, deuda, riesgos
python generate_c4.py
python metrics/debt_scanner.py --format json --output reports/debt.json
python generate_risk_register.py --format html
```

---

## 6. Credenciales por defecto (desarrollo)

| Rol | Email | Contraseña |
|-----|-------|------------|
| Admin | `admin@tic.edu` | `admin123` |
| Usuario | `usuario@tic.edu` | `usuario123` |

Crear solo en desarrollo. En producción, usar `BOOTSTRAP_ADMIN_EMAIL/PASSWORD` y no dejar contraseñas por defecto.

---

## 7. Criterios de aceptación (Definition of Done)

- [ ] Backend levanta en `localhost:3000` con MySQL y responde `GET /health`
- [ ] `POST /auth/register` valida email, tipo documento (CC/TI/RC/CE/PA/PPT), número, contraseña 8+ alfanum; devuelve JWT
- [ ] `POST /auth/login` devuelve JWT y perfil sin `password_hash`
- [ ] Rutas privadas rechazan sin token (401)
- [ ] Rutas admin rechazan a `user` (403)
- [ ] `user` solo ve sus propios préstamos (`GET /loans/me`)
- [ ] `user` puede crear préstamo (queda `pending`); `admin` aprueba/rechaza
- [ ] Stock nunca negativo (reserva atómica `available_quantity > 0`)
- [ ] Respuestas de listado no incluyen `password_hash`
- [ ] Frontend levanta en `localhost:5173`, login funciona, redirige a dashboard
- [ ] Botón "back" en todas las páginas de CRUD
- [ ] Sidebar oculta items admin para `user`
- [ ] Python specs: `--suite architecture` PASS
- [ ] Python ATAM: genera consola + CSV + JSON + PNG + HTML
- [ ] Python C4: genera HTML navegable
- [ ] Python deuda/riesgos: generan reportes

---

## 8. Riesgos y mitigaciones

| Riesgo | Mitigación |
|--------|------------|
| RabbitMQ no disponible | Degrade con gracia; los flujos críticos (préstamo, stock) persisten en SQL |
| MySQL no arrancado | Verificar puerto 3306 antes de iniciar backend |
| Build de NestJS (`nest build`) falla por ESM/CJS | Usar `npx tsc -p tsconfig.json` + `node dist/main.js` |
| Python `matplotlib` no instalado | `pip install -r requirements.txt`; los scripts avisan si falta |
| Token expirado | Frontend limpia `localStorage` y redirige a `/login` en 401/403 |
