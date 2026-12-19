#!/usr/bin/env bash
set -Eeuo pipefail
APP_ROOT="/opt/hbn-vps-panel"
SERVICE_USER="hbn-panel"
REPO="$APP_ROOT/repo"
[[ "$(id -u)" -eq 0 ]] || { echo "Run as root: sudo bash update.sh" >&2; exit 1; }
[[ -d "$REPO/.git" && -f /etc/hbn-vps-panel/panel.env ]] || { echo "Panel installation not found." >&2; exit 1; }
git -C "$REPO" fetch origin main
git -C "$REPO" merge --ff-only origin/main
RELEASE="$(git -C "$REPO" rev-parse --short=12 HEAD)-$(date -u +%Y%m%d%H%M%S)"
RELEASE_DIR="$APP_ROOT/releases/$RELEASE"
install -d -o "$SERVICE_USER" -g "$SERVICE_USER" -m 0750 "$RELEASE_DIR"
cp -a "$REPO/vps-panel/." "$RELEASE_DIR/"
chown -R "$SERVICE_USER:$SERVICE_USER" "$RELEASE_DIR"
sudo -u "$SERVICE_USER" npm --prefix "$RELEASE_DIR" ci
sudo -u "$SERVICE_USER" npm --prefix "$RELEASE_DIR" run lint
sudo -u "$SERVICE_USER" npm --prefix "$RELEASE_DIR" run typecheck
sudo -u "$SERVICE_USER" npm --prefix "$RELEASE_DIR" test
sudo -u "$SERVICE_USER" npm --prefix "$RELEASE_DIR" run build
ln -sfn "$RELEASE_DIR" "$APP_ROOT/current.next"
mv -Tf "$APP_ROOT/current.next" "$APP_ROOT/current"
systemctl restart hbn-vps-panel.service
for attempt in $(seq 1 30); do
  if curl --fail --silent http://127.0.0.1:4030/api/health >/dev/null; then echo "Updated to $RELEASE"; exit 0; fi
  sleep 2
done
echo "Health check failed. Check journalctl -u hbn-vps-panel.service." >&2
exit 1
