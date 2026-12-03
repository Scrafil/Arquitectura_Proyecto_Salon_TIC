"""Ejecuta specs Python y genera resultados de consola, CSV, JSON, PNG y HTML."""

import argparse
import csv
import html
import json
import os
import sys
import time
import unittest
from datetime import datetime, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parent
REPORT_DIR = ROOT / "reports" / "specs"
sys.path.insert(0, str(ROOT))


class ReportingResult(unittest.TextTestResult):
    def __init__(self, stream, descriptions, verbosity):
        super().__init__(stream, descriptions, verbosity)
        self.records = []
        self.started_at = {}

    def startTest(self, test):
        self.started_at[test.id()] = time.perf_counter()
        super().startTest(test)

    def _record(self, test, status, details=""):
        self.records.append(
            {
                "name": test.id(),
                "status": status,
                "duration_seconds": round(
                    time.perf_counter() - self.started_at.get(test.id(), time.perf_counter()),
                    4,
                ),
                "details": details.strip(),
            }
        )

    def addSuccess(self, test):
        self._record(test, "PASS")
        super().addSuccess(test)

    def addFailure(self, test, err):
        self._record(test, "FAIL", self._exc_info_to_string(err, test))
        super().addFailure(test, err)

    def addError(self, test, err):
        self._record(test, "ERROR", self._exc_info_to_string(err, test))
        super().addError(test, err)

    def addSkip(self, test, reason):
        self._record(test, "SKIP", reason)
        super().addSkip(test, reason)


def build_suite(name):
    loader = unittest.TestLoader()
    modules = {
        "architecture": ["specs.test_architecture"],
        "api": ["specs.test_api_acceptance"],
        "all": ["specs.test_architecture", "specs.test_api_acceptance"],
    }[name]
    suite = unittest.TestSuite()
    for module in modules:
        suite.addTests(loader.loadTestsFromName(module))
    return suite


def write_artifacts(records, result, suite_name):
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    passed = sum(record["status"] == "PASS" for record in records)
    failed = sum(record["status"] == "FAIL" for record in records)
    errors = sum(record["status"] == "ERROR" for record in records)
    skipped = sum(record["status"] == "SKIP" for record in records)
    summary = {
        "suite": suite_name,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "total": result.testsRun,
        "passed": passed,
        "failed": failed,
        "errors": errors,
        "skipped": skipped,
        "duration_seconds": round(sum(item["duration_seconds"] for item in records), 4),
        "success": result.wasSuccessful(),
        "cases": records,
    }

    json_path = REPORT_DIR / "spec_results.json"
    json_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    csv_path = REPORT_DIR / "spec_results.csv"
    with csv_path.open("w", newline="", encoding="utf-8-sig") as file:
        writer = csv.DictWriter(
            file,
            fieldnames=["name", "status", "duration_seconds", "details"],
        )
        writer.writeheader()
        writer.writerows(records)

    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    figure_height = max(3.5, len(records) * 0.42)
    figure, axis = plt.subplots(figsize=(12, figure_height))
    colors = {"PASS": "#15803d", "FAIL": "#dc2626", "ERROR": "#7f1d1d", "SKIP": "#d97706"}
    y_positions = list(range(len(records)))
    values = [1 if item["status"] == "PASS" else 0 for item in records]
    bar_colors = [colors[item["status"]] for item in records]
    axis.barh(y_positions, values, color=bar_colors, height=0.7)
    axis.set_yticks(y_positions)
    axis.set_yticklabels([item["name"].split(".")[-1] for item in records], fontsize=8)
    axis.invert_yaxis()
    axis.set_xlim(0, 1.18)
    axis.set_xticks([])
    axis.set_title(
        f"Specs {suite_name.upper()} — {passed} PASS / {failed} FAIL / {errors} ERROR"
    )
    for position, item in zip(y_positions, records):
        axis.text(
            1.02,
            position,
            f"{item['status']}  {item['duration_seconds']:.3f}s",
            va="center",
            fontsize=8,
        )
    axis.spines[["top", "right", "bottom", "left"]].set_visible(False)
    figure.tight_layout()
    image_path = REPORT_DIR / "spec_results.png"
    figure.savefig(image_path, dpi=160, bbox_inches="tight")
    plt.close(figure)

    table_rows = "".join(
        "<tr>"
        f"<td>{html.escape(item['name'])}</td>"
        f"<td class=\"{item['status'].lower()}\">{item['status']}</td>"
        f"<td>{item['duration_seconds']:.4f}s</td>"
        f"<td><pre>{html.escape(item['details'])}</pre></td>"
        "</tr>"
        for item in records
    )
    report_html = f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Reporte de specs — Salón TIC</title>
