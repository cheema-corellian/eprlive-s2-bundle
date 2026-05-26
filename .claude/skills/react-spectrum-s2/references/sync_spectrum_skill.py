#!/usr/bin/env python3
"""Rebuild the React Spectrum S2 agent skill from the react-spectrum repo
and sync it into this skill's directory.

Runs generateMarkdownDocs.mjs and generateAgentSkills.mjs in the source repo,
then mirrors the generated skill bundle into the target directory: copies new
and changed files, removes orphans, and preserves this script.

Usage:
  python sync_spectrum_skill.py
  python sync_spectrum_skill.py --source PATH --target PATH
"""

import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

_DEFAULT_SOURCE_ENV = os.environ.get("REACT_SPECTRUM_REPO")
DEFAULT_SOURCE = Path(_DEFAULT_SOURCE_ENV) if _DEFAULT_SOURCE_ENV else None
DEFAULT_TARGET = Path(__file__).resolve().parent.parent

MD_SCRIPT = Path("packages/dev/s2-docs/scripts/generateMarkdownDocs.mjs")
SKILL_SCRIPT = Path("packages/dev/s2-docs/scripts/generateAgentSkills.mjs")
GENERATED = Path("packages/dev/s2-docs/dist/s2/.well-known/skills/react-spectrum-s2")


def run_node(script: Path, cwd: Path) -> None:
    print(f"-> node {script}")
    subprocess.run(["node", str(script)], cwd=cwd, check=True)


def sync(src: Path, dst: Path, preserve: set[Path]) -> None:
    """Mirror src into dst. Overwrite matching files, delete orphans not listed
    in `preserve` (paths relative to dst)."""
    src_files = {p.relative_to(src) for p in src.rglob("*") if p.is_file()}
    dst_files = (
        {p.relative_to(dst) for p in dst.rglob("*") if p.is_file()}
        if dst.exists()
        else set()
    )

    dst.mkdir(parents=True, exist_ok=True)

    for rel in src_files:
        out = dst / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src / rel, out)

    for rel in dst_files - src_files - preserve:
        (dst / rel).unlink()

    for directory in sorted(
        (p for p in dst.rglob("*") if p.is_dir()),
        key=lambda p: len(p.parts),
        reverse=True,
    ):
        if not any(directory.iterdir()):
            directory.rmdir()


def main() -> int:
    parser = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument(
        "--source",
        type=Path,
        default=DEFAULT_SOURCE,
        required=DEFAULT_SOURCE is None,
        help="react-spectrum repo root (default: $REACT_SPECTRUM_REPO)",
    )
    parser.add_argument(
        "--target",
        type=Path,
        default=DEFAULT_TARGET,
        help=f"Target skill directory (default: {DEFAULT_TARGET})",
    )
    parser.add_argument(
        "--allow-unsafe-target",
        action="store_true",
        help="Allow syncing to a target outside the expected skill path (dangerous: deletes orphan files).",
    )
    args = parser.parse_args()

    source: Path = args.source.resolve()
    target: Path = args.target.resolve()

    if not args.allow_unsafe_target:
        expected_suffix = ("react-spectrum-s2",)
        if tuple(target.parts[-1:]) != expected_suffix:
            sys.exit(
                f"error: refusing unsafe --target {target}: expected path ending in {'/'.join(expected_suffix)}. "
                "Pass --allow-unsafe-target to override."
            )
        if target == Path("/") or target == Path.home() or len(target.parts) <= 2:
            sys.exit(f"error: refusing unsafe --target {target}: too close to filesystem root.")
        if target.exists() and not target.is_dir():
            sys.exit(f"error: --target must be a directory: {target}")
        if target.exists():
            markers = ("SKILL.md", "references/llms.txt", "references/sync_spectrum_skill.py")
            if not any((target / m).exists() for m in markers):
                sys.exit(
                    f"error: refusing unsafe --target {target}: expected an existing react-spectrum-s2 "
                    f"skill directory containing one of {markers}. Pass --allow-unsafe-target to override."
                )

    if not source.is_dir():
        sys.exit(f"error: source not found: {source}")
    for script in (MD_SCRIPT, SKILL_SCRIPT):
        if not (source / script).is_file():
            sys.exit(f"error: build script not found: {source / script}")

    print(f"Source: {source}")
    print(f"Target: {target}")

    run_node(MD_SCRIPT, source)
    run_node(SKILL_SCRIPT, source)

    generated = source / GENERATED
    if not generated.is_dir():
        sys.exit(f"error: generator produced no output at {generated}")

    # Prevent the sync from deleting this script when it lives inside the target.
    preserve: set[Path] = set()
    try:
        preserve.add(Path(__file__).resolve().relative_to(target))
    except ValueError:
        pass

    print(f"Syncing {generated.relative_to(source)} -> {target}")
    sync(generated, target, preserve)

    count = sum(1 for p in target.rglob("*") if p.is_file())
    print(f"Done. {count} files in target.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
