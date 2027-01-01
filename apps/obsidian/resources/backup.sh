#!/bin/sh
set -eu
umask 077
cd /backup
stamp=$(date -u +%Y%m%dT%H%M%SZ)
tmp=".couchdb-$stamp.partial"
trap 'rm -f "$tmp"' EXIT
# Copy live append-only files before archiving to avoid tar's changed-file race.
mkdir -p /tmp/snapshot
cp -R /data/. /tmp/snapshot/
find /tmp/snapshot -name 'obsidian.*.couch' | grep -q .
tar -C /tmp/snapshot -czf "$tmp" .
tar -tzf "$tmp" >/dev/null
mv "$tmp" "couchdb-$stamp.tar.gz"
ls -1t couchdb-*.tar.gz | tail -n +15 | while read -r old; do
  rm -f "$old"
done
