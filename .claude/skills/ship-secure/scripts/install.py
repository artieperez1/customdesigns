#!/usr/bin/env python3
"""Add the ship-secure guardrails to a project. Safe to run again to update.

  install.py [PROJECT]
"""

import json
import shutil
import subprocess
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
START, END = "<!-- ship-secure:start -->", "<!-- ship-secure:end -->"
HOOK = 'python3 "$CLAUDE_PROJECT_DIR/.claude/skills/ship-secure/scripts/push_guard.py"'

NOTE = f"""{START}
## Security

Use the `ship-secure` skill (`.claude/skills/ship-secure/SKILL.md`) on every task that adds or changes code here. Before calling work done, run:

`python3 .claude/skills/ship-secure/scripts/security_scan.py . --deps`

Fix every HIGH finding. Never commit keys or `.env` files.
{END}
"""

WORKFLOW = """# Added by ship-secure. Re-run its install.py to update.
name: Security

on:
  push:
    branches: [main, master]
  pull_request:
  schedule:
    - cron: "23 11 * * 1"

permissions:
  contents: read

jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
          persist-credentials: false
      - run: python3 .claude/skills/ship-secure/scripts/security_scan.py . --deps --history
"""


def main():
    root = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
    if not root.is_dir():
        sys.exit(f"Not a folder: {root}")
    settings = root / ".claude" / "settings.json"
    # Read this first: a file we can't parse must stop the install before anything changes.
    try:
        conf = json.loads(settings.read_text()) if settings.exists() else {}
    except ValueError as e:
        sys.exit(f"{settings} is not valid JSON, so nothing was changed: {e}")
    hooks = conf.setdefault("hooks", {}) if isinstance(conf, dict) else None
    before = hooks.setdefault("PreToolUse", []) if isinstance(hooks, dict) else None
    if not isinstance(before, list):
        sys.exit(f"{settings} has an unexpected shape, so nothing was changed")
    dest = root / ".claude" / "skills" / "ship-secure"
    if dest.is_symlink():
        sys.exit(f"{dest} is a link. Remove it first; nothing was changed")

    if dest.resolve() != SKILL:
        own = dest / "references" / "project.md"  # the project's own rules survive an update
        keep = own.read_bytes() if own.is_file() else None
        if dest.exists():
            shutil.rmtree(dest)
        shutil.copytree(SKILL, dest, ignore=shutil.ignore_patterns(".git", "tests", "evals", "__pycache__", "project.md"))
        if keep is not None:
            own.write_bytes(keep)

    if not any("push_guard.py" in h.get("command", "") for g in before for h in g.get("hooks", [])):
        before.append({"matcher": "Bash", "hooks": [{"type": "command", "command": HOOK, "timeout": 120}]})
        settings.write_text(json.dumps(conf, indent=2) + "\n")

    guide = root / "CLAUDE.md"
    text = guide.read_text() if guide.exists() else ""
    if START in text and END in text:
        text = text[:text.index(START)] + NOTE.rstrip("\n") + text[text.index(END) + len(END):]
    else:
        text = (text.rstrip("\n") + "\n\n" if text.strip() else "") + NOTE
    guide.write_text(text)

    flow = root / ".github" / "workflows" / "security.yml"
    if flow.exists() and "Added by ship-secure" not in flow.read_text():
        flow = flow.with_name("ship-secure.yml")
    flow.parent.mkdir(parents=True, exist_ok=True)
    flow.write_text(WORKFLOW)
    ignored = subprocess.run(["git", "check-ignore", "-q", str(dest / "SKILL.md")], cwd=root, capture_output=True)
    if ignored.returncode == 0:
        sys.exit("Installed, but .gitignore hides .claude/, so the GitHub check will fail. Allow .claude/skills and .claude/settings.json in .gitignore")
    print(f"ship-secure is set up in {root}")


if __name__ == "__main__":
    main()
