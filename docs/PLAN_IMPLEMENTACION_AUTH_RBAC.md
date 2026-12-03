# Plan de implementación: autenticación, RBAC y evaluación arquitectónica

**Proyecto:** Gestor de inventario y préstamos del Salón TIC  
**Backend:** NestJS / TypeScript  
**Frontend:** React / TypeScript / Vite  
**Estado:** Autenticación/RBAC y persistencia MySQL/MariaDB implementadas. Las specs vigentes son Python y se describen en [Plan de evaluación Python y ATAM](PLAN_EVALUACION_PYTHON_ATAM.md); la suite HTTP fue validada contra el esquema aislado. La medición ATAM documentada tuvo 100/100 registros exitosos, pero no cumplió el umbral de 500 ms. Siguen pendientes optimizar rendimiento sin debilitar el hash, probar conectividad desde otro PC y completar el aislamiento de infraestructura de otros servicios.

## 1. Propósito y alcance

Este plan reúne los requisitos funcionales y de evaluación para evolucionar el sistema existente. Incluye registro e inicio de sesión con JWT, permisos por rol, gestión segura de inventario y préstamos, arquitectura hexagonal compatible con MVC, pruebas ejecutables, especificaciones de comportamiento y herramientas de evaluación ATAM, métricas, deuda técnica, riesgos y diagramas C4.

No se debe interpretar como evidencia de que todos los requisitos ya estén implementados. Los entregables existentes se reutilizarán cuando cumplan los criterios descritos aquí.

## 2. Diagnóstico de partida

El repositorio ya contiene un backend NestJS, un frontend React y scripts de evaluación. En particular:

- `src/auth/` incluye endpoints de registro, login y usuario autenticado, emisión/validación JWT y bootstrap del administrador.
- El contrato implementado solicita correo, tipo/número de documento y contraseña alfanumérica de 8+ caracteres; el servidor asigna el rol inicial `user`.
- El servicio de autenticación depende del repositorio TypeORM. La aplicación debe usar MySQL/MariaDB exclusivamente; las entidades TypeORM son los modelos MVC de persistencia.
- `evaluation/atam_performance_test.py` mide registros concurrentes, exporta CSV/JSON y genera PNG/HTML; solo la medición HTTP acredita el umbral de rendimiento.
- Las specs actuales están en `evaluation/specs/` y se ejecutan con `evaluation/run_specs.py`; no confundir verificaciones estáticas de arquitectura con pruebas HTTP del runtime.

**Decisión de arquitectura:** MySQL/MariaDB es el único motor de persistencia. El esquema se define mediante modelos TypeORM y los repositorios encapsulan consultas; el frontend consume únicamente los contratos HTTP de NestJS.

## 3. Requisitos funcionales y reglas de negocio

### 3.1 Registro, inicio de sesión y sesión

- `POST /auth/register`: recibir únicamente correo electrónico, tipo de documento, número de documento y contraseña. No aceptar `role` del cliente.
- `POST /auth/login`: autenticar por correo y contraseña. Emitir una respuesta con `access_token` JWT y perfil público mínimo.
- `GET /auth/me`: devolver el perfil del usuario autenticado, sin contraseña, hash, sal u otros datos internos.
- Normalizar correo y validar unicidad tanto de correo como de la combinación tipo/número de documento.
- Exigir contraseña alfanumérica de al menos 8 caracteres (al menos una letra y un número). Guardar solo un hash con algoritmo apropiado; nunca registrar ni devolver credenciales.
- Configurar secreto/llaves y expiración JWT mediante variables de entorno; no usar secretos de desarrollo como fallback en producción. La estrategia JWT debe validar expiración y construir un principal tipado con id y rol.
- Devolver errores de validación explícitos. Evitar revelar si un correo existe durante el login; aplicar límites de intentos y no registrar contraseñas ni tokens.

