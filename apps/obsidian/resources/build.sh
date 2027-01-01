#!/bin/sh
set -eu
sed -e 's/pageTitle: Quartz 5/pageTitle: Obsidian Wiki/' \
    -e 's/baseUrl: quartz.jzhao.xyz/baseUrl: obsidian-wiki.dejima.men/' \
    -e 's/locale: en-US/locale: ja-JP/' \
    -e '/^  analytics:/,+1d' -e '/^    - private$/d' -e '/^    - templates$/d' \
    -e 's/fontOrigin: googleFonts/fontOrigin: local/' \
    -e '/source: "@quartz-community\/og-image"/,+1s/enabled: true/enabled: false/' \
    quartz.config.default.yaml > quartz.config.yaml
while true; do
  if [ ! -f /input/ready ]; then sleep 2; continue; fi
  find /input/vault -mindepth 1 -name ".*" -prune -exec rm -rf -- {} +
  find /input/vault -type l -delete
  if [ ! -f /input/vault/index.md ]; then
    printf '# Obsidian Wiki\n' > /input/vault/index.md
  fi
  next=b
  if [ "$(readlink /site/current || true)" = b ]; then next=a; fi
  if npx --no-install quartz build -c 2 -d /input/vault -o "/site/$next" &&
     [ -s "/site/$next/index.html" ]; then
    ln -sfn "$next" /site/new
    mv -Tf /site/new /site/current
    rm /input/ready
  else
    echo "Build failed, keeping previous site" >&2
    sleep 60
    mv /input/ready /input/failed
  fi
done
