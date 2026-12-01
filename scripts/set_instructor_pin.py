#!/usr/bin/env python3
"""
Configure or rotate the Instructor Mode stretched PIN hash.
Never stores the plaintext PIN or derived deckKey in the repository.
"""

import argparse
import getpass
import hashlib
import json
import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = REPO_ROOT / "doc" / "src" / "data" / "instructorConfig.json"
PIN_SALT = "adk-zero-to-hero-instructor-v1:"
DECK_KEY_SALT = "adk-zero-to-hero-deck-key-v1:"
DECK_VERIFIER_SALT = "adk-zero-to-hero-deck-verifier-v1:"
PIN_ITERATIONS = 10000
DECK_KEY_ITERATIONS = 5000


def sha256_iterated(seed: str, rounds: int) -> str:
    total_rounds = max(1, int(rounds))
    digest = hashlib.sha256(seed.encode("utf-8")).hexdigest()
    for _ in range(1, total_rounds):
        digest = hashlib.sha256(digest.encode("utf-8")).hexdigest()
    return digest


def derive_pin_digest(pin: str, salt: str = PIN_SALT, iterations: int = PIN_ITERATIONS) -> str:
    clean_pin = pin.strip()
    if len(clean_pin) < 6:
        raise ValueError("Instructor PIN must be at least 6 characters long.")
    return sha256_iterated(f"{salt}{clean_pin}", iterations)


def derive_deck_key(pin: str) -> str:
    clean_pin = pin.strip()
    if len(clean_pin) < 6:
        raise ValueError("Instructor PIN must be at least 6 characters long.")
    return sha256_iterated(f"{DECK_KEY_SALT}{clean_pin}", DECK_KEY_ITERATIONS)[:12]


def derive_deck_verifier(deck_key: str) -> str:
    return hashlib.sha256(f"{DECK_VERIFIER_SALT}{deck_key}".encode("utf-8")).hexdigest()[:24]


def build_public_config(pin: str) -> dict:
    pin_hash = derive_pin_digest(pin, PIN_SALT, PIN_ITERATIONS)
    deck_key = derive_deck_key(pin)
    return {
        "salt": PIN_SALT,
        "pinSha256": pin_hash,
        "deckKeyVerifier": derive_deck_verifier(deck_key),
        "iterations": PIN_ITERATIONS,
        "version": 2,
    }


def resolve_pin(cli_pin: str | None) -> str:
    if cli_pin:
        return cli_pin
    env_pin = os.environ.get("ADK_INSTRUCTOR_PIN")
    if env_pin:
        return env_pin
    return getpass.getpass("Enter Instructor PIN (min 6 chars): ")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Set or rotate Instructor Mode stretched PIN hash (without storing deckKey)."
    )
    parser.add_argument(
        "--pin",
        required=False,
        default=None,
        help="Instructor PIN (optional; prefers ADK_INSTRUCTOR_PIN env var or interactive prompt)",
    )
    args = parser.parse_args()

    raw_pin = resolve_pin(args.pin)
    payload = build_public_config(raw_pin)
    CONFIG_PATH.parent.mkdir(parents=True, exist_ok=True)
    CONFIG_PATH.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {CONFIG_PATH.relative_to(REPO_ROOT)}")
    print(f"  pinSha256  : {payload['pinSha256'][:16]}...")
    print(f"  iterations : {payload['iterations']}")
    print("  deckKey    : [memory-derived only; omitted from public config]")


if __name__ == "__main__":
    main()
