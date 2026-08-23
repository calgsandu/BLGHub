#!/usr/bin/env python3
"""Refresh MD_FACEIT_ROSTER in src/app/lib/faceit/moldova.ts.

FACEIT has no "players by country" endpoint, but the EU cs2 ranking exposes
each player's country — so page through it and keep the `md` ones. ~700 calls,
a few minutes. Prints TS lines; paste them over the roster array.

    python3 scripts/faceit-md-roster.py [count]
"""
import json, os, re, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY = re.search(r"^FACEIT_API_KEY=(.+)$", open(os.path.join(ROOT, ".env.local")).read(), re.M).group(1).strip().strip("\"'")
WANT = int(sys.argv[1]) if len(sys.argv) > 1 else 24
DEPTH = 70000  # EU rank ~70k sits near 2300 elo, well below the MD top 24


def get(url, tries=4):
    for i in range(tries):
        # ponytail: curl, not urllib — Cloudflare blocks urllib's user agent
        r = subprocess.run(["curl", "-s", "-H", f"Authorization: Bearer {KEY}", url], capture_output=True, text=True)
        try:
            return json.loads(r.stdout)
        except Exception:
            time.sleep(2 * (i + 1))
    return None


found = {}
for off in range(0, DEPTH, 100):
    d = get(f"https://open.faceit.com/data/v4/rankings/games/cs2/regions/EU?offset={off}&limit=100")
    items = (d or {}).get("items")
    if not items:
        print(f"# FAIL at offset {off}", file=sys.stderr)
    for r in items or []:
        if (r.get("country") or "").lower() == "md":
            found[r["player_id"]] = r
    if off % 5000 == 0:
        print(f"# {off}/{DEPTH} md={len(found)}", file=sys.stderr, flush=True)
    time.sleep(0.15)

for r in sorted(found.values(), key=lambda r: -r["faceit_elo"])[:WANT]:
    print('  { playerId: "%s", nickname: "%s", elo: %d, lvl: %d },'
          % (r["player_id"], r["nickname"], r["faceit_elo"], r["game_skill_level"]))