<style>
body{{font:15px system-ui,sans-serif;background:#f1f5f9;color:#0f172a;margin:0;padding:2rem}}
main{{max-width:1200px;margin:auto}}header,section{{background:#fff;border-radius:14px;padding:1.4rem;margin-bottom:1rem;box-shadow:0 4px 18px #0f172a12}}
.stats{{display:flex;gap:.75rem;flex-wrap:wrap}}.stats b{{padding:.7rem 1rem;border-radius:9px;background:#e2e8f0}}
img{{max-width:100%;height:auto}}table{{border-collapse:collapse;width:100%;background:#fff}}th,td{{padding:.75rem;text-align:left;border-bottom:1px solid #e2e8f0;vertical-align:top}}
.pass{{color:#15803d;font-weight:700}}.fail,.error{{color:#dc2626;font-weight:700}}.skip{{color:#d97706;font-weight:700}}
pre{{white-space:pre-wrap;max-width:520px;max-height:240px;overflow:auto}}
</style></head><body><main>
<header><h1>Reporte de especificaciones — Salón TIC</h1>
<p>Suite: <strong>{html.escape(suite_name)}</strong> · Generado: {html.escape(summary['generated_at'])}</p>
<div class="stats"><b>Total: {summary['total']}</b><b>PASS: {passed}</b><b>FAIL: {failed}</b><b>ERROR: {errors}</b><b>SKIP: {skipped}</b>
<b>Veredicto: {'APROBADO' if summary['success'] else 'REVISAR'}</b></div></header>
<section><h2>Vista gráfica por caso</h2><a href="spec_results.png"><img src="spec_results.png" alt="Gráfica de resultados de specs"></a>
<p>Datos completos: <a href="spec_results.json">JSON</a> · <a href="spec_results.csv">CSV</a></p></section>
<section><h2>Detalle de ejecución</h2><table><thead><tr><th>Spec</th><th>Estado</th><th>Duración</th><th>Detalle</th></tr></thead>
<tbody>{table_rows}</tbody></table></section></main></body></html>"""
    html_path = REPORT_DIR / "spec_report.html"
    html_path.write_text(report_html, encoding="utf-8")

    print(f"\nJSON: {json_path}")
    print(f"CSV: {csv_path}")
    print(f"PNG: {image_path}")
    print(f"HTML: {html_path}")
    print(f"RESULTADO: {passed}/{result.testsRun} PASS, {failed} FAIL, {errors} ERROR")
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--suite",
        choices=("architecture", "api", "all"),
        default="architecture",
    )
    parser.add_argument("--base-url", default="http://127.0.0.1:3000")
    parser.add_argument(
        "--confirm-test-db",
        help="Confirmar explícitamente que la API está conectada a tic_inventory_test",
    )
    args = parser.parse_args()

    if args.suite in ("api", "all"):
        if args.confirm_test_db != "tic_inventory_test":
            parser.error(
                "La suite API solo se ejecuta con --confirm-test-db tic_inventory_test"
            )
        os.environ["ATAM_TEST_DB_CONFIRMED"] = args.confirm_test_db
        os.environ["ATAM_API_BASE_URL"] = args.base_url

    suite = build_suite(args.suite)
    runner = unittest.TextTestRunner(verbosity=2, resultclass=ReportingResult)
    result = runner.run(suite)
    summary = write_artifacts(result.records, result, args.suite)
    return 0 if summary["success"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
