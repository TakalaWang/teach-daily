#!/usr/bin/env bash
set -euo pipefail
current() {
  npx wrangler deployments status --json |
    jq -er '.versions | select(length == 1 and .[0].percentage == 100) | .[0].version_id'
}
previous=$(current)
log=$(mktemp)
trap 'rm -f "$log"' EXIT
NO_COLOR=1 npx wrangler deploy | tee "$log"
if ! node tools/smoke.mjs; then
  deployed=$(awk '/Current Version ID:/ {print $NF}' "$log" | tail -1)
  if [[ -n "$deployed" && $(current) == "$deployed" && "$deployed" != "$previous" ]]; then
    npx wrangler rollback "$previous" --yes --message "Production smoke test failed"
    [[ $(current) == "$previous" ]]
    curl --retry 4 -fsS https://teach.takalawang.dev/api/account -o /dev/null
    echo "Restored $previous"
  else
    echo "::error::Deployment changed or unknown. Refusing to overwrite it."
  fi
  exit 1
fi
