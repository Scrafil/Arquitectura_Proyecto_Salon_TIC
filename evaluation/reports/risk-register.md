# Registro de riesgos arquitectónicos

| ID | Riesgo | Probabilidad | Impacto | Mitigación | Responsable | Estado |
|---|---|---|---|---|---|---|
| R-01 | Acoplamiento al proveedor de identidad o persistencia | Media | Alto | Aislar proveedores con puertos/adaptadores NestJS y pruebas de contrato. | Backend | Abierto |
| R-02 | Escalación de privilegios | Media | Crítico | Asignar user en servidor, bootstrap administrativo controlado y pruebas e2e de RBAC. | Backend | Mitigación implementada; validar en CI |
| R-03 | Exposición de datos entre usuarios | Media | Crítico | Filtrar por identidad autenticada, DTOs públicos sin credenciales y pruebas de aislamiento. | Backend | Mitigación implementada; validar en CI |
| R-04 | Stock inconsistente con operaciones concurrentes | Media | Alto | Actualizar stock condicionalmente dentro de transacción y probar aprobación concurrente. | Backend | En seguimiento |
| R-05 | Dependencia externa no disponible | Media | Alto | Health/readiness, timeouts e idempotencia; no perder consistencia al degradar mensajería. | Arquitectura | Abierto |
| R-06 | Carga de registro supera el umbral ATAM | Media | Alto | Usar bcrypt nativo asíncrono, consultas de unicidad en una ida a MySQL, pools dimensionados y medir p95/p99 con el runner ATAM sobre MySQL. | QA / Backend | Pendiente de medición MySQL |
