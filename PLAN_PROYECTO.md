# PLAN DE MODIFICACIÓN Y NUEVA FEATURE

> **Documento histórico de planificación inicial.** Sus supuestos de SQLite, PostgreSQL, Supabase y pruebas anteriores ya no describen el sistema actual. La persistencia vigente es MySQL; el plan actual de specs y ejecución está en [docs/PLAN_EVALUACION_PYTHON_ATAM.md](docs/PLAN_EVALUACION_PYTHON_ATAM.md) y el comando vigente en `evaluation/run_specs.py`.

**Proyecto:** Gestor de Inventario de Stock Tecnológico - Salón TIC  
**Ubicación:** `C:\Users\joans\Documents\arquitectura_Clases\proyecto_Revisar\clase 5-11-2026\ATAM`  
**Backend:** NestJS (TypeScript)  
**Base de datos:** SQL (PostgreSQL / SQLite)  
**Mensajería:** RabbitMQ  
**Pruebas:** ATAM + Python (simulaciones de arquitectura)  

---

## 1. ESTADO ACTUAL DEL PROYECTO (Diagnóstico)

| Elemento | Estado actual | Observación |
|----------|---------------|-------------|
| Backend | NestJS + TypeScript | Módulo de autenticación (registro/login JWT) con Supabase |
| Base de datos | Supabase (PostgreSQL remoto) + `auth.sqlite` local | Sin tablas de inventario ni préstamos |
| Arquitectura | Capas sueltas (Controller/Service/Repository en `auth/`) | No cumple estrictamente MVC por dominio |
| Pruebas | vitest (unitario/e2e) | Básicas, enfocadas en auth |
| ATAM | `evaluation/atam_performance_test.py` | Solo escenario de rendimiento en `/auth/register` |
| Documentación | `docs/architecture-document.md`, `docs/utility-tree.md` | Modelo C4 centrado en autenticación |

---

## 2. NUEVO OBJETivo DEL PROYECTO

Convertir el proyecto en un **Gestor de Inventario de Stock Tecnológico para un salón TIC** que permita:

- Registrar **usuarios** (quienes solicitan préstamos) con su **número de documento**.
- Gestionar el **stock tecnológico** (items): nombre, cantidad, **categoría** (ej. laptop, proyector, tablet, cable, etc.), fecha/hora de registro de stock.
- Registrar **préstamos**: usuario, item, fecha/hora de salida.
- Registrar **devoluciones**: fecha/hora en que se regresa el item.
- Consultar disponibilidad de stock en tiempo real.
- Todo bajo una operación **CRUD** completa.

### Entidades de negocio mínimas

| Entidad | Campos clave |
|---------|-------------|
| **Usuario** | id, nombre, correo, número de documento, rol, fecha creación |
| **Persona** (prestatario) | id, nombre completo, número de documento, teléfono, correo, fecha registro |
| **Categoría** | id, nombre (ej. Computo, Audio, Redes, Accesorios), descripción |
| **Inventario / Item** (IVENT) | id, nombre, código interno, categoríaId, cantidad total, cantidad disponible, fecha/hora registro de stock, estado |
| **Préstamo** | id, personaId, itemId, fecha/hora salida, fecha/hora devolución prevista, fecha/hora devolución real, estado (activo/devuelto/retrasado) |

---

## 3. ARQUITECTURA SOLICITADA (ESTILO MVC)

Estructura de carpetas bajo `src/`, respetando los nombres de controladores, servicios y repositorios:

