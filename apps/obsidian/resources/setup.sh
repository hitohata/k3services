#!/bin/sh
set -eu
case "$SYNC_PASSWORD" in ''|*[!a-fA-F0-9]*) exit 1;; esac
url=http://127.0.0.1:5984
request() {
  curl -fsS --max-time 10 -u "admin:$COUCHDB_PASSWORD" -H 'Content-Type: application/json' "$@"
}
until request "$url/_users" >/dev/null; do sleep 2; done
user="$url/_users/org.couchdb.user:obsidian"
if ! request "$user" >/dev/null; then
  request -X PUT "$user" -d "{\"name\":\"obsidian\",\"type\":\"user\",\"roles\":[],\"password\":\"$SYNC_PASSWORD\"}"
fi
if ! request "$url/obsidian" >/dev/null; then
  request -X PUT "$url/obsidian"
fi
request -X PUT "$url/obsidian/_security" -d '{"admins":{"names":[],"roles":[]},"members":{"names":["obsidian"],"roles":[]}}'
curl -fsS -u "obsidian:$SYNC_PASSWORD" "$url/obsidian" >/dev/null
