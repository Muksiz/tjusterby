#!/bin/sh
# Tjusterby Tycoon: install what is missing, start the dev server and open the game.
cd "$(dirname "$0")" || exit 1

if ! command -v bun >/dev/null 2>&1; then
  echo "Bun is not installed. Install it with:"
  echo
  echo "    curl -fsSL https://bun.sh/install | bash"
  echo
  echo "or see https://bun.sh, then run ./start.sh again."
  exit 1
fi

echo "Installing dependencies..."
bun install || exit 1

echo "Starting Tjusterby Tycoon. Press Ctrl+C to stop it."
exec bun run dev --open
