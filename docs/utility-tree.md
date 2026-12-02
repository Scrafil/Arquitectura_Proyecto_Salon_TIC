# Árbol de utilidad ATAM — Gestor de Inventario TIC

Los ensayos de carga son mediciones de una instancia real configurada; las pruebas estáticas/sintéticas no demuestran latencia. La última ejecución real contra MariaDB se completó, pero no alcanzó el umbral indicado.

## Rendimiento

### Escenario 1.1 — Registro concurrente

- **Estímulo:** 100 solicitudes simultáneas `POST /auth/register`, con correos y documentos únicos.
- **Entorno:** API NestJS con persistencia conectada al proveedor/configuración evaluados.
- **Respuesta:** validar, persistir y emitir JWT para cada registro válido.
- **Umbral:** cada registro exitoso bajo 500 ms. Reportar éxito, latencia por solicitud, p50/p95/p99, máximo y throughput.
- **Comando:** `python evaluation/atam_performance_test.py --requests 100 --concurrency 100 --threshold-ms 500`.
- **Medición real (2026-12-02, MariaDB 10.4.32):** 100/100 éxitos; promedio 856.293 ms, p50 725.530 ms, p95 1390.056 ms, p99 1396.506 ms, máximo 1398.868 ms; 0/100 bajo 500 ms. Escenario ejecutado, umbral no aprobado.

### Escenario 1.2 — Inventario disponible

- **Estímulo:** solicitudes concurrentes a `GET /inventory/available`.
- **Respuesta:** solo ítems activos con `available_quantity > 0`.
- **Métrica:** HTTP 200 y latencia medida por separado; definir el umbral del ambiente antes de comparar.

### Escenario 1.3 — Stock concurrente

- **Estímulo:** solicitudes múltiples para la última unidad disponible.
- **Respuesta:** como máximo una aprobación reserva la unidad; solicitudes restantes reciben 409 y el stock no es negativo.
- **Verificación:** pruebas e2e transaccionales y runner de carga cuando se añada el escenario específico.

## Modificabilidad

### Escenario 2.1 — Modificabilidad de la persistencia MySQL

- **Estímulo:** cambiar el modelo relacional o las reglas de persistencia en MySQL.
- **Respuesta esperada:** actualizar entidades/modelos TypeORM y repositorios NestJS, manteniendo controladores y componentes React desacoplados de SQL.
- **Medida:** pruebas de contrato del repositorio y e2e contra una base MySQL dedicada.
- **Estado:** entidades TypeORM definen los modelos MVC de persistencia; autenticación usa un puerto, mientras algunos servicios conservan dependencias TypeORM directas.

## Seguridad y privacidad

### Escenario 3.1 — Aislamiento entre cuentas

- Usuario sin token recibe 401; usuario común no accede a rutas admin (403).
- Usuario A no consulta ni modifica préstamos asociados al documento de usuario B (404/no listado).
- Respuestas de auth y listado administrativo no incluyen `password_hash`.
- El cliente no puede registrarse como admin mediante el body.
- Cambio de rol aplica en la siguiente petición aunque el JWT previo siga vigente.

## Integridad

### Escenario 4.1 — Solicitud de préstamo

- Una solicitud de usuario inicia en `pending` y no cambia stock.
- Admin aprueba y la operación reserva stock transaccionalmente.
- Admin rechaza y el stock permanece intacto.
- No se permite aprobar solicitudes ya procesadas ni devolver solicitudes no activas.

## Disponibilidad

### Escenario 5.1 — Broker de eventos deshabilitado

- **Estímulo:** RabbitMQ apagado o `RABBITMQ_DISABLED=true`.
- **Respuesta esperada:** la API registra una advertencia y los flujos SQL críticos de inventario/préstamo continúan; el broker no es autoridad para el stock.
- **Límite:** `GET /health` solo prueba liveness, no readiness de base de datos/broker.

## Generación de artefactos

```powershell
python evaluation\generate_c4.py
python evaluation\generate_risk_register.py --format html
python evaluation\metrics\debt_scanner.py --format json --output evaluation\reports\debt.json
python evaluation\metrics\generate_charts.py --input evaluation\reports\atam\raw_results.csv
```

Cada artefacto conserva la configuración y evidencia. Los errores de entrada o ausencia de datos deben devolver código de salida distinto de cero; una gráfica no se genera desde resultados vacíos.
