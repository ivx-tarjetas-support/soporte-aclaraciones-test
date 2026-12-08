#!/usr/bin/env python3
"""Safely inspect and apply exact-text patches to ClientScreenThemeEditor.jsx.

Examples:
  python scripts/edit-client-screen-theme-editor.py inspect
  python scripts/edit-client-screen-theme-editor.py patch --patch-file change.json
  python scripts/edit-client-screen-theme-editor.py patch --patch-file change.json --write

Patch JSON format:
  {"operations": [{"action": "replace", "old": "...", "new": "..."}]}

Supported actions: replace, insert_before, insert_after, delete.
Patch preview is the default. Pass --write to create a timestamped backup and
atomically update the target file.
"""

from __future__ import annotations

import argparse
import difflib
import json
import os
import re
import shutil
import sys
from datetime import datetime
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Any

DEFAULT_TARGET = (
    Path(__file__).resolve().parent.parent
    / "src"
    / "pages"
    / "ClientScreenThemeEditor.jsx"
)


def read_text(path: Path) -> str:
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        return handle.read()


def write_atomically(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temp_path: Path | None = None
    try:
        with NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            newline="",
            dir=path.parent,
            prefix=f".{path.name}.",
            suffix=".tmp",
            delete=False,
        ) as handle:
            temp_path = Path(handle.name)
            handle.write(content)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temp_path, path)
    finally:
        if temp_path is not None and temp_path.exists():
            temp_path.unlink()


def inspect_source(source: str, target: Path) -> None:
    lines = source.splitlines()
    imports = []
    for match in re.finditer(r"^import\b", source, flags=re.MULTILINE):
        start = match.start()
        from_match = re.search(r"\bfrom\s+", source[start:])
        if not from_match:
            continue
        quote_start = start + from_match.end()
        quote = source[quote_start:quote_start + 1]
        if quote in {"'", '"'}:
            end = source.find(quote, quote_start + 1)
            if end >= 0:
                imports.append(source[start:end + 1])
    functions = re.findall(
        r"^(?:export\s+default\s+)?function\s+([A-Za-z_$][\w$]*)",
        source,
        flags=re.MULTILINE,
    )
    hooks = sorted(set(re.findall(r"\b(useState|useEffect|useMemo)\s*\(", source)))
    selections = sorted(set(re.findall(r"(?:selection\.type\s*===\s*|type:\s*)'([^']+)'", source)))

    print(f"Archivo: {target}")
    print(f"Líneas: {len(lines)} | Caracteres: {len(source)}")
    print("\nComponentes/funciones:")
    for name in functions:
        print(f"  - {name}")
    print("\nHooks React: " + (", ".join(hooks) if hooks else "ninguno detectado"))
    print("Tipos de elemento editables: " + (", ".join(selections) if selections else "ninguno"))
    print("\nDependencias importadas:")
    for item in imports:
        print(f"  {item}")

    print("\nResumen funcional:")
    print("  - PopoverEditor modifica colores, textos, campos, botón y enlaces del pie.")
    print("  - ClientScreenThemeEditor mantiene un borrador local por pantalla seleccionada.")
    print("  - Restaurar vuelve al tema base en el borrador; Guardar persiste mediante AppContext.")
    print("  - El acceso está limitado por can('manage_config').")
    print("  - ThemedClientCanvas proporciona la vista previa y las selecciones editables.")

    print("\nPuntos a revisar antes de cambiar:")
    if "if (remoteKey !== syncKey)" in source:
        print("  - La sincronización del estado remoto se ejecuta durante el render.")
    if "catch {\n      /* deny */" in source:
        print("  - Los errores al guardar se silencian; no se muestra un mensaje de fallo aquí.")
    print("  - Los cambios de Restaurar no se persisten hasta pulsar Guardar.")


def locate_once(source: str, anchor: str, operation_number: int) -> int:
    if not anchor:
        raise ValueError(f"Operación {operation_number}: el texto ancla no puede estar vacío.")
    count = source.count(anchor)
    if count != 1:
        raise ValueError(
            f"Operación {operation_number}: el ancla debe aparecer una vez; aparece {count} veces."
        )
    return source.index(anchor)


