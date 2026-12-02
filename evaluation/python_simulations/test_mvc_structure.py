"""
Simulación de arquitectura: Validación de estructura MVC

Verifica que existan los archivos de controladores, servicios y repositorios
para los dominios USER, PERSON e IVENT (Inventario), respetando la nomenclatura
solicitada en el plan del proyecto.
"""

import os
from pathlib import Path

# Ruta base del backend
BACKEND_PATH = Path(__file__).resolve().parents[2] / "backend" / "NestJs-SupaBase" / "src"

# Estructura esperada: dominio -> {controller, service, repository}
EXPECTED_STRUCTURE = {
    "USER": {
        "controller": "controllers/user.controller.ts",
        "service": "services/user.service.ts",
        "repository": "repositories/user.repository.ts",
    },
    "PERSON": {
        "controller": "controllers/person.controller.ts",
        "service": "services/person.service.ts",
        "repository": "repositories/person.repository.ts",
    },
    "IVENT": {
        "controller": "controllers/inventory.controller.ts",
        "service": "services/inventory.service.ts",
        "repository": "repositories/inventory.repository.ts",
    },
}

# Módulos esperados
EXPECTED_MODULES = [
    "modules/user.module.ts",
    "modules/person.module.ts",
    "modules/category.module.ts",
    "modules/inventory.module.ts",
    "modules/loan.module.ts",
]

# Entidades esperadas
EXPECTED_ENTITIES = [
    "entities/user.entity.ts",
    "entities/person.entity.ts",
    "entities/category.entity.ts",
    "entities/inventory.entity.ts",
    "entities/loan.entity.ts",
]

# DTOs esperados
EXPECTED_DTOS = [
    "dtos/create-user.dto.ts",
    "dtos/create-person.dto.ts",
    "dtos/create-category.dto.ts",
    "dtos/create-inventory.dto.ts",
    "dtos/create-loan.dto.ts",
    "dtos/update-loan.dto.ts",
]

# RabbitMQ
EXPECTED_RABBITMQ = [
    "rabbitmq/rabbitmq.module.ts",
    "rabbitmq/rabbitmq.service.ts",
    "rabbitmq/consumers/loan.consumer.ts",
    "rabbitmq/consumers/inventory.consumer.ts",
]


def check_file_exists(relative_path):
    """Verifica si un archivo existe en la ruta del backend."""
    full_path = BACKEND_PATH / relative_path
    return full_path.exists(), str(full_path)


def run_mvc_validation():
    print("=" * 70)
    print("SIMULACIÓN DE ARQUITECTURA: VALIDACIÓN ESTRUCTURA MVC")
    print("=" * 70)
    print(f"Ruta del backend: {BACKEND_PATH}\n")

    all_passed = True

    # 1. Validar controladores, servicios y repositorios por dominio
    for domain, files in EXPECTED_STRUCTURE.items():
        print(f"--- Dominio: {domain} ---")
        domain_ok = True
        for layer, rel_path in files.items():
            exists, path = check_file_exists(rel_path)
            status = "OK" if exists else "FALTA"
            if not exists:
                domain_ok = False
                all_passed = False
            print(f"  [{status}] {layer}: {rel_path}")
        print()

    # 2. Validar módulos
    print("--- Módulos NestJS ---")
    for mod in EXPECTED_MODULES:
        exists, path = check_file_exists(mod)
        status = "OK" if exists else "FALTA"
        if not exists:
            all_passed = False
        print(f"  [{status}] {mod}")
    print()

    # 3. Validar entidades
    print("--- Entidades SQL (TypeORM) ---")
    for ent in EXPECTED_ENTITIES:
        exists, path = check_file_exists(ent)
        status = "OK" if exists else "FALTA"
        if not exists:
            all_passed = False
        print(f"  [{status}] {ent}")
    print()

    # 4. Validar DTOs
    print("--- DTOs ---")
    for dto in EXPECTED_DTOS:
        exists, path = check_file_exists(dto)
        status = "OK" if exists else "FALTA"
        if not exists:
            all_passed = False
        print(f"  [{status}] {dto}")
    print()

    # 5. Validar RabbitMQ
    print("--- RabbitMQ (Mensajería) ---")
    for rb in EXPECTED_RABBITMQ:
        exists, path = check_file_exists(rb)
        status = "OK" if exists else "FALTA"
        if not exists:
            all_passed = False
        print(f"  [{status}] {rb}")
    print()

    # Veredicto
    print("=" * 70)
    if all_passed:
        print("[+] VEREDICTO: Estructura MVC COMPLETA y correcta.")
    else:
        print("[!] VEREDICTO: Faltan archivos en la estructura MVC.")
    print("=" * 70)

    return all_passed


if __name__ == "__main__":
    success = run_mvc_validation()
    exit(0 if success else 1)
