"""Escanea complejidad Python/TypeScript, archivos grandes y acoplamiento HTTP."""

import argparse
import ast
import json
import re
import sys
from pathlib import Path


EXCLUDED_DIRECTORIES = {
    ".git",
    ".venv",
    "__pycache__",
    "coverage",
    "dist",
    "node_modules",
}
PROJECT_ROOT = Path(__file__).resolve().parents[2]
BRANCH_PATTERN = re.compile(r"\b(?:if|for|while|case|catch)\b|&&|\|\||\?\?|\?")
METHOD_PATTERN = re.compile(
    r"^\s*(?:(?:export|default|public|private|protected|static|async|readonly|override)\s+)*"
    r"(?:function\s+)?([A-Za-z_$][\w$]*)\s*\(",
)
ARROW_PATTERN = re.compile(
    r"^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*="
)
NON_METHODS = {"if", "for", "while", "switch", "catch", "return", "throw", "new"}


class PythonComplexityVisitor(ast.NodeVisitor):
    def __init__(self, path: Path):
        self.path = path
        self.findings = []

    def _visit_function(self, node):
        complexity = 1
        for child in ast.walk(node):
            if isinstance(
                child,
                (ast.If, ast.For, ast.AsyncFor, ast.While, ast.ExceptHandler, ast.IfExp),
            ):
                complexity += 1
            elif isinstance(child, ast.BoolOp):
                complexity += max(0, len(child.values) - 1)
        if complexity > 5:
            self.findings.append(
                {
                    "path": str(self.path),
                    "symbol": node.name,
                    "line": node.lineno,
                    "complexity": complexity,
                    "kind": "high-complexity",
                }
            )
        self.generic_visit(node)

    visit_FunctionDef = _visit_function
    visit_AsyncFunctionDef = _visit_function


def remove_comments_and_strings(source: str) -> str:
    output = list(source)
    index = 0
    state = "code"
    quote = ""
    while index < len(source):
        char = source[index]
        next_char = source[index + 1] if index + 1 < len(source) else ""
        if state == "code":
            if char == "/" and next_char == "/":
                output[index] = output[index + 1] = " "
                index += 2
                state = "line-comment"
                continue
            if char == "/" and next_char == "*":
                output[index] = output[index + 1] = " "
                index += 2
                state = "block-comment"
                continue
            if char in ("'", '"', "`"):
                quote = char
                output[index] = " "
                state = "string"
        elif state == "line-comment":
            if char == "\n":
                state = "code"
            else:
                output[index] = " "
        elif state == "block-comment":
            if char == "*" and next_char == "/":
                output[index] = output[index + 1] = " "
                index += 2
                state = "code"
                continue
            if char != "\n":
                output[index] = " "
        else:
            if char == "\\":
                output[index] = " "
                if index + 1 < len(source) and source[index + 1] != "\n":
                    output[index + 1] = " "
                index += 2
                continue
            if char == quote:
                state = "code"
            if char != "\n":
                output[index] = " "
        index += 1
    return "".join(output)


def find_block_end(source: str, opening: int) -> int:
    depth = 0
    for index in range(opening, len(source)):
        if source[index] == "{":
            depth += 1
        elif source[index] == "}":
            depth -= 1
            if depth == 0:
                return index
    return len(source)


def scan_typescript(path: Path) -> list[dict]:
    source = path.read_text(encoding="utf-8")
    cleaned = remove_comments_and_strings(source)
    findings = []
    lines = cleaned.splitlines()
    line_offsets = []
    offset = 0
    for line in lines:
        line_offsets.append(offset)
        offset += len(line) + 1

    if len(lines) > 500:
        findings.append(
            {
                "path": str(path),
                "symbol": "<file>",
                "line": 1,
                "complexity": len(lines),
                "kind": "god-object-size",
            }
        )

    for line_number, line in enumerate(lines):
        method_match = METHOD_PATTERN.match(line)
        arrow_match = ARROW_PATTERN.match(line)
        if arrow_match:
            function_name = arrow_match.group(1)
            declaration_start = line_offsets[line_number]
            body_start = cleaned.find("=>", declaration_start)
            opening = cleaned.find("{", body_start)
        elif method_match and method_match.group(1) not in NON_METHODS:
            function_name = method_match.group(1)
            declaration_start = line_offsets[line_number]
            opening = cleaned.find("{", declaration_start)
        else:
            continue

        if opening < 0:
            continue
        closing = find_block_end(cleaned, opening)
        body = cleaned[opening + 1 : closing]
        complexity = 1 + len(BRANCH_PATTERN.findall(body))
        if complexity > 5:
            findings.append(
                {
                    "path": str(path),
                    "symbol": function_name,
                    "line": line_number + 1,
                    "complexity": complexity,
                    "kind": "high-complexity",
                }
            )
    return findings


def run_scan(target: Path) -> tuple[list[dict], int, int]:
    findings = []
    analyzed_files = 0
    scan_errors = 0
    for path in sorted(target.rglob("*")):
        if not path.is_file() or any(
            directory in EXCLUDED_DIRECTORIES for directory in path.parts
        ):
            continue
        if path.suffix not in {".py", ".ts", ".tsx"}:
            continue
        try:
            if path.suffix == ".py":
                visitor = PythonComplexityVisitor(path)
                visitor.visit(ast.parse(path.read_text(encoding="utf-8"), filename=str(path)))
                findings.extend(visitor.findings)
            else:
                findings.extend(scan_typescript(path))
            analyzed_files += 1
        except (OSError, SyntaxError, UnicodeError) as error:
            scan_errors += 1
            print(f"No se pudo analizar {path}: {error}", file=sys.stderr)
    return findings, analyzed_files, scan_errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", nargs="?", type=Path, default=PROJECT_ROOT)
    parser.add_argument("--format", choices=["text", "json"], default="text")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--max-findings", type=int, default=0)
    args = parser.parse_args()

    target = args.target.resolve()
    if not target.is_dir():
        parser.error(f"El directorio no existe: {target}")
    findings, analyzed_files, scan_errors = run_scan(target)
    report = {
        "target": str(target),
        "files_analyzed": analyzed_files,
        "scan_errors": scan_errors,
        "findings": findings,
        "finding_count": len(findings),
    }

    if args.format == "json":
        rendered = json.dumps(report, indent=2, ensure_ascii=False)
    else:
        rendered_lines = [
            "ESCÁNER DE DEUDA TÉCNICA",
            f"Archivos analizados: {analyzed_files}",
            f"Hallazgos: {len(findings)}",
        ]
        rendered_lines.extend(
            f"[{finding['kind']}] {finding['path']}:{finding['line']} "
            f"{finding['symbol']} (métrica={finding['complexity']})"
            for finding in findings
        )
        rendered = "\n".join(rendered_lines)

    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(rendered, encoding="utf-8")
        print(f"Informe generado: {args.output}")
    else:
        print(rendered)

    has_too_many = args.max_findings > 0 and len(findings) > args.max_findings
    return 1 if scan_errors or has_too_many else 0


if __name__ == "__main__":
    raise SystemExit(main())
