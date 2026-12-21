#!/usr/bin/env bash
set -euo pipefail

fail() {
  echo "contract check failed: $*" >&2
  exit 1
}

check_makefile() {
  local makefile="Makefile"
  [ -f "$makefile" ] || fail "missing Makefile"

  local targets=(install build build-pages publish run test lint format clean)
  for target in "${targets[@]}"; do
    grep -Eq "^[[:space:]]*${target}:" "$makefile" || fail "missing Makefile target: ${target}"
  done
}

check_layout() {
  if [ -d tests ]; then
    [ -d tests/e2e ] || fail "missing tests/e2e"
    [ -d tests/integration ] || fail "missing tests/integration"
  fi

  if [ -d frontend ]; then
    [ -d frontend/src/features ] || fail "missing frontend/src/features"
    [ -d frontend/src/shared ] || fail "missing frontend/src/shared"
  fi

  if [ -d backend ]; then
    if [ -d backend/src/Features ]; then
      return 0
    fi
    [ -d backend/src/features ] || fail "missing backend/src/Features or backend/src/features"
  fi
}

check_makefile
check_layout
echo "contract checks passed"
