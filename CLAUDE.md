<!-- ship-secure:start -->
## Security

Use the `ship-secure` skill (`.claude/skills/ship-secure/SKILL.md`) on every task that adds or changes code here. Before calling work done, run:

`python3 .claude/skills/ship-secure/scripts/security_scan.py . --deps`

Fix every HIGH finding. Never commit keys or `.env` files.
<!-- ship-secure:end -->
