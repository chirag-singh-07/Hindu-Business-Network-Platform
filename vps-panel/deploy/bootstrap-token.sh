#!/usr/bin/env bash
set -Eeuo pipefail
[[ $(id -u) == 0 ]] || { echo 'Run as root on the VPS.' >&2; exit 1; }
[[ -f /etc/hbn-vps-panel/panel.env ]] || { echo 'Panel configuration is missing.' >&2; exit 1; }
set -a
source /etc/hbn-vps-panel/panel.env
set +a
cd /opt/hbn-vps-panel/current/server
export PATH="/opt/hbn-node/bin:$PATH"
exec runuser --preserve-environment --user hbn-panel -- /opt/hbn-node/bin/npm run bootstrap:token
