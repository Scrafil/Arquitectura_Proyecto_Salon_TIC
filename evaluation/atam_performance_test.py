"""Mide el escenario ATAM de 100 registros JWT concurrentes contra la API."""

import argparse
import concurrent.futures
import csv
import html
import json
import math
import sys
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


def generate_visual_report(results: list[dict], summary: dict, output_dir: Path) -> tuple[Path, Path]:
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    chart_path = output_dir / "atam_auth_register_latency.png"
    x_values = [result["index"] for result in results]
    y_values = [result["duration_ms"] for result in results]
    colors = [
        "#15803d"
        if result["success"] and result["duration_ms"] < summary["threshold_ms"]
        else "#dc2626"
        for result in results
    ]

    figure, axis = plt.subplots(figsize=(12, 6))
    axis.scatter(x_values, y_values, c=colors, s=28, alpha=0.8, label="Petición")
    axis.plot(x_values, y_values, color="#2563eb", alpha=0.25, linewidth=1)
    axis.axhline(
        y=summary["threshold_ms"],
        color="#dc2626",
        linestyle="--",
        linewidth=2,
        label=f"Umbral {summary['threshold_ms']:g} ms",
    )
    axis.set(
        title="ATAM — Latencia de registro concurrente",
        xlabel="Solicitud",
        ylabel="Latencia extremo a extremo (ms)",
    )
    axis.grid(True, alpha=0.25)
    axis.legend()
    figure.tight_layout()
    figure.savefig(chart_path, dpi=170)
    plt.close(figure)

    html_path = output_dir / "atam_auth_register_report.html"
    result_label = (
        "CUMPLE"
        if summary["successful_under_threshold"] == summary["requests"]
        and summary["failed"] == 0
        else "NO CUMPLE"
    )
    metric_rows = "".join(
        f"<tr><th>{html.escape(label)}</th><td>{value} ms</td></tr>"
        for label, value in (
            ("Promedio", summary["latency_ms"]["average"]),
            ("p50", summary["latency_ms"]["p50"]),
            ("p95", summary["latency_ms"]["p95"]),
            ("p99", summary["latency_ms"]["p99"]),
            ("Máximo", summary["latency_ms"]["max"]),
        )
    )
    report = f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>ATAM — Rendimiento de autenticación</title>
<style>
body{{font:16px system-ui,sans-serif;background:#0f172a;color:#e2e8f0;margin:0;padding:2rem}}
main{{max-width:1100px;margin:auto}}section,header{{background:#1e293b;padding:1.5rem;border-radius:14px;margin-bottom:1rem}}
img{{width:100%;height:auto;background:#fff;border-radius:8px}}table{{border-collapse:collapse;width:100%}}
th,td{{padding:.7rem;text-align:left;border-bottom:1px solid #475569}}
.verdict{{font-size:1.4rem;font-weight:800;color:{'#4ade80' if result_label == 'CUMPLE' else '#f87171'}}}
a{{color:#93c5fd}}
</style></head><body><main>
<header><h1>ATAM — Rendimiento de autenticación</h1>
<p>Escenario: {html.escape(summary['scenario'])} · {summary['requests']} peticiones · concurrencia {summary['concurrency']}</p>
<p class="verdict">{result_label}: {summary['successful_under_threshold']} / {summary['requests']} peticiones exitosas bajo {summary['threshold_ms']} ms</p></header>
<section><h2>Latencia por solicitud</h2><img src="{html.escape(chart_path.name)}" alt="Latencia por solicitud frente al umbral"></section>
<section><h2>Estadísticas</h2><table>{metric_rows}</table>
<p>Éxitos: {summary['successful']} · Fallos: {summary['failed']} · Bajo umbral: {summary['successful_under_threshold']}</p>
<p>Datos crudos: <a href="raw_results.csv">CSV</a> · <a href="summary.json">JSON</a></p></section>
</main></body></html>"""
    html_path.write_text(report, encoding="utf-8")
    return chart_path, html_path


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
    try:
        chart_path, html_path = generate_visual_report(
            results, summary, args.output_dir
        )
    except ImportError as error:
        print(
            "Falta matplotlib. Instálalo con `python -m pip install -r requirements.txt`.",
            file=sys.stderr,
        )
        return 2
    summary["chart"] = str(chart_path)
    summary["html_report"] = str(html_path)
    json_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    print(json.dumps(summary, indent=2))
    print(f"CSV: {csv_path}")
    print(f"Resumen: {json_path}")
    print(f"Gráfica X/Y: {chart_path}")
    print(f"Informe HTML: {html_path}")
    return 0 if len(successful) == args.requests and len(under_threshold) == args.requests else 1


if __name__ == "__main__":
    raise SystemExit(main())
