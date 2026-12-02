"""Mide el escenario ATAM de 100 registros JWT concurrentes contra la API."""

import argparse
import concurrent.futures
import csv
import json
import math
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parent
DEFAULT_OUTPUT_DIR = ROOT / "reports" / "atam"


def register_one(base_url: str, index: int, timeout: float) -> dict:
    unique_id = uuid.uuid4().hex
    payload = {
        "email": f"atam-{unique_id}@example.test",
        "document_type": "CC",
        "document_number": f"ATAM{unique_id[:20]}",
        "password": "AtamTest123",
    }
    request = urllib.request.Request(
        f"{base_url.rstrip('/')}/auth/register",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    started = time.perf_counter()
    status_code = None
    error = ""
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            status_code = response.status
            response.read()
    except urllib.error.HTTPError as response:
        status_code = response.code
        error = f"HTTP {response.code}"
        response.read()
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        error = type(exc).__name__
    elapsed_ms = (time.perf_counter() - started) * 1000
    return {
        "index": index,
        "scenario": "auth_register",
        "success": status_code == 201,
        "duration_ms": round(elapsed_ms, 3),
        "status_code": status_code or "",
        "error": error,
    }


def percentile(values: list[float], percentile_value: float) -> float:
    ordered = sorted(values)
    if not ordered:
        return 0.0
    position = max(0, math.ceil(percentile_value * len(ordered)) - 1)
    return ordered[position]


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Ejecuta registros concurrentes para el umbral ATAM de autenticación."
    )
    parser.add_argument("--base-url", default="http://localhost:3000")
    parser.add_argument("--scenario", choices=["auth-register"], default="auth-register")
    parser.add_argument("--requests", type=int, default=100)
    parser.add_argument("--concurrency", type=int, default=100)
    parser.add_argument("--threshold-ms", type=float, default=500)
    parser.add_argument("--timeout-seconds", type=float, default=20)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    args = parser.parse_args()

    if args.requests < 1 or args.concurrency < 1 or args.threshold_ms <= 0:
        parser.error("requests/concurrency deben ser positivos y threshold-ms mayor a cero")

    args.output_dir.mkdir(parents=True, exist_ok=True)
    started_at = datetime.now(timezone.utc).isoformat()
    with concurrent.futures.ThreadPoolExecutor(
        max_workers=min(args.concurrency, args.requests)
    ) as executor:
        futures = [
            executor.submit(register_one, args.base_url, index + 1, args.timeout_seconds)
            for index in range(args.requests)
        ]
        results = [future.result() for future in concurrent.futures.as_completed(futures)]
    results.sort(key=lambda result: result["index"])

    csv_path = args.output_dir / "raw_results.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as output_file:
        writer = csv.DictWriter(
            output_file,
            fieldnames=["index", "scenario", "success", "duration_ms", "status_code", "error"],
        )
        writer.writeheader()
        writer.writerows(results)

    latencies = [result["duration_ms"] for result in results]
    successful = [result for result in results if result["success"]]
    under_threshold = [
        result for result in successful if result["duration_ms"] < args.threshold_ms
    ]
    summary = {
        "scenario": args.scenario,
        "base_url": args.base_url,
        "started_at": started_at,
        "requests": args.requests,
        "concurrency": min(args.concurrency, args.requests),
        "threshold_ms": args.threshold_ms,
        "successful": len(successful),
        "failed": len(results) - len(successful),
        "successful_under_threshold": len(under_threshold),
        "success_rate_percent": round(len(successful) / len(results) * 100, 2),
        "under_threshold_percent_of_successful": round(
            len(under_threshold) / len(successful) * 100, 2
        )
        if successful
        else 0,
        "latency_ms": {
            "average": round(sum(latencies) / len(latencies), 3) if latencies else 0,
            "p50": round(percentile(latencies, 0.50), 3),
            "p95": round(percentile(latencies, 0.95), 3),
            "p99": round(percentile(latencies, 0.99), 3),
            "max": round(max(latencies), 3) if latencies else 0,
        },
        "csv": str(csv_path),
    }
    json_path = args.output_dir / "summary.json"
    json_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    print(json.dumps(summary, indent=2))
    print(f"CSV: {csv_path}")
    print(f"Resumen: {json_path}")
    return 0 if len(successful) == args.requests and len(under_threshold) == args.requests else 1


if __name__ == "__main__":
    raise SystemExit(main())
