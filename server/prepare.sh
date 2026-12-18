#!/usr/bin/env bash
set -euo pipefail
if [[ -n "${MONGODB_URI:-}" ]]; then exit 0; fi
mkdir -p .demo
curl -fsSL --retry 2 https://fastdl.mongodb.org/linux/mongodb-linux-x86_64-debian12-7.0.24.tgz -o .demo/mongo.tgz
echo "b798422c3c22b7fe9b2a8d1a8cc99a7c88fc88479ef8891da935a010f20cec18  .demo/mongo.tgz" | sha256sum -c -
tar xzf .demo/mongo.tgz --strip-components=2 -C .demo --wildcards '*/bin/mongod'
rm .demo/mongo.tgz
bash server/demo.sh prepare
