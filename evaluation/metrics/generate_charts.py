"""Genera gráficas ATAM y resumen de percentiles desde el CSV del runner."""

import argparse
import csv
import json
import math
import statistics
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_INPUT = ROOT / "reports" / "atam" / "raw_results.csv"


def percentile(values: list[float], fraction: float) -> float:
    values = sorted(values)
    if not values:
        return 0.0
    return values[max(0, math.ceil(fraction * len(values)) - 1)]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT)
    parser.add_argument("--output-dir", type=Path, default=ROOT / "reports")
    parser.add_argument("--threshold-ms", type=float, default=500)
    args = parser.parse_args()

    if not args.input.is_file():
        parser.error(f"No existe el CSV de resultados: {args.input}")

    try:
        with args.input.open(newline="", encoding="utf-8") as input_file:
            rows = list(csv.DictReader(input_file))
        latencies = [
            float(row.get("duration_ms") or row.get("duration") or "")
            for row in rows
            if row.get("duration_ms") or row.get("duration")
        ]
    except (OSError, ValueError, csv.Error) as error:
        print(f"Error leyendo resultados ATAM: {error}", file=sys.stderr)
        return 2

    if not latencies:
        print("El CSV no contiene latencias válidas.", file=sys.stderr)
        return 2

    args.output_dir.mkdir(parents=True, exist_ok=True)
    successful = [
        row for row in rows if str(row.get("success", "")).lower() in {"true", "1"}
    ]
    under_threshold = sum(
        float(row.get("duration_ms") or row.get("duration") or 0) < args.threshold_ms
        for row in successful
    )
    summary = {
        "requests": len(rows),
        "successful": len(successful),
        "threshold_ms": args.threshold_ms,
        "successful_under_threshold": under_threshold,
        "average_ms": round(statistics.mean(latencies), 3),
        "p50_ms": round(percentile(latencies, 0.50), 3),
        "p95_ms": round(percentile(latencies, 0.95), 3),
        "p99_ms": round(percentile(latencies, 0.99), 3),
        "max_ms": round(max(latencies), 3),
    }
    (args.output_dir / "atam_summary.json").write_text(
        json.dumps(summary, indent=2), encoding="utf-8"
    )

    try:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except ImportError as error:
        print(
            "Falta matplotlib. Instálalo con `python -m pip install -r requirements.txt`.",
            file=sys.stderr,
        )
        return 2

    figure, axis = plt.subplots(figsize=(11, 5))
    axis.plot(range(1, len(latencies) + 1), latencies, marker=".", linewidth=1)
    axis.axhline(
        y=args.threshold_ms,
        color="red",
        linestyle="--",
        label=f"Umbral {args.threshold_ms:g} ms",
    )
    axis.set(title="ATAM — Latencia de registro", xlabel="Solicitud", ylabel="ms")
    axis.grid(True, alpha=0.25)
    axis.legend()
    figure.tight_layout()
    chart_path = args.output_dir / "atam_auth_register_latency.png"
    figure.savefig(chart_path, dpi=150)
    plt.close(figure)
    print(json.dumps(summary, indent=2))
    print(f"Gráfica: {chart_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
