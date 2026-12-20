#!/usr/bin/env bash
set -Eeuo pipefail
APP_ROOT="/opt/hbn-vps-panel"
SERVICE_USER="hbn-panel"
REPO="$APP_ROOT/repo"
[[ "$(id -u)" -eq 0 ]] || { echo "Run as root: sudo bash update.sh" >&2; exit 1; }
[[ -d "$REPO/.git" && -f /etc/hbn-vps-panel/panel.env ]] || { echo "Panel installation not found." >&2; exit 1; }
if [[ -x /opt/hbn-node/bin/node && "$(/opt/hbn-node/bin/node -p 'process.versions.node.split(".")[0]')" == 24 ]]; then
  export PATH="/opt/hbn-node/bin:$PATH"
fi
node -e 'if (+process.versions.node.split(".")[0] !== 24) process.exit(1)' || { echo "Node.js 24 is required." >&2; exit 1; }
git -C "$REPO" fetch origin main
git -C "$REPO" merge --ff-only origin/main
RELEASE="$(git -C "$REPO" rev-parse --short=12 HEAD)-$(date -u +%Y%m%d%H%M%S)"
RELEASE_DIR="$APP_ROOT/releases/$RELEASE"
PREVIOUS="$(readlink -f "$APP_ROOT/current" 2>/dev/null || true)"
install -d -o "$SERVICE_USER" -g "$SERVICE_USER" -m 0750 "$RELEASE_DIR"
cp -a "$REPO/vps-panel/." "$RELEASE_DIR/"
chown -R "$SERVICE_USER:$SERVICE_USER" "$RELEASE_DIR"
sudo -u "$SERVICE_USER" env PATH="$PATH" npm --prefix "$RELEASE_DIR" ci
sudo -u "$SERVICE_USER" env PATH="$PATH" npm --prefix "$RELEASE_DIR" run lint
sudo -u "$SERVICE_USER" env PATH="$PATH" npm --prefix "$RELEASE_DIR" run typecheck
sudo -u "$SERVICE_USER" env PATH="$PATH" npm --prefix "$RELEASE_DIR" test
sudo -u "$SERVICE_USER" env PATH="$PATH" npm --prefix "$RELEASE_DIR" run build
chown -R root:"$SERVICE_USER" "$RELEASE_DIR"
chmod -R go-w "$RELEASE_DIR"
chmod 0755 "$RELEASE_DIR"
UNIT=/etc/systemd/system/hbn-vps-panel.service
UNIT_BACKUP=""
if ! cmp -s "$REPO/vps-panel/deploy/systemd/hbn-vps-panel.service" "$UNIT"; then
  UNIT_BACKUP="$(mktemp /tmp/hbn-vps-panel-unit.XXXXXXXX)"
  cp -p "$UNIT" "$UNIT_BACKUP"
  install -o root -g root -m 0644 "$REPO/vps-panel/deploy/systemd/hbn-vps-panel.service" "$UNIT"
  systemctl daemon-reload
fi
ln -sfn "$RELEASE_DIR" "$APP_ROOT/current.next"
mv -Tf "$APP_ROOT/current.next" "$APP_ROOT/current"
systemctl restart hbn-vps-panel.service
for attempt in $(seq 1 30); do
  if curl --fail --silent http://127.0.0.1:4030/api/health >/dev/null && curl --fail --silent http://127.0.0.1:4030/ | grep -q '<div id="root"'; then
    [[ -z "$UNIT_BACKUP" ]] || rm -f "$UNIT_BACKUP"
    echo "Updated to $RELEASE"
    exit 0
  fi
  sleep 2
done
if [[ "$PREVIOUS" == "$APP_ROOT/releases/"* && -d "$PREVIOUS" ]]; then
  if [[ -n "$UNIT_BACKUP" ]]; then cp -p "$UNIT_BACKUP" "$UNIT"; systemctl daemon-reload; rm -f "$UNIT_BACKUP"; fi
  ln -sfn "$PREVIOUS" "$APP_ROOT/current.next"
  mv -Tf "$APP_ROOT/current.next" "$APP_ROOT/current"
  systemctl restart hbn-vps-panel.service
  echo "Health check failed; previous panel release restored. Check journalctl -u hbn-vps-panel.service." >&2
else
  echo "Health check failed. Check journalctl -u hbn-vps-panel.service." >&2
fi
exit 1
