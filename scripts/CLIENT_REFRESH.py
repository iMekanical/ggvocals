#!/usr/bin/env python3
"""Tiny CGI/CLI refresh flag endpoint for ggVocals.

JSON contract:
  {"refresh": false}
  {"refresh": true}

If a true value is delivered by an HTTP/CGI request, the flag is reset to false.
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
from urllib.parse import parse_qs

ROOT = Path(__file__).resolve().parents[1]
STATE_PATH = ROOT / "runtime" / "client-refresh.json"


def read_state() -> bool:
    try:
        data = json.loads(STATE_PATH.read_text())
        return bool(data.get("refresh", False))
    except FileNotFoundError:
        return False
    except json.JSONDecodeError:
        return False


def write_state(value: bool) -> None:
    STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
    tmp = STATE_PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps({"refresh": value}) + "\n")
    tmp.replace(STATE_PATH)


def parse_bool(value: str) -> bool:
    return value.strip().lower() in {"1", "true", "yes", "y", "on"}


def emit(value: bool) -> None:
    print("Content-Type: application/json")
    print("Cache-Control: no-store")
    print()
    print(json.dumps({"refresh": value}))


def cgi_main() -> None:
    query = parse_qs(os.environ.get("QUERY_STRING", ""))
    if "set" in query and query["set"]:
        value = parse_bool(query["set"][-1])
        write_state(value)
        emit(value)
        return

    value = read_state()
    if value:
        write_state(False)
    emit(value)


def cli_main() -> None:
    parser = argparse.ArgumentParser(description="Get/set the ggVocals client refresh flag.")
    parser.add_argument("--set", choices=["true", "false"], help="set refresh flag")
    args = parser.parse_args()
    if args.set is not None:
        value = args.set == "true"
        write_state(value)
        print(json.dumps({"refresh": value}))
        return

    value = read_state()
    if value:
        write_state(False)
    print(json.dumps({"refresh": value}))


if __name__ == "__main__":
    if os.environ.get("GATEWAY_INTERFACE") or os.environ.get("REQUEST_METHOD"):
        cgi_main()
    else:
        cli_main()