```
ATAM/backend/NestJs-SupaBase/src/
├── app.module.ts
├── main.ts
├── controllers/
│   ├── user.controller.ts          (USER)
│   ├── person.controller.ts        (PERSON)
│   └── inventory.controller.ts     (IVENT - Inventario)
├── services/
│   ├── user.service.ts             (USER)
│   ├── person.service.ts           (PERSON)
│   └── inventory.service.ts        (IVENT)
├── repositories/
│   ├── user.repository.ts          (USER)
│   ├── person.repository.ts        (PERSON)
│   └── inventory.repository.ts     (IVENT)
├── entities/                       (Modelos de datos SQL)
│   ├── user.entity.ts
│   ├── person.entity.ts
│   ├── category.entity.ts
│   ├── inventory.entity.ts
│   └── loan.entity.ts
├── dtos/                           (Objetos de transferencia / validación)
│   ├── create-user.dto.ts
│   ├── create-person.dto.ts
│   ├── create-inventory.dto.ts
│   └── create-loan.dto.ts
├── modules/
│   ├── user.module.ts
│   ├── person.module.ts
│   └── inventory.module.ts
├── rabbitmq/                       (Integración mensajería)
│   ├── rabbitmq.module.ts
│   ├── rabbitmq.service.ts
│   └── consumers/
│       ├── loan.consumer.ts
│       └── inventory.consumer.ts
├── common/
│   ├── exceptions/
│   ├── interceptors/
│   └── guards/
└── config/
    └── database.config.ts
```

### Responsabilidades por capa (MVC)

| Capa | Nombre de clase (ejemplo USER) | Responsabilidad |
|------|-------------------------------|-----------------|
| **Controller** | `UserController` | Recibe peticiones HTTP, valida entrada, llama al servicio, devuelve respuesta |
| **Service** | `UserService` | Lógica de negocio, reglas de validación, orquesta repositorios y RabbitMQ |
| **Repository** | `UserRepository` | Acceso directo a la base de datos SQL (CRUD de persistencia) |

Mismo patrón para `PERSON` (PersonController/Service/Repository) y `IVENT` (InventoryController/Service/Repository).

---

## 4. OPERACIONES CRUD POR ENTIDAD

### USER (Usuarios del sistema / autenticados)
- `POST /users` - Crear usuario
- `GET /users` - Listar usuarios
- `GET /users/:id` - Obtener usuario por ID
- `PATCH /users/:id` - Actualizar usuario
- `DELETE /users/:id` - Eliminar usuario (lógico/físico)

### PERSON (Personas a quienes se les hace el préstamo)
- `POST /persons` - Registrar persona (incluye número de documento)
- `GET /persons` - Listar personas
- `GET /persons/:id` - Obtener persona
- `GET /persons/document/:documentNumber` - Buscar por número de documento
- `PATCH /persons/:id` - Actualizar datos de persona
- `DELETE /persons/:id` - Eliminar persona

### IVENT (Inventario / Stock tecnológico)
- `POST /inventory` - Registrar nuevo ítem de stock (con categoría, fecha/hora de registro)
- `GET /inventory` - Listar stock con filtros (categoría, disponible)
- `GET /inventory/:id` - Detalle de ítem
- `PATCH /inventory/:id` - Actualizar stock/categoría/estado
- `DELETE /inventory/:id` - Eliminar ítem de stock

### PRÉSTAMOS (operación central del salón TIC)
- `POST /loans` - Registrar salida de ítem (registra hora de salida)
- `GET /loans` - Listar préstamos (activos, devueltos, retrasados)
- `GET /loans/:id` - Detalle de préstamo
- `PATCH /loans/:id/return` - Registrar devolución (registra hora de regreso)
- `PATCH /loans/:id` - Actualizar préstamo

### CATEGORÍAS
- CRUD completo de categorías de stock.

---

## 5. BASE DE DATOS SQL

Se creará una base de datos relacional SQL (recomendado PostgreSQL, con fallback SQLite para desarrollo local sin Docker).

### Esquema propuesto (DDL resumen)