**Tipos de documento admitidos para personas:** cédula de ciudadanía (`CC`), tarjeta de identidad (`TI`), registro civil (`RC`), cédula de extranjería (`CE`), pasaporte (`PA`) y Permiso por Protección Temporal (`PPT`). Mantenerlos como enum/catálogo validado en backend, con el mismo catálogo expuesto al frontend. No inferir que `NIT` corresponde al registro de una persona natural. Confirmar con la institución si requiere admitir otros documentos migratorios o reemplazar alguno antes de congelar el contrato.

### 3.2 Roles y permisos (RBAC)

Roles iniciales: `admin` y `user`. El registro público siempre crea `user`. El primer administrador se provisiona mediante un mecanismo seguro de bootstrap/seed; los roles posteriores solo los puede asignar o cambiar un administrador.

| Capacidad | Usuario (`user`) | Administrador (`admin`) |
|---|---:|---:|
| Registrarse, iniciar sesión y ver su propio perfil | Sí | Sí |
| Consultar inventario, stock y disponibilidad | Sí | Sí |
| Solicitar un préstamo propio | Sí; queda pendiente de aprobación | Sí |
| Consultar sus solicitudes/préstamos | Sí | Sí |
| Aprobar/rechazar solicitudes y registrar préstamos para usuarios | No | Sí |
| Crear/editar/desactivar ítems y ajustar disponibilidad | No | Sí |
| Crear/editar categorías | No | Sí |
| Listar usuarios y asignar roles | No | Sí |

Aplicar autorización en el backend con guards/decoradores RBAC por endpoint; ocultar acciones en el frontend mejora la experiencia, pero no sustituye la autorización del servidor. Asegurar que un usuario no pueda leer ni modificar solicitudes o datos de otra persona.

### 3.3 Inventario, categorías y préstamos

- El administrador crea y mantiene categorías e ítems, incluyendo estado activo/inactivo, cantidad total y cantidad disponible.
- Los usuarios ven solo la información de inventario autorizada y pueden solicitar un ítem con unidades disponibles.
- La solicitud crea un préstamo en estado `pending`; no descuenta unidades hasta que un administrador aprueba. Definir aprobación/rechazo y sus transiciones de estado de forma transaccional.
- Al aprobar, reservar/descontar stock atómicamente para impedir sobreasignación en solicitudes concurrentes. Al rechazar, cancelar o registrar devolución, actualizar el stock una sola vez.
- El administrador puede iniciar un préstamo para un usuario con las mismas reglas de stock. Las acciones críticas deben guardar usuario actor, marcas de tiempo y resultado.
- Mantener endpoints de lectura/escritura separados en la matriz RBAC; validar ids, cantidades y transiciones en DTOs y servicios de aplicación.

## 4. Arquitectura objetivo y organización

Usar MVC: controladores HTTP, servicios de negocio y modelos TypeORM en `src/entities/`, con repositorios de persistencia en `src/repositories/`. Mantener separación hexagonal en autenticación y desacoplar los demás servicios de consultas SQL conforme se refactoricen. La persistencia se ejecuta exclusivamente sobre MySQL/MariaDB.

```text
backend/NestJs-SupaBase/src/
├── auth/                         # Controladores, DTOs, guards y casos de uso de auth
├── application/                  # Casos de uso: registrar, solicitar, aprobar, etc.
├── domain/                       # Entidades, reglas, enums y puertos/interfaces
├── infrastructure/
│   ├── persistence/              # Modelos TypeORM y adaptadores MySQL
│   ├── identity/                 # Adaptador del proveedor de identidad/JWT
│   └── messaging/                # Adaptador RabbitMQ u otro transporte
├── modules/                      # Módulos NestJS y composición de dependencias
├── controllers/                  # Adaptadores HTTP de inventario/préstamos/usuarios
├── dtos/                         # Contratos y validación HTTP
└── common/                       # Guards, filtros, logging y utilidades compartidas
```

