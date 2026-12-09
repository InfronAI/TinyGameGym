#!/bin/bash
set -euo pipefail
exec node /tests/runner.mjs grade /app/game.s /tests/suites /logs/verifier
