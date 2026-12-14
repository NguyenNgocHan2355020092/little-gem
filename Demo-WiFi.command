#!/bin/zsh
set -eu
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
local demo_folder="${0:A:h}"
if [[ ! -f "${demo_folder}/server/dist/app.js" || ! -f "${demo_folder}/dist/index.html" || ! -f "${demo_folder}/server/.env" ]]; then
  osascript -e 'display dialog "Thiếu bản dựng Little Gem hoặc cấu hình SQL. Hãy chạy từ thư mục little-gem trên máy Mac này." buttons {"OK"} default button "OK" with icon caution' >/dev/null
  exit 1
fi
cd "${demo_folder}/server"
exec node --env-file=.env demo-wifi.mjs "$@"