La estructura anterior es una dirección de refactor incremental, no una migración masiva obligatoria: reutilizar módulos existentes y mover código cuando se trabaje en cada funcionalidad. Evitar duplicar `controllers/`, `services/` y `repositories/` con nombres alternativos sin una responsabilidad definida. Los módulos de dominio deben tener pruebas contra puertos; las pruebas de adaptadores deben validar sus detalles de persistencia.

### Contratos HTTP iniciales

| Método y ruta | Acceso | Comportamiento |
|---|---|---|
| `POST /auth/register` | Público | Crea usuario `user` y entrega token/perfil, según política de sesión acordada |
| `POST /auth/login` | Público | Valida credenciales y entrega JWT/perfil |
| `GET /auth/me` | Autenticado | Devuelve perfil seguro de la sesión |
| `GET /inventory`, `GET /inventory/available` | Autenticado | Consulta inventario/stock visible |
| `POST /loans` | `user`, `admin` | Usuario crea solicitud pendiente; admin registra préstamo según política |
| `PATCH /loans/:id/approve`, `PATCH /loans/:id/reject` | `admin` | Resuelve solicitud y ajusta stock transaccionalmente |
| `GET /loans/me` | `user` | Devuelve únicamente solicitudes/préstamos propios |
| CRUD `/inventory`, `/categories`, `/users` | `admin` | Gestión administrativa; nunca exponer credenciales |

Documentar las respuestas, códigos HTTP (401/403/404/409/422) y estados de préstamo en OpenAPI. Confirmar el comportamiento de auto-login tras registro antes de congelar contrato: el requisito pide token JWT, así que la propuesta es devolver token en registro y login.

## 5. Fases de implementación

### Fase 0 — Aclarar y fijar contratos

1. Verificar proveedor y configuración reales de datos/identidad, esquema actual, endpoints y estado del frontend.
2. Acordar tipos de documento permitidos y si registro exitoso inicia sesión automáticamente.
3. Definir enum de roles y estados de préstamo, política del primer administrador y lista exacta de endpoints.
4. Publicar contratos OpenAPI/versionados antes de conectar los nuevos formularios.

**Salida:** decisiones registradas; sin credenciales/secretos de prueba compartidos; contrato API aprobado.

### Fase 1 — Identidad, autorización y privacidad

1. Adaptar DTOs y persistencia para email, tipo/número de documento, hash y rol protegido.
2. Implementar registro/login JWT, validaciones, errores uniformes y configuración segura.
3. Añadir guard de autenticación y guard/decorador RBAC, proteger rutas y aprovisionar administrador de forma controlada.
4. Crear specs Python estructurales y HTTP para registro, login, claims, roles, aislamiento y ausencia de credenciales en las respuestas.

**Salida:** endpoints satisfacen el contrato; todas las rutas privadas tienen pruebas de 401/403 y acceso permitido.

### Fase 2 — Solicitudes y administración de préstamos

1. Incorporar el estado `pending` y los casos de uso solicitar, aprobar, rechazar y devolver.
2. Aplicar transacciones/actualizaciones atómicas para evitar stock negativo y dobles aprobaciones/devoluciones.
3. Añadir endpoints administrativos, filtros/paginación de usuarios y préstamos, y consulta propia para `user`.
4. Actualizar frontend: formularios de login/registro, rutas protegidas, control de acciones por rol y pantallas de solicitudes pendientes.

**Salida:** matriz RBAC probada en API; UI refleja permisos pero toda restricción se verifica también en backend.

### Fase 3 — Puertos, adaptadores y continuidad

1. Extraer puertos de persistencia e identidad; implementar adaptador seleccionado y pruebas de contrato.
2. Mantener el cliente React conectado solo a la API HTTP documentada; no importar SDK de persistencia/identidad del backend en la UI.
3. Definir fallover solo para dependencias opcionales. Si RabbitMQ no está disponible, los flujos críticos deben seguir siendo correctos y reportar degradación; no confirmar una operación que requiera trabajo asíncrono que se perdió.
4. Definir health/readiness endpoints y prueba desde otra máquina de la misma red: bind explícito, URL accesible, CORS acotado y firewall; nunca exponer servicios ni secretos innecesariamente.