```sql
-- Categorías de stock
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Usuarios del sistema
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'user',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Personas prestatarias
CREATE TABLE persons (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  document_number VARCHAR(50) NOT NULL UNIQUE,
  phone VARCHAR(50),
  email VARCHAR(150),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Inventario / Ítems tecnológicos
CREATE TABLE inventory (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  internal_code VARCHAR(100) UNIQUE,
  category_id INTEGER REFERENCES categories(id),
  total_quantity INTEGER NOT NULL DEFAULT 0,
  available_quantity INTEGER NOT NULL DEFAULT 0,
  registered_at TIMESTAMP DEFAULT NOW(),   -- hora de registro de stock
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Préstamos (salida y devolución)
CREATE TABLE loans (
  id SERIAL PRIMARY KEY,
  person_id INTEGER REFERENCES persons(id),
  inventory_id INTEGER REFERENCES inventory(id),
  checkout_at TIMESTAMP NOT NULL,          -- hora de salida
  expected_return_at TIMESTAMP,
  returned_at TIMESTAMP,                   -- momento en que regresa el ítem
  status VARCHAR(50) DEFAULT 'active',     -- active / returned / overdue
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Archivos de configuración a crear
- `ormconfig.ts` / `database.module.ts` (TypeORM o sequelize, según decisión)
- `.env.example` con variables: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `docker-compose.yml` con servicios: `db` (postgres) y `rabbitmq`

---

## 6. INTEGRACIÓN RABBITMQ

RabbitMQ se usará para desacoplar eventos críticos del salón TIC:

### Colas y exchanges propuestos

| Exchange | Cola | Evento | Descripción |
|----------|------|--------|-------------|
| `stock.events` | `inventory.stock.registered` | `stock.registered` | Notifica cuando se registra nuevo stock |
| `loan.events` | `loan.checkout` | `loan.created` | Notifica préstamo/salida de ítem |
| `loan.events` | `loan.returned` | `loan.returned` | Notifica devolución de ítem |
| `loan.events` | `loan.overdue` | `loan.overdue` | Alerta préstamo retrasado |

### Servicios RabbitMQ a implementar

- `src/rabbitmq/rabbitmq.module.ts` - Módulo de conexión (usando `amqplib` o `@golevelup/nestjs-rabbitmq`)
- `src/rabbitmq/rabbitmq.service.ts` - Publicador de eventos (publish)
- `src/rabbitmq/consumers/loan.consumer.ts` - Consumidor: al crear préstamo, descuenta `available_quantity` del inventario
- `src/rabbitmq/consumers/inventory.consumer.ts` - Consumidor: al registrar stock, notifica disponibilidad

### Flujo con RabbitMQ
1. Usuario solicita préstamo → `LoanController` → `LoanService` guarda en SQL → publica evento `loan.created` a RabbitMQ
2. Consumer `loan.consumer` recibe evento → actualiza `available_quantity` del ítem en inventario
3. Al devolver → publica `loan.returned` → consumer incrementa `available_quantity`

---

## 7. MEJORAS A LAS PRUEBAS ATAM

### Árbol de Utilidad extendido (`docs/utility-tree.md`)

Se añadirán atributos y escenarios específicos del salón TIC:

| Atributo | Escenario | Estímulo | Respuesta esperada | Métrica |
|----------|-----------|----------|--------------------|---------|
| Rendimiento | 100 registros de stock concurrentes | POST `/inventory` x100 | Ítems persistidos | Latencia < 500ms |
| Disponibilidad | Consulta de stock disponible | GET `/inventory?available=true` | Lista de ítems con stock > 0 | Latencia < 300ms |
| Modificabilidad | Cambiar proveedor de mensajería RabbitMQ → Kafka | Cambio en capa infraestructura | Sin tocar controladores/servicios de negocio | Esfuerzo < 4h |
| Seguridad | Préstamo a persona con documento inexistente | POST `/loans` con documento inválido | Rechazo 404/400 | Tiempo de respuesta < 200ms |
| Integridad | Devolución sin préstamo previo | PATCH `/loans/:id/return` inválido | Error 409 (conflicto) | - |

### Pruebas ATAM mejoradas (`evaluation/atam_performance_test.py`)

Se ampliará el script existente para cubrir:
- Registro de stock (inventario)
- Préstamo de ítems
- Consulta de disponibilidad
- Devolución de ítems
- Métricas: tasa de éxito, latencia promedio/p95, errores por segundo
- Exportación a CSV y generación de gráficos (`evaluation/metrics/generate_charts.py`)

---

## 8. SIMULACIONES CON PYTHON PARA TEST DE ARQUITECTURA

Se crearán scripts en `evaluation/python_simulations/` que validen la arquitectura sin necesidad del backend levantado:

| Script | Propósito |
|--------|-----------|
| `test_mvc_structure.py` | Verifica que existan los archivos `controllers/*.controller.ts`, `services/*.service.ts`, `repositories/*.repository.ts` para USER, PERSON, IVENT |
| `test_database_schema.py` | Valida que el DDL SQL contenga las tablas requeridas (users, persons, categories, inventory, loans) y relaciones |
| `test_rabbitmq_simulation.py` | Simula publicación y consumo de eventos (cola en memoria) para validar el desacoplo préstamo-inventario |
| `test_atam_scenarios.py` | Ejecuta escenarios ATAM sintéticos (rendimiento, integridad, disponibilidad) sobre mocks |
| `test_crud_coverage.py` | Verifica que cada entidad tenga sus 5 operaciones CRUD expuestas |

Estos scripts generarán un reporte JSON/Markdown con resultado PASS/FAIL por escenario.

---

## 9. CRONOGRAMA POR FASES (Estado de Implementación)

| Fase | Entregable | Estado | Completado |
|------|-----------|--------|------------|
| **Fase 1** - Diagnóstico y setup | PLAN_PROYECTO.md, docker-compose (SQL + RabbitMQ), .env | ✅ COMPLETADO | Sí |
| **Fase 2** - Modelo de datos SQL | Entidades TypeORM, config DB (SQLite/PostgreSQL), seed de datos | ✅ COMPLETADO | Sí |
| **Fase 3** - Arquitectura MVC | Controllers, Services, Repositories (USER, PERSON, IVENT) + DTOs + Módulos | ✅ COMPLETADO | Sí |
| **Fase 4** - CRUD y Préstamos | Endpoints completos, lógica de salida/devolución con timestamps | ✅ COMPLETADO | Sí |
| **Fase 5** - RabbitMQ | Módulo de mensajería, consumidores de préstamo y stock, eventos publicados | ✅ COMPLETADO | Sí |
| **Fase 6** - Pruebas ATAM mejoradas | Árbol de utilidad extendido, script Python con escenarios de salón TIC | ✅ COMPLETADO | Sí |
| **Fase 7** - Simulaciones Python | 5 scripts de validación de arquitectura (todos PASS) | ✅ COMPLETADO | Sí |
| **Fase 8** - Documentación C4 | architecture-document.md y utility-tree.md actualizados | ✅ COMPLETADO | Sí |
| **Fase 9** - Frontend React Moderno (shadcn/ui + Tailwind CSS) | Frontend en React + Vite + Tailwind CSS v3 conectado a la API NestJS, estilo shadcn/ui (estándar GitHub para apps de inventario: klapi, itemplus, stock-sage), tema oscuro profesional, sidebar fija izquierda, contenido centrado con max-width, notificaciones toast, búsqueda con debounce, estados skeleton, diálogos modales, dashboard con KPI cards, z-index jerárquico, diseño responsivo | ✅ COMPLETADO | Sí |

**Total estimado:** 10-14 días → **Real:** Completado en una sesión de desarrollo

---

## 10. RESUMEN DE IMPLEMENTACIÓN

### Archivos creados/modificados

#### Backend (NestJS + TypeScript)
```
src/
├── config/
│   └── database.config.ts              (Configuración TypeORM SQLite/PostgreSQL)
├── controllers/
│   ├── user.controller.ts              (USER - CRUD)
│   ├── person.controller.ts            (PERSON - CRUD + búsqueda por documento)
│   ├── inventory.controller.ts         (IVENT - CRUD + consulta disponible)
│   ├── category.controller.ts          (Categorías - CRUD)
│   └── loan.controller.ts              (Préstamos - CRUD + devolución)
├── services/
│   ├── user.service.ts
│   ├── person.service.ts
│   ├── inventory.service.ts            (Incluye incrementAvailable/decrementAvailable)
│   ├── category.service.ts
│   └── loan.service.ts                 (Préstamo, devolución, eventos RabbitMQ)
├── repositories/
│   ├── user.repository.ts
│   ├── person.repository.ts
│   ├── inventory.repository.ts
│   ├── category.repository.ts
│   └── loan.repository.ts
├── entities/
│   ├── user.entity.ts
│   ├── person.entity.ts
│   ├── category.entity.ts
│   ├── inventory.entity.ts           (con registered_at)
│   └── loan.entity.ts                (con checkout_at, returned_at)
├── dtos/
│   ├── create-user.dto.ts
│   ├── create-person.dto.ts
│   ├── create-category.dto.ts
│   ├── create-inventory.dto.ts
│   ├── create-loan.dto.ts
│   └── update-loan.dto.ts
├── modules/
│   ├── user.module.ts
│   ├── person.module.ts
│   ├── category.module.ts
│   ├── inventory.module.ts
│   └── loan.module.ts
├── rabbitmq/
│   ├── rabbitmq.module.ts            (@Global)
│   ├── rabbitmq.service.ts           (Publicador de eventos)
│   └── consumers/
│       ├── loan.consumer.ts          (Consume loan.created, loan.returned)
│       └── inventory.consumer.ts     (Consume stock.registered)
└── app.module.ts                     (Actualizado con TypeORM + todos los módulos)
```

#### Scripts y configuración
```
docker-compose.yml                    (PostgreSQL + RabbitMQ)
.env / .env.example                   (Variables de entorno)
scripts/seed.simple.cjs               (Seed de datos iniciales)
src/seed.ts                           (Seed TypeORM - alternativo)
```

#### Evaluación ATAM y Simulaciones Python
```
evaluation/
├── atam_performance_test.py          (Mejorado con escenarios de salón TIC)
├── metrics/                          (Resultados CSV)
├── python_simulations/
│   ├── run_all.py                    (Runner de todas las simulaciones)
│   ├── test_mvc_structure.py         (Validación estructura MVC)
│   ├── test_database_schema.py       (Validación esquema SQL)
│   ├── test_rabbitmq_simulation.py   (Validación RabbitMQ)
│   ├── test_crud_coverage.py         (Validación cobertura CRUD)
│   └── test_atam_scenarios.py        (15 escenarios ATAM sintéticos - 15/15 PASS)
```

#### Documentación
```
docs/
├── architecture-document.md          (Modelo C4 actualizado)
└── utility-tree.md                   (Árbol de utilidad ATAM extendido)
```

#### Frontend (React + TypeScript + Vite)
```
frontend/
├── src/
│   ├── types/           # Modelos de dominio tipados (contratos de la API)
│   ├── services/        # Cliente HTTP (axios) con helpers por dominio
│   ├── hooks/           # Custom hooks (useInventory, useLoans, usePersons, useCategories)
│   ├── components/
│   │   ├── common/      # Button, Badge, Input, Select
│   │   ├── layout/      # Sidebar, Layout
│   │   ├── inventory/   # InventoryList
│   │   ├── loans/       # LoanList
│   │   ├── persons/     # PersonList
│   │   └── categories/  # CategoryList
│   ├── pages/           # Dashboard, InventoryPage, LoansPage, PersonsPage, CategoriesPage
│   ├── styles/          # globals.css (tokens de diseño)
│   ├── App.tsx          # Enrutamiento con react-router-dom
│   └── main.tsx         # Punto de entrada
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

### Páginas del frontend

| Página | Ruta | Descripción |
|--------|------|-------------|
| Dashboard | `/` / `/dashboard` | Panel de control con métricas del salón TIC (ítems, disponibles, préstamos activos, retrasados) |
| Inventario | `/inventory` | Gestión de ítems de stock tecnológico con filtro de disponibles |
| Préstamos | `/loans` | Registro de préstamos (salida) y devoluciones |
| Prestatarios | `/persons` | Registro de personas con número de documento |
| Categorías | `/categories` | Clasificación de ítems de inventario |


### Resultados de validación

| Simulación | Resultado | Detalle |
|------------|-----------|---------|
| Estructura MVC | ✅ PASS | USER, PERSON, IVENT con Controller/Service/Repository |
| Esquema SQL | ✅ PASS | 5 tablas, timestamps críticos (registered_at, checkout_at, returned_at) |
| RabbitMQ | ✅ PASS | 4 eventos, 2 exchanges, consumidores de préstamo y stock |
| Cobertura CRUD | ✅ PASS | 5 entidades con CRUD completo + devolución de préstamos |
| Escenarios ATAM | ✅ PASS | 15/15 escenarios sintéticos pasaron |

### Endpoints implementados

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/users` | Crear usuario |
| GET | `/users` | Listar usuarios |
| GET | `/users/:id` | Obtener usuario |
| PATCH | `/users/:id` | Actualizar usuario |
| DELETE | `/users/:id` | Eliminar usuario |
| POST | `/persons` | Registrar persona (con número de documento) |
| GET | `/persons` | Listar personas |
| GET | `/persons/:id` | Obtener persona |
| GET | `/persons/document/:documentNumber` | Buscar por documento |
| PATCH | `/persons/:id` | Actualizar persona |
| DELETE | `/persons/:id` | Eliminar persona |
| POST | `/inventory` | Registrar ítem de stock (con categoría y registered_at) |
| GET | `/inventory` | Listar inventario |
| GET | `/inventory/available` | Ítems con stock disponible |
| GET | `/inventory/:id` | Obtener ítem |
| PATCH | `/inventory/:id` | Actualizar ítem |
| DELETE | `/inventory/:id` | Eliminar ítem |
| POST | `/categories` | Crear categoría |
| GET | `/categories` | Listar categorías |
| GET | `/categories/:id` | Obtener categoría |
| PATCH | `/categories/:id` | Actualizar categoría |
| DELETE | `/categories/:id` | Eliminar categoría |
| POST | `/loans` | Crear préstamo (registra checkout_at) |
| GET | `/loans` | Listar préstamos |
| GET | `/loans/:id` | Obtener préstamo |
| GET | `/loans/person/:personId` | Préstamos de una persona |
| PATCH | `/loans/:id/return` | Devolver ítem (registra returned_at) |
| PATCH | `/loans/:id` | Actualizar préstamo |
| DELETE | `/loans/:id` | Eliminar préstamo |

### Eventos RabbitMQ

| Exchange | Routing Key | Cola | Descripción |
|----------|-------------|------|-------------|
| `stock.events` | `stock.registered` | `inventory.stock.registered` | Nuevo ítem de stock registrado |
| `loan.events` | `loan.created` | `loan.checkout` | Préstamo creado (salida de ítem) |
| `loan.events` | `loan.returned` | `loan.returned` | Ítem devuelto |
| `loan.events` | `loan.overdue` | `loan.overdue` | Préstamo vencido |

---

## 11. COMANDOS PARA EJECUTAR EL PROYECTO

```bash
# 1. Instalar dependencias del backend
cd backend/NestJs-SupaBase
npm install

# 2. Ejecutar seed de datos iniciales (base de datos SQLite)
node scripts/seed.simple.cjs

# 3. Ejecutar pruebas unitarias (vitest)
npm test

# 4. Ejecutar simulaciones de arquitectura Python
cd ../../evaluation
python python_simulations/run_all.py

# 5. Ejecutar pruebas ATAM de rendimiento (requiere backend en localhost:3000)
python atam_performance_test.py

# 6. Levantar con Docker (PostgreSQL + RabbitMQ)
cd ../backend/NestJs-SupaBase
docker-compose up -d
```

---

## 12. RIESGOS Y MITACIONES

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| Docker no disponible | Media | Usar SQLite local para desarrollo (configurado por defecto) |
| RabbitMQ no disponible | Baja | Los eventos se publican pero no fallan la aplicación (try/catch en publish) |
| Build de NestJS con ES modules | Baja | Usar `npx tsc --noEmit` para validar TypeScript; vitest funciona correctamente |

---

## 13. CRITERIOS DE ACEPTACIÓN (Definition of Done) - TODOS CUMPLIDOS

- [x] Base de datos SQL (SQLite) creada con tablas: users, persons, categories, inventory, loans
- [x] Arquitectura MVC implementada con controllers/, services/, repositories/ para USER, PERSON, IVENT
- [x] CRUD completo funcionando para usuarios, personas, inventario, categorías y préstamos
- [x] Timestamps registrados: registered_at (stock), checkout_at (salida), returned_at (devolución)
- [x] RabbitMQ integrado con 4 eventos y 2 consumidores activos
- [x] Árbol de utilidad ATAM extendido con 6 atributos y 11 escenarios del salón TIC
- [x] 5 scripts Python de simulación de arquitectura ejecutándose con resultado PASS
- [x] Documentación C4 actualizada (architecture-document.md y utility-tree.md)
- [x] PLAN_PROYECTO.md ejecutado y cerrado

---

> **Nota:** Este documento refleja el estado final del proyecto tras la implementación completa. Todas las fases del plan han sido ejecutadas y validadas.

---

## 10. RIESGOS Y MITACIONES

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| No hay Docker disponible | Alta | Usar SQLite local para DB y mock de RabbitMQ en desarrollo |
| Conflicto entre Supabase actual y SQL nuevo | Media | Mantener auth en Supabase y mover solo inventario/préstamos a SQL local, o migrar todo gradualmente |
| RabbitMQ no disponible en entorno | Media | Implementar interfaz de mensajería con implementación en memoria (fallback) |
| Cambio de nombres de controladores | Baja | Seguir estrictamente la nomenclatura solicitada: USER, PERSON, IVENT |

---

## 11. COMANDOS INICIALES PARA LEVANTAR ENTORNO

Una vez aprobado el plan, ejecutar:

```bash
# 1. Levantar base de datos SQL y RabbitMQ con Docker
docker-compose up -d

# 2. Instalar dependencias del backend
cd backend/NestJs-SupaBase
npm install

# 3. Instalar dependencias Python para ATAM
cd ../../evaluation
pip install -r requirements.txt

# 4. Ejecutar migraciones y seed de la base de datos SQL
npm run migration:run
npm run seed:run

# 5. Levantar backend
npm run start:dev

# 6. Ejecutar pruebas ATAM
python atam_performance_test.py

# 7. Ejecutar simulaciones Python de arquitectura
python python_simulations/test_mvc_structure.py
```

---

## 12. CRITERIOS DE ACEPTACIÓN (Definition of Done)

- [ ] Base de datos SQL creada con tablas: users, persons, categories, inventory, loans
- [ ] Arquitectura MVC implementada con `controllers/`, `services/`, `repositories/` para USER, PERSON, IVENT
- [ ] CRUD completo funcionando para usuarios, personas, inventario y préstamos
- [ ] Timestamps registrados: registro de stock, salida (préstamo), devolución
- [ ] RabbitMQ integrado con al menos 2 colas activas (préstamo y stock)
- [ ] Árbol de utilidad ATAM extendido con escenarios del salón TIC
- [ ] Scripts Python de simulación de arquitectura ejecutándose con resultado PASS
- [ ] Documentación `docs/architecture-document.md` actualizada con C4 del nuevo sistema
- [ ] `PLAN_PROYECTO.md` ejecutado y cerrado

---

> **Nota:** Este documento es el plan maestro. Cualquier cambio de alcance debe reflejarse aquí antes de implementarse.
