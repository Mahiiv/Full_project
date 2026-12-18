#!/usr/bin/env bash
# Optional isolated, disposable demo for Linux x86-64 hosts without Atlas.
set -euo pipefail
if [[ -n "${MONGODB_URI:-}" ]]; then exec node server/index.js; fi
export MONGODB_URI=mongodb://127.0.0.1:27019/aura_demo
export TEMPORARY_DEMO=true
db=$(mktemp -d)
mongo_pid=''
stop() {
 if [[ -n "$mongo_pid" ]]; then kill "$mongo_pid" 2>/dev/null || true; wait "$mongo_pid" || true; fi
 rm -rf -- "$db"
}
trap stop EXIT
trap 'exit 0' TERM INT
if [[ -f .demo/data.tgz ]]; then tar xzf .demo/data.tgz -C "$db"; fi
.demo/mongod --nounixsocket --dbpath "$db" --bind_ip 127.0.0.1 --port 27019 --wiredTigerCacheSizeGB 0.25 --setParameter diagnosticDataCollectionEnabled=false >"$db/log" 2>&1 &
mongo_pid=$!
if [[ "${1:-}" == prepare ]]; then
 node server/seed.js
 kill "$mongo_pid"
 wait "$mongo_pid"
 mongo_pid=''
 tar czf .demo/data.tgz --exclude=log --exclude=journal -C "$db" .
else
 node server/index.js &
 app_pid=$!
 trap 'kill "$app_pid" 2>/dev/null || true; exit 0' TERM INT
 wait "$app_pid"
fi
