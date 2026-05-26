#!/usr/bin/env python3
"""peer-review runner: invoke the *other* AI agent to critique the primary's work.

Cross-platform (Linux, macOS, Windows). Python 3.8+ stdlib only.

Prefers `--from` passed by the caller because the calling skill already knows
which agent it is. Env detection is a fallback for manual / CI runs and
weights session-scoped markers above install markers.

The script deliberately does not pass --model so each reviewer reuses the
user's last-selected model, and runs reviewer sessions ephemerally so the
brief does not end up in persisted CLI history.
"""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

SUPPORTED = ("claude", "codex")
REENTRY_GUARD = "PEER_REVIEW_ACTIVE"

# Session-scoped markers — only present while the agent is actually running.
CLAUDE_SESSION_KEYS = (
    "CLAUDECODE",
    "CLAUDE_CODE_ENTRYPOINT",
    "CLAUDE_CODE_EXECPATH",
    "CLAUDE_CODE_SIMPLE",
)
CODEX_SESSION_KEYS = (
    "CODEX_CLI_SESSION",
    "CODEX_EXEC",
    "CODEX_SANDBOX",
)
# Install-scoped marker — may be set globally in a shell profile, so weaker.
CODEX_INSTALL_KEYS = ("CODEX_HOME",)


def log(msg: str) -> None:
    sys.stderr.write(f"[peer-review] {msg}\n")
    sys.stderr.flush()


def detect_primary() -> str | None:
    if any(os.environ.get(k) for k in CLAUDE_SESSION_KEYS):
        return "claude"
    if any(os.environ.get(k) for k in CODEX_SESSION_KEYS):
        return "codex"
    if any(os.environ.get(k) for k in CODEX_INSTALL_KEYS):
        return "codex"
    return None


def pick_reviewer(primary: str) -> str:
    return "codex" if primary == "claude" else "claude"


def which(cmd: str) -> str | None:
    return shutil.which(cmd)


def repo_root() -> Path:
    # Script lives at <root>/.claude/skills/peer-review/scripts/run_review.py
    return Path(__file__).resolve().parents[3]


def child_env() -> dict:
    env = os.environ.copy()
    env[REENTRY_GUARD] = "1"
    return env


def run_claude_reviewer(brief: str, output_path: Path, timeout: int, cwd: Path) -> int:
    cmd = [
        which("claude") or "claude",
        "-p",
        "--permission-mode=plan",
        "--output-format=text",
        "--no-session-persistence",
        "--disable-slash-commands",
    ]
    log(f"exec: {' '.join(cmd)}  cwd={cwd}  (brief via stdin, {len(brief)} bytes)")
    try:
        proc = subprocess.run(
            cmd,
            input=brief,
            capture_output=True,
            text=True,
            timeout=timeout,
            cwd=str(cwd),
            env=child_env(),
        )
    except FileNotFoundError:
        log("claude CLI not found on PATH")
        return 127
    if proc.stderr:
        sys.stderr.write(proc.stderr)
    if proc.returncode != 0:
        log(f"claude exited with rc={proc.returncode}")
        return proc.returncode
    output_path.write_text(proc.stdout, encoding="utf-8")
    return 0


def run_codex_reviewer(brief: str, output_path: Path, timeout: int, cwd: Path) -> int:
    cmd = [
        which("codex") or "codex",
        "exec",
        "-s", "read-only",
        "--skip-git-repo-check",
        "--ephemeral",
        "-C", str(cwd),
        "-o", str(output_path),
        "-",
    ]
    log(f"exec: {' '.join(cmd)}  (brief via stdin, {len(brief)} bytes)")
    try:
        proc = subprocess.run(
            cmd,
            input=brief,
            capture_output=True,
            text=True,
            timeout=timeout,
            cwd=str(cwd),
            env=child_env(),
        )
    except FileNotFoundError:
        log("codex CLI not found on PATH")
        return 127
    if proc.stderr:
        sys.stderr.write(proc.stderr)
    if proc.returncode != 0:
        log(f"codex exited with rc={proc.returncode}")
        return proc.returncode
    if not output_path.exists() or output_path.stat().st_size == 0:
        output_path.write_text(proc.stdout, encoding="utf-8")
    return 0


