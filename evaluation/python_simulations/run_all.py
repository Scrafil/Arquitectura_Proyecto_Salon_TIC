"""
Runner para ejecutar todas las simulaciones de arquitectura Python.
"""

import subprocess
import sys
from pathlib import Path

SCRIPTS = [
    "test_mvc_structure.py",
    "test_database_schema.py",
    "test_rabbitmq_simulation.py",
    "test_crud_coverage.py",
    "test_atam_scenarios.py",
]

SIMULATIONS_DIR = Path(__file__).parent


def main():
    print("=" * 70)
    print("EJECUTANDO TODAS LAS SIMULACIONES DE ARQUITECTURA")
    print("=" * 70)
    print()

    results = {}
    for script in SCRIPTS:
        print(f"--- Ejecutando: {script} ---")
        result = subprocess.run(
            [sys.executable, str(SIMULATIONS_DIR / script)],
            capture_output=True,
            text=True,
        )
        # Mostrar solo las últimas líneas (veredicto)
        output_lines = result.stdout.strip().split("\n")
        for line in output_lines[-3:]:
            if line.strip():
                print(f"  {line}")
        if result.stderr.strip():
            print(f"  STDERR: {result.stderr.strip()[:200]}")
        results[script] = result.returncode == 0
        print()

    # Resumen
    print("=" * 70)
    print("RESUMEN FINAL")
    print("=" * 70)
    all_passed = True
    for script, passed in results.items():
        status = "PASS" if passed else "FAIL"
        if not passed:
            all_passed = False
        print(f"  [{status}] {script}")

    print()
    if all_passed:
        print("[+] TODAS LAS SIMULACIONES PASARON")
    else:
        print("[!] ALGUNAS SIMULACIONES FALLARON")
    print("=" * 70)

    return 0 if all_passed else 1


if __name__ == "__main__":
    sys.exit(main())