def apply_operations(source: str, operations: Any) -> str:
    if not isinstance(operations, list) or not operations:
        raise ValueError("El JSON debe incluir una lista no vacía 'operations'.")

    result = source
    for number, operation in enumerate(operations, start=1):
        if not isinstance(operation, dict):
            raise ValueError(f"Operación {number}: cada elemento debe ser un objeto JSON.")
        action = operation.get("action")

        if action == "replace":
            old = operation.get("old")
            new = operation.get("new")
            if not isinstance(old, str) or not old:
                raise ValueError(f"Operación {number}: 'old' debe ser texto no vacío.")
            if not isinstance(new, str):
                raise ValueError(f"Operación {number}: 'new' debe ser texto.")
            count = result.count(old)
            if count == 0:
                raise ValueError(f"Operación {number}: no se encontró el texto a reemplazar.")
            if count > 1 and not operation.get("all", False):
                raise ValueError(
                    f"Operación {number}: el texto aparece {count} veces; usa 'all': true "
                    "solo si quieres reemplazar todas las coincidencias."
                )
            result = result.replace(old, new, -1 if operation.get("all", False) else 1)

        elif action in {"insert_before", "insert_after", "delete"}:
            anchor = operation.get("anchor")
            if not isinstance(anchor, str):
                raise ValueError(f"Operación {number}: 'anchor' debe ser texto.")
            index = locate_once(result, anchor, number)
            if action == "delete":
                result = result[:index] + result[index + len(anchor):]
            else:
                text = operation.get("text")
                if not isinstance(text, str):
                    raise ValueError(f"Operación {number}: 'text' debe ser texto.")
                if action == "insert_before":
                    result = result[:index] + text + result[index:]
                else:
                    end = index + len(anchor)
                    result = result[:end] + text + result[end:]
        else:
            raise ValueError(
                f"Operación {number}: acción no válida {action!r}; "
                "usa replace, insert_before, insert_after o delete."
            )
    return result


def make_backup(target: Path) -> Path:
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    backup = target.with_name(f"{target.name}.bak-{stamp}")
    shutil.copy2(target, backup)
    return backup


def run_patch(target: Path, patch_file: Path, should_write: bool) -> int:
    original = read_text(target)
    with patch_file.open("r", encoding="utf-8-sig") as handle:
        patch_data = json.load(handle)

    updated = apply_operations(original, patch_data.get("operations") if isinstance(patch_data, dict) else None)
    if updated == original:
        print("No hay cambios: el resultado coincide con el archivo actual.")
        return 0

    diff = difflib.unified_diff(
        original.splitlines(keepends=True),
        updated.splitlines(keepends=True),
        fromfile=str(target),
        tofile=f"{target} (propuesto)",
    )
    print("".join(diff), end="")

    if should_write:
        backup = make_backup(target)
        write_atomically(target, updated)
        print(f"\nCambios aplicados. Respaldo: {backup}")
    else:
        print("\nVista previa solamente; no se modificó el archivo. Usa --write para aplicar.")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Inspección y edición segura de ClientScreenThemeEditor.jsx."
    )
    parser.add_argument(
        "--target",
        type=Path,
        default=DEFAULT_TARGET,
        help=f"archivo objetivo (predeterminado: {DEFAULT_TARGET})",
    )
    subparsers = parser.add_subparsers(dest="command", required=True)
    subparsers.add_parser("inspect", help="resume estructura y comportamiento del archivo")
    patch_parser = subparsers.add_parser("patch", help="previsualiza o aplica parches JSON")
    patch_parser.add_argument("--patch-file", required=True, type=Path, help="archivo JSON de operaciones")
    patch_parser.add_argument(
        "--write",
        action="store_true",
        help="aplica cambios tras crear un respaldo timestamped",
    )
    return parser


def main() -> int:
    args = build_parser().parse_args()
    target = args.target.resolve()
    if not target.is_file():
        print(f"Error: no existe el archivo objetivo: {target}", file=sys.stderr)
        return 2

    try:
        if args.command == "inspect":
            inspect_source(read_text(target), target)
            return 0
        return run_patch(target, args.patch_file.resolve(), args.write)
    except (OSError, UnicodeError, json.JSONDecodeError, ValueError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