**Salida:** sustituir el adaptador de persistencia/identidad no cambia dominio ni frontend; prueba controlada de servicio opcional detenido; prueba de conectividad remota documentada.

### Fase 4 — Especificaciones ejecutables y evaluación

1. Crear specs de comportamiento para autenticación, RBAC, inventario, solicitudes, aprobación, devolución y errores.
2. Ejecutar unitarias, integración y e2e con base aislada y datos de prueba deterministas; comprobar limpieza de usuarios y datos entre casos.
3. Completar ATAM de rendimiento, métricas/gráficas, deuda técnica y registro de riesgos mediante comandos reproducibles.
4. Generar y revisar documentación C4, árbol de utilidad y reportes. No reportar una evaluación simulada como resultado de carga real.

**Salida:** comandos documentados reproducibles y artefactos generados con fecha, configuración y resultado de umbrales.

### 5.1 Estado verificado de implementación

| Fase | Estado | Evidencia y límites |
|---|---|---|
| 0 — Contratos | Completa | MySQL/MariaDB definido como único motor; entidades TypeORM son modelos MVC. Registro emite token y usa documentos colombianos permitidos. |
| 1 — Identidad/RBAC | Completa | Registro/login, JWT, roles y gestión administrativa implementados. Build y suite de aceptación HTTP ejecutada en el esquema MySQL aislado. |
| 2 — Préstamos/UI | Completa | Solicitud pendiente, aprobación/rechazo/devolución, stock transaccional, aislamiento por usuario y pantallas por rol implementados; build frontend pasó. |
| 3 — Puertos/continuidad | Parcial | Puerto de repositorio aplicado a identidad; RabbitMQ puede desactivarse y la suite HTTP funciona sin broker. Otros servicios aún dependen directamente de TypeORM; no se ha probado migración a otro proveedor ni conexión real desde otro PC. `/health` es liveness, no readiness. |
| 4 — Specs/evaluación | Parcial | Las cinco simulaciones estructurales pasan y se generaron CSV, JSON y gráfica desde MariaDB 10.4.32. La carga real tuvo 100/100 respuestas exitosas, promedio 856.293 ms, p50 725.530 ms, p95 1390.056 ms, máximo 1398.868 ms y 0/100 éxitos bajo 500 ms; el objetivo de rendimiento no está aprobado. |

El build NestJS usa compilación TypeScript directa. Los scripts de inicio fijan `UV_THREADPOOL_SIZE=128` antes de lanzar Node; TypeORM usa un pool SQL de hasta 64 conexiones y migraciones explícitas sin `synchronize`. El entorno virtual Python está en `evaluation/.venv`. La conexión local y el e2e MySQL ya se validaron; el umbral ATAM real aún falla en este equipo.

## 6. Seguridad y pruebas anti-fuga de datos

Incluir casos ejecutables que fallen ante estas regresiones:

- Un usuario no autenticado no accede a endpoints privados (`401`); un usuario sin permiso no ejecuta operaciones administrativas (`403`).
- Usuario A no consulta ni altera perfil, documento, préstamo o solicitud de usuario B; el administrador sí accede según permiso.
- Respuestas de registro/login/perfil/listados no contienen password, `password_hash`, salt, secreto, refresh token ajeno ni propiedades internas.
- Registro no permite autoasignar `admin`; cambio de rol está reservado al administrador y queda auditado.
- Email/documento duplicado, documento no permitido, contraseña corta/no alfanumérica y credenciales incorrectas se rechazan.
- Aprobaciones concurrentes sobre la última unidad no producen stock negativo ni préstamos aprobados en exceso.
- Las pruebas e2e solo apuntan al esquema MySQL dedicado `tic_inventory_test`; no deben leer ni modificar el esquema de desarrollo/productivo.

Usar usuarios/IDs aleatorios, fixtures explícitos y limpieza garantizada. Las specs HTTP Python deben verificar la base aislada antes de mutar datos; nunca limpiar ni probar una base compartida.