def main() -> int:
    if os.environ.get(REENTRY_GUARD):
        sys.stderr.write(
            f"ERROR: {REENTRY_GUARD}=1 — refusing to run peer-review inside a "
            "peer-review reviewer session. If you hit this in a legitimate case, "
            f"unset {REENTRY_GUARD} explicitly.\n"
        )
        return 6

    p = argparse.ArgumentParser(
        prog="peer-review",
        description="Run the other AI agent as reviewer of the primary's work.",
    )
    p.add_argument("--brief", required=True, help="Path to the brief (markdown).")
    p.add_argument("--output", required=True, help="Path to write reviewer feedback.")
    p.add_argument("--from", dest="primary", choices=SUPPORTED,
                   help="Primary agent name. Pass this from the calling skill; "
                        "env detection is only a fallback.")
    p.add_argument("--reviewer", choices=SUPPORTED,
                   help="Force reviewer agent (overrides auto-pick).")
    p.add_argument("--timeout", type=int, default=1200,
                   help="Reviewer timeout in seconds (default: 1200).")
    p.add_argument("--cwd", help="Working directory for reviewer CLI. "
                                 "Defaults to this repo's root.")
    p.add_argument("--detect-only", action="store_true",
                   help="Print the detected primary+reviewer and exit.")
    args = p.parse_args()

    primary = args.primary or detect_primary()
    if args.reviewer:
        reviewer = args.reviewer
    elif primary:
        reviewer = pick_reviewer(primary)
    else:
        sys.stderr.write(
            "ERROR: could not auto-detect primary agent from environment.\n"
            "Re-run with --from=claude or --from=codex (preferred), or set "
            "CLAUDECODE=1 / CODEX_HOME.\n"
        )
        return 2

    log(f"primary={primary or 'unknown'}  reviewer={reviewer}")

    if args.detect_only:
        print(f"primary={primary or 'unknown'}")
        print(f"reviewer={reviewer}")
        return 0

    if not which(reviewer):
        sys.stderr.write(
            f"ERROR: reviewer CLI '{reviewer}' not found on PATH.\n"
            f"Detected primary={primary!r}; expected reviewer={reviewer!r}.\n"
            f"Choose one:\n"
            f"  1. Install '{reviewer}' and retry.\n"
            f"  2. Re-run with --reviewer=<other> (e.g. self-review fallback).\n"
            f"  3. Abort.\n"
        )
        return 3

    brief_path = Path(args.brief).resolve()
    output_path = Path(args.output).resolve()
    if not brief_path.is_file():
        sys.stderr.write(f"ERROR: brief not found: {brief_path}\n")
        return 4
    output_path.parent.mkdir(parents=True, exist_ok=True)

    brief_text = brief_path.read_text(encoding="utf-8")
    if not brief_text.strip():
        sys.stderr.write("ERROR: brief is empty\n")
        return 4

    cwd = Path(args.cwd).resolve() if args.cwd else repo_root()
    if not cwd.is_dir():
        sys.stderr.write(f"ERROR: cwd does not exist: {cwd}\n")
        return 4

    log(f"brief={brief_path}")
    log(f"output={output_path}")
    log(f"cwd={cwd}")

    try:
        if reviewer == "claude":
            rc = run_claude_reviewer(brief_text, output_path, args.timeout, cwd)
        else:
            rc = run_codex_reviewer(brief_text, output_path, args.timeout, cwd)
    except subprocess.TimeoutExpired:
        sys.stderr.write(f"ERROR: reviewer timed out after {args.timeout}s\n")
        return 5

    if rc == 0:
        log(f"done. feedback at: {output_path}")
    return rc


if __name__ == "__main__":
    sys.exit(main())
