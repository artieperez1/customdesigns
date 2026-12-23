#!/usr/bin/env python3
"""Claude Code PreToolUse hook: scan before `git push`, and stop it on a HIGH finding.

Checks the files and every commit no remote has yet, because a key that was
committed and then deleted still goes out with the push.

Exit 2 blocks the command and shows Claude the reason. If the scan itself breaks,
the push goes through with a warning, so a scanner bug can't lock anyone out.
This catches mistakes. It is not a wall against someone trying to get around it.
"""

import json
import os
import re
import shlex
import subprocess
import sys
from pathlib import Path

BREAKS = set(";&|()\n")
PREFIXES = {"sudo", "time", "then", "do", "else", "env", "command", "exec", "nohup", "!", "{"}
TAKES_VALUE = {"-C", "-c", "--git-dir", "--work-tree", "--namespace"}


def pushes(command, cwd, depth=0):
    """Yield the folder of each git push in a shell command."""
    lexer = shlex.shlex(command.replace("\\\n", " "), posix=True, punctuation_chars=";&|()\n")
    lexer.whitespace, lexer.whitespace_split, lexer.commenters = " \t\r", True, ""
    try:
        tokens = list(lexer)
    except ValueError:
        if re.search(r"\bgit\b.*\bpush\b", command, re.S):
            yield cwd
        return
    part = []
    for tok in tokens + [";"]:
        if not set(tok) <= BREAKS:
            part.append(tok)
            continue
        while part and (part[0] in PREFIXES or re.match(r"\w+=", part[0])):
            part.pop(0)
        name = os.path.basename(part[0]) if part else ""
        if name == "cd" and len(part) > 1:
            cwd = os.path.join(cwd, os.path.expanduser(part[1]))
        elif name in {"bash", "sh", "zsh"} and "-c" in part[:-1] and depth < 3:
            yield from pushes(part[part.index("-c") + 1], cwd, depth + 1)
        elif name == "git":
            where, i = cwd, 1
            while i < len(part) and part[i].startswith("-"):
                if part[i] == "-C" and i + 1 < len(part):
                    where = os.path.join(where, os.path.expanduser(part[i + 1]))
                i += 2 if part[i] in TAKES_VALUE else 1
            if part[i:i + 1] == ["push"] or part[i:i + 2] == ["subtree", "push"]:
                yield where
        part = []


def main():
    try:
        event = json.load(sys.stdin)
        command = event.get("tool_input", {}).get("command", "")
    except Exception:
        return 0
    project = os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd()
    result = 0
    for where in dict.fromkeys(pushes(command, event.get("cwd") or project)):
        top = subprocess.run(["git", "-C", where, "rev-parse", "--show-toplevel"], capture_output=True, text=True)
        root = top.stdout.strip() or project
        r = subprocess.run([sys.executable, str(Path(__file__).with_name("security_scan.py")), root, "--unpushed"], capture_output=True, text=True)
        if r.returncode == 1:
            high = [l for l in r.stdout.splitlines() if l.startswith("HIGH")]
            print(f"Push from {root} stopped by ship-secure. Fix these first:\n" + "\n".join(high[:20]), file=sys.stderr)
            print("A secret in an unpushed commit has to be removed from that commit, not just deleted later.", file=sys.stderr)
            return 2
        if r.returncode != 0:
            print("ship-secure could not scan this push: " + r.stderr.strip(), file=sys.stderr)
            result = 1
    return result


if __name__ == "__main__":
    sys.exit(main())