## 7. Especificaciones de comportamiento de la aplicación

Definirlas como contratos de entrada/estado/resultado ejecutables desde Python. Cada spec debe tener nombre estable, precondiciones, acción, respuesta esperada y aserción de persistencia/efecto lateral. Las pruebas de caja negra validan el comportamiento HTTP de la aplicación desplegada; las verificaciones estructurales identifican arquitectura/configuración y no se consideran pruebas de runtime.

| Grupo de specs | Contratos mínimos |
|---|---|
| Auth | Registro válido emite JWT y crea `user`; login válido; rechazo de contraseña inválida/menor a 8/no alfanumérica; documentos válidos/inválidos; duplicados |
| Sesión/RBAC | JWT ausente, inválido o expirado; acceso por rol; rol de registro no manipulable; cambio de rol solo admin |
| Privacidad | Perfil y préstamos propios únicamente; exclusión de hash y secretos en todas las respuestas relevantes |
| Inventario/categorías | Admin CRUD; usuario solo lectura; inactivo no prestable; cantidades y categoría válidas |
| Préstamos | Usuario crea solicitud pendiente; no reduce stock antes de aprobación; admin aprueba/rechaza; disponibilidad insuficiente y transición duplicada devuelven conflicto |
| Integridad | Stock nunca negativo; devolución una sola vez; auditoría de actor/tiempo; fallos de persistencia no dejan estado parcial |
| Frontend/API | Manejo de 401/403, sesión y rutas protegidas; componentes no ofrecen operaciones prohibidas y los errores se muestran sin filtrar datos sensibles |

Las suites vigentes se ejecutan con `python run_specs.py --suite architecture`, `--suite api --confirm-test-db tic_inventory_test` o ambas con `--suite all`. El benchmark de carga es independiente y se ejecuta con `python atam_performance_test.py ...`; build y type-check de Node/TypeScript siguen siendo validaciones complementarias, no specs.

## 8. Evaluación ATAM, rendimiento y métricas

### Escenario ATAM 1.1 — Registro concurrente

- **Estímulo:** 100 solicitudes simultáneas a `POST /auth/register`, con correos y documentos únicos.
- **Entorno:** backend NestJS con configuración representativa y proveedor de persistencia objetivo conectado; medir latencia extremo a extremo desde el generador de carga.
- **Respuesta:** validar, persistir y emitir token/confirmación en cada registro válido.
- **Umbral:** cada petición completada con éxito en menos de 500 ms; reportar además tasa de éxito, p50, p95, p99, errores y throughput. Informar por separado éxitos funcionales que excedan el umbral.
- **Interpretación:** el umbral se evalúa en el ambiente declarado; no prometerlo para cualquier red, proveedor o hardware. Repetir con semilla y entorno controlados.

El runner `evaluation/atam_performance_test.py` configura URL, cantidad, concurrencia, timeout y umbral por argumentos, evita duplicados y exporta CSV/JSON/PNG/HTML. Ejecutarlo exclusivamente contra un esquema MySQL dedicado y conservar los datos crudos con los artefactos visuales.

**Medición local (2026-12-02, MariaDB 10.4.32):** 100 solicitudes concurrentes; 100 exitosas, promedio 856.293 ms, p50 725.530 ms, p95 1390.056 ms, p99 1396.506 ms, máximo 1398.868 ms; 0/100 éxitos bajo 500 ms. El resultado demuestra funcionamiento y persistencia, pero no satisface el umbral ATAM. Artefactos: `evaluation/reports/atam/raw_results.csv`, `evaluation/reports/atam_summary.json` y `evaluation/reports/atam_auth_register_latency.png`.

### Escenario ATAM 2.1 — Modificabilidad de modelos MySQL

Cambiar tablas, índices o reglas de persistencia MySQL se realiza en modelos TypeORM y repositorios NestJS; controllers y React conservan sus contratos HTTP. Verificar cambios mediante pruebas de repositorio y e2e contra MySQL.

