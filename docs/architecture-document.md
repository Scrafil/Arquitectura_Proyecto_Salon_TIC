# Arquitectura del Gestor de Inventario — Salón TIC

## Alcance y estado

La aplicación administra inventario, categorías, cuentas y préstamos. La SPA React consume una API NestJS; TypeORM y MySQL son el único adaptador de persistencia configurado para la aplicación.

## C4 — Nivel 1: contexto

```mermaid
flowchart LR
  person[Usuario o administrador]
  spa[Frontend SPA React]
  api[Backend API NestJS]
  persistence[Modelos TypeORM + MySQL]
  broker[RabbitMQ opcional]
  person -->|HTTPS| spa
  spa -->|REST JSON + JWT Bearer| api
  api -->|TypeORM| persistence
  api -.->|Eventos no críticos| broker
```

El usuario consulta el stock y crea solicitudes. El administrador mantiene inventario/categorías, revisa usuarios, cambia roles, aprueba o rechaza solicitudes y registra devoluciones. El frontend no accede directamente a la base de datos.

## C4 — Nivel 2: contenedores

```mermaid
flowchart TB
  subgraph client[Cliente]
    browser[React + TypeScript + Vite]
  end
  subgraph server[Servidor NestJS]
    http[Controllers, DTOs y Guards]
    app[Servicios y casos de uso]
    authPort[Puerto de UserRepositoryPort]
    authAdapter[UserRepository TypeORM]
    otherRepos[Repositorios TypeORM<br/>préstamos / inventario / categorías]
    http --> app
    app --> authPort --> authAdapter
    app --> otherRepos
  end
  sql[(MySQL)]
  mq[RabbitMQ opcional]
  browser -->|HTTP REST, JWT| http
  authAdapter --> sql
  otherRepos --> sql
  app -.->|Eventos| mq
```

Los guards JWT y RBAC se aplican globalmente. `@Public()` exime login, registro y health check; las operaciones administrativas se protegen por rol tanto en el backend como en la interfaz (la protección real siempre está en el servidor).

## Organización y responsabilidades

| Capa | Ubicación | Responsabilidad |
|---|---|---|
| Adaptador MVC/HTTP | `src/controllers/`, `src/auth/` | Rutas, códigos HTTP, usuario autenticado y delegación |
| Casos de uso | `src/services/` | Reglas de inventario, autenticación y préstamos |
| Dominio/puertos | `src/domain/ports/` | Contrato de persistencia de cuenta usado por autenticación |
| Modelo MVC / persistencia | `src/entities/` | Entidades TypeORM mapeadas a tablas MySQL: usuarios, personas, categorías, inventario y préstamos |
| Repositorios | `src/repositories/` | Consultas TypeORM y persistencia de los modelos |
| Módulos/composición | `src/modules/`, `src/app.module.ts` | Inyección de dependencias y registro de módulos |
| Frontend | `frontend/src/` | Páginas, estado de sesión, cliente HTTP y presentación |

La separación hexagonal ya existe para el repositorio de identidad (`UserRepositoryPort` con adaptador TypeORM). Los demás servicios aún usan adaptadores/repositorios NestJS directamente; una sustitución completa del proveedor debe seguir aislándose ahí antes de afirmar que toda la aplicación es independiente de TypeORM.

## Identidad, autorización y datos

- Registro recibe email, tipo/número de documento y contraseña; el servidor asigna `user` y emite JWT.
- Tipos admitidos: `CC`, `TI`, `RC`, `CE`, `PA`, `PPT`.
- La contraseña es alfanumérica, mínimo ocho caracteres y con al menos una letra y un número; se almacena como hash.
- El token contiene identificador, correo y rol. Para cada petición autenticada, la estrategia consulta el rol vigente; revocar un rol surte efecto sin esperar la expiración del JWT.
- `admin`: CRUD administrativo de inventario/categorías, usuarios y préstamos.
- `user`: consulta inventario y sus solicitudes. `POST /loans` crea `pending`; el stock solo se reserva al aprobar.
- Los listados de usuarios usan proyecciones sin `password_hash`; la consulta de préstamos del usuario se restringe por su documento.
- Cambios de estado y stock se ejecutan dentro de transacciones; la actualización condicional impide reservar más stock del disponible.

## Mensajería y disponibilidad

RabbitMQ publica eventos de inventario y préstamos como integración opcional. Si el broker no está configurado o está apagado, las escrituras autoritativas siguen en SQL y se registra la degradación. Los eventos no sustituyen transacciones de stock ni se deben considerar una fuente de verdad.

`GET /health` es un liveness check HTTP simple; no garantiza que la base de datos o RabbitMQ estén listos. Para despliegues reales, agregar un readiness check específico si se requiere que el balanceador retire instancias degradadas.

## Pruebas y documentación

Los contratos de auth/RBAC, privacidad y solicitud/aprobación tienen pruebas e2e Vitest sobre un esquema MySQL dedicado `tic_inventory_test`; vacían las tablas entre casos. No configures ese nombre para la base de datos de desarrollo o producción. Las simulaciones de `evaluation/python_simulations/` validan estructura/contratos estáticos y no reemplazan las pruebas HTTP.

Los comandos de instalación, operación, pruebas y generación de diagramas están documentados en [README frontend](../frontend/README.md). El HTML C4 se genera con `python evaluation/generate_c4.py`.
