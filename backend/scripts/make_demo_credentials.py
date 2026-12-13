"""Generate local demo credentials in the project-root .env file.

Run manually by the operator; never commit .env or share printed logins.
"""

from __future__ import annotations

import argparse
import re
import secrets
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_ENV_PATH = PROJECT_ROOT / ".env"

DEFAULT_ADMIN_PHONE = "9000000001"
DEFAULT_USER_PHONE = "9000000002"
PASSWORD_LENGTH = 14

# Letters and digits excluding look-alike characters (0, O, o, 1, l, I).
UPPER_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ"
LOWER_CHARS = "abcdefghijkmnpqrstuvwxyz"
DIGIT_CHARS = "23456789"
PASSWORD_ALPHABET = UPPER_CHARS + LOWER_CHARS + DIGIT_CHARS

DEMO_KEYS = (
    "DEMO_LOGIN_ENABLED",
    "DEMO_ADMIN_PHONE",
    "DEMO_ADMIN_PASSWORD",
    "DEMO_USER_PHONE",
    "DEMO_USER_PASSWORD",
)
_KEY_LINE_RE = re.compile(r"^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=")


def generate_password(length: int = PASSWORD_LENGTH) -> str:
    """Return a random password using secrets without look-alike characters."""
    if length < 3:
        raise ValueError("Password length must be at least 3.")
    chars = [
        secrets.choice(UPPER_CHARS),
        secrets.choice(LOWER_CHARS),
        secrets.choice(DIGIT_CHARS),
        *(secrets.choice(PASSWORD_ALPHABET) for _ in range(length - 3)),
    ]
    for i in range(len(chars) - 1, 0, -1):
        j = secrets.randbelow(i + 1)
        chars[i], chars[j] = chars[j], chars[i]
    return "".join(chars)


def _extract_key(line: str) -> str | None:
    stripped = line.strip()
    if not stripped or stripped.startswith("#"):
        return None
    match = _KEY_LINE_RE.match(line)
    return match.group(1) if match else None


def update_env_file(
    env_path: Path,
    updates: dict[str, str],
    rotate: bool = False,
) -> tuple[bool, list[str]]:
    """Write demo keys into env_path without touching unrelated lines or creating backups.

    Returns (updated, existing_keys). When existing_keys is non-empty and rotate is
    False, leaves env_path untouched and returns (False, existing_keys).
    """
    existing_lines: list[str] = []
    if env_path.exists():
        existing_lines = env_path.read_text(encoding="utf-8").splitlines()

    found_keys: list[str] = []
    seen_found: set[str] = set()
    for line in existing_lines:
        key = _extract_key(line)
        if key in updates and key not in seen_found:
            found_keys.append(key)
            seen_found.add(key)

    if found_keys and not rotate:
        return False, found_keys

    new_lines: list[str] = []
    written_keys: set[str] = set()
    for line in existing_lines:
        key = _extract_key(line)
        if key in updates:
            if key not in written_keys:
                new_lines.append(f"{key}={updates[key]}")
                written_keys.add(key)
        else:
            new_lines.append(line)

    for key, value in updates.items():
        if key not in written_keys:
            new_lines.append(f"{key}={value}")

    content = "\n".join(new_lines) + "\n"
    env_path.write_text(content, encoding="utf-8")
    return True, found_keys


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Write demo login credentials to the project-root .env file.",
    )
    parser.add_argument(
        "--admin-phone",
        default=DEFAULT_ADMIN_PHONE,
        help=f"Fake demo admin phone number (default: {DEFAULT_ADMIN_PHONE})",
    )
    parser.add_argument(
        "--user-phone",
        default=DEFAULT_USER_PHONE,
        help=f"Fake demo user phone number (default: {DEFAULT_USER_PHONE})",
    )
    parser.add_argument(
        "--rotate",
        action="store_true",
        help="Replace existing DEMO_* credential lines in .env.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None, env_path: Path = DEFAULT_ENV_PATH) -> int:
    args = parse_args(argv)
    admin_password = generate_password()
    user_password = generate_password()

    updates = {
        "DEMO_LOGIN_ENABLED": "true",
        "DEMO_ADMIN_PHONE": args.admin_phone.strip(),
        "DEMO_ADMIN_PASSWORD": admin_password,
        "DEMO_USER_PHONE": args.user_phone.strip(),
        "DEMO_USER_PASSWORD": user_password,
    }

    updated, existing_keys = update_env_file(env_path, updates, rotate=args.rotate)
    if not updated:
        print(
            "Demo credential keys already exist in .env "
            f"({', '.join(existing_keys)}). Nothing was changed. "
            "Pass --rotate to replace them."
        )
        return 0

    print("Demo credentials written to .env:")
    print(f"  Admin -> phone: {updates['DEMO_ADMIN_PHONE']} | password: {admin_password}")
    print(f"  User  -> phone: {updates['DEMO_USER_PHONE']} | password: {user_password}")
    print("WARNING: Do not share these credentials or commit .env.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