### Generación de gráficas y umbrales

Reutilizar `evaluation/metrics/generate_charts.py`, ampliándolo para leer resultados de auth e inventario, trazar umbral y resumir p50/p95/p99, porcentaje bajo umbral, errores y carga. Debe funcionar desde terminal, guardar artefactos en `evaluation/metrics/` o `evaluation/reports/`, devolver código distinto de cero ante CSV inválido/datos faltantes y no depender de una ventana gráfica interactiva en CI.

Comandos de referencia:

```powershell
cd evaluation
.\.venv\Scripts\python.exe atam_performance_test.py --scenario auth-register --requests 100 --concurrency 100 --threshold-ms 500
.\.venv\Scripts\python.exe metrics\generate_charts.py --input reports\atam\raw_results.csv --output-dir reports
```

Los argumentos pueden adaptarse a la implementación; `--help` debe documentar parámetros, variables de entorno, requisitos y precondiciones.

## 9. Deuda técnica, riesgos y artefactos de evaluación

### Evaluación de deuda técnica

Antipatrones a detectar y gestionar:

1. **God Object:** servicios/controladores con más de 500 líneas o varias responsabilidades; registrar excepciones justificadas y complejidad por función para priorizar refactor.
2. **Duplicidad de acceso a datos:** consultas/proveedor acoplados desde controladores o casos de uso, sin centralización detrás de puertos/adaptadores.
3. **Complejidad:** reducir complejidad ciclomática en flujos críticos con DTOs/validadores/guards y funciones pequeñas; no confundir un umbral del escáner con prueba automática de calidad.

El scanner actual analiza complejidad de Python con AST; ampliarlo o complementarlo para TypeScript (tamaño, complejidad y dependencias) y hacer que produzca resumen legible y código de salida apto para CI. Ejecutarlo en pipeline para bloquear únicamente reglas acordadas y reportar deuda existente sin introducir falsos positivos silenciosos.

### Registro inicial de riesgos

| Riesgo | Probabilidad / impacto | Mitigación y evidencia |
|---|---|---|
| Cambios en el esquema MySQL impactan consultas | Media / Alto | Modelos TypeORM explícitos, repositorios, migraciones y specs Python de contrato HTTP |
| God Controller/servicio y alta complejidad | Media / Medio-alto | Separar adaptadores HTTP, casos de uso y repositorios; análisis estático en CI |
| Asignación de rol privilegiado por registro público | Media / Crítico | Rol `user` fijo en servidor; bootstrap seguro de admin; pruebas de escalación |
| Exposición de datos personales/credenciales entre usuarios | Media / Crítico | Autorización por recurso, DTOs de salida seguros y pruebas de aislamiento |
| RabbitMQ o proveedor externo no disponible | Media / Alto | Health checks, límites/timeouts, reintentos idempotentes y degradación explícita; no perder consistencia de stock |
| Registro concurrente excede 500 ms o satura proveedor | Media / Alto | Ensayo real repetible, métricas p95/p99, límites de concurrencia/cuotas y optimización guiada por resultados |
| Supuesto de disponibilidad remota inseguro | Baja / Alto | Pruebas LAN con CORS/firewall mínimos; no abrir puertos públicos ni publicar secretos |

Crear un generador CLI para convertir el registro en un reporte Markdown/HTML/JSON con identificador, descripción, probabilidad, impacto, mitigación, responsable, estado y evidencia. Los riesgos deben tener propietario y revisión; el reporte no debe afirmar controles como completados sin evidencia.

## 10. C4 y documentación a generar

Generar un HTML navegable desde terminal, manteniendo también una fuente versionable (Markdown o Mermaid). Mostrar los niveles de Contexto (C1) y Contenedores (C2) como mínimo, e incluir fronteras de confianza, protocolos y responsabilidades:

```text
[Persona usuaria / Administrador]
            │ HTTPS: SPA / JSON
            ▼
[Frontend SPA: React]
            │ HTTPS: REST + JWT Bearer
            ▼
[Backend API: NestJS]
   ├── Dominio / casos de uso / puertos
   ├── Adaptador de identidad y persistencia
   └── Adaptador de mensajería (opcional)
            │ API del proveedor / SQL / AMQP
            ▼
[MySQL/MariaDB: modelos TypeORM y repositorios NestJS]
```

La documentación y los diagramas deben reflejar MySQL como único motor configurado y distinguir RabbitMQ como dependencia opcional.

Herramientas a crear o completar, ejecutables desde terminal:

| Entregable | Ruta objetivo | Resultado |
|---|---|---|
| Runner de rendimiento | `evaluation/atam_performance_test.py` | Carga de 100 registros, CSV/JSON y veredicto ATAM |
| Gráficas | `evaluation/metrics/generate_charts.py` | PNG(s) con umbrales y resumen estadístico |
| Escáner de deuda | `evaluation/metrics/debt_scanner.py` | Informe Python/TypeScript, métricas y código de salida |
| Generador C4 | `evaluation/generate_c4.py` | HTML C1/C2 desde fuente versionada |
| Generador de riesgos | `evaluation/generate_risk_register.py` | Reporte Markdown/HTML/JSON desde catálogo mantenido |
| Specs del producto | `evaluation/specs/` y `evaluation/run_specs.py` | Contratos de arquitectura y HTTP ejecutables desde Python, con reportes |

## 11. Criterios de aceptación globales

- [x] Registro contiene solo los cuatro datos acordados; catálogo de documento validado; contraseña alfanumérica de 8+ caracteres.
- [x] Login/registro devuelven JWT según contrato; secretos y hashes nunca se exponen; token expira y rutas privadas lo validan.
- [x] RBAC se aplica en backend: `user` no administra ni accede a datos de otros; `admin` puede gestionar usuarios/roles, inventario, categorías y préstamos.
- [x] Las solicitudes de usuario requieren aprobación; stock se actualiza atómicamente y no queda negativo.
- [ ] Migrar proveedor no obliga a modificar dominio/casos de uso ni React; pruebas de contrato acreditan el aislamiento.
- [x] Pruebas de privacidad, aislamiento, autorización, integridad y flujos funcionales se ejecutan sin datos de producción.
- [ ] Ensayo con 100 registros concurrentes cumple el umbral <500 ms en el entorno documentado. La medición real existe, pero actualmente falla el umbral.
- [x] Gráficas, análisis de deuda, registro de riesgos y HTML C4 pueden generarse por CLI, con instrucciones `--help` y salidas verificables.
- [x] Los documentos describen el sistema y proveedor reales; resultados sintéticos y reales están claramente diferenciados.

## 12. Orden recomendado de ejecución

1. Completar Fase 0 y resolver proveedor/configuración y documentos.
2. Implementar Fase 1 antes de exponer CRUD administrativo a usuarios.
3. Implementar Fase 2 y probar integridad/aislamiento antes de habilitar los flujos en UI.
4. Asegurar Fase 3 incrementalmente, comenzando por los límites de proveedor y la dependencia opcional.
5. Completar Fase 4, medir y ajustar. Publicar el estado real de cada criterio de aceptación.

## 13. Comandos de referencia

Desde PowerShell, adaptar rutas y opciones a los scripts finales:

```powershell
cd evaluation
.\.venv\Scripts\python.exe run_specs.py --suite architecture
.\.venv\Scripts\python.exe run_specs.py --suite api --confirm-test-db tic_inventory_test
.\.venv\Scripts\python.exe atam_performance_test.py --help

cd ..\backend\NestJs-SupaBase
npm run build

cd ..\evaluation
python metrics\debt_scanner.py --help
python generate_c4.py --help
python generate_risk_register.py --help
```

Los resultados y gráficos de las specs se guardan en `evaluation/reports/specs/`; la carga ATAM genera reportes en `evaluation/reports/atam/`.
