#!/usr/bin/env bash
# Fresh panel installation on an existing VPS. Uses installed services and Node 24; no apt or UFW changes.
set -Eeuo pipefail
umask 027

DOMAIN="${1:-}"
EXPECTED_IP="${2:-}"
APP_ROOT=/opt/hbn-vps-panel
SERVICE_USER=hbn-panel
REPO_URL=https://github.com/chirag-singh-07/Hindu-Business-Network-Platform.git
[[ $(id -u) == 0 ]] || { echo 'Run as root.' >&2; exit 1; }
[[ "$DOMAIN" =~ ^([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$ ]] || { echo 'Pass the panel hostname.' >&2; exit 1; }
[[ "$EXPECTED_IP" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo 'Pass the expected IPv4 address.' >&2; exit 1; }
[[ $(getent ahostsv4 "$DOMAIN" | awk 'NR==1 { print $1 }') == "$EXPECTED_IP" ]] || { echo 'Panel DNS does not match the VPS.' >&2; exit 1; }
[[ -x /opt/hbn-node/bin/node ]] || { echo 'Isolated Node 24 is required at /opt/hbn-node/bin.' >&2; exit 1; }
export PATH="/opt/hbn-node/bin:$PATH"
[[ $(node -p 'process.versions.node.split(".")[0]') == 24 ]] || { echo 'Node 24 is required.' >&2; exit 1; }
for command in git npm nginx certbot sudo systemctl curl openssl make g++; do
  command -v "$command" >/dev/null || { echo "Missing required tool: $command" >&2; exit 1; }
done
[[ ! -e "$APP_ROOT/current" && ! -e /etc/hbn-vps-panel/panel.env && ! -e /etc/nginx/sites-available/hbn-vps-panel && ! -e /etc/nginx/sites-enabled/hbn-vps-panel && ! -e /etc/systemd/system/hbn-vps-panel.service ]] || { echo 'Panel installation already exists; inspect it manually.' >&2; exit 1; }
if [[ -e "$APP_ROOT" ]]; then
  [[ -d "$APP_ROOT/repo/.git" && $(git -C "$APP_ROOT/repo" remote get-url origin) == "$REPO_URL" ]] || { echo 'Existing panel directory is not a resumable installation.' >&2; exit 1; }
fi
[[ -z $(ss -Hltpn 'sport = :4030') ]] || { echo 'Port 4030 is occupied.' >&2; exit 1; }
nginx -t

if ! id "$SERVICE_USER" >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash "$SERVICE_USER"
  passwd -l "$SERVICE_USER" >/dev/null
fi
usermod -aG sudo "$SERVICE_USER"
install -d -o root -g root -m 0755 "$APP_ROOT" "$APP_ROOT/releases"
install -d -o "$SERVICE_USER" -g "$SERVICE_USER" -m 0700 /var/lib/hbn-vps-panel /var/backups/hbn-vps-panel
install -d -o root -g "$SERVICE_USER" -m 0750 /etc/hbn-vps-panel
if [[ ! -d "$APP_ROOT/repo/.git" ]]; then
  git clone --filter=blob:none --no-checkout --branch main "$REPO_URL" "$APP_ROOT/repo"
  git -C "$APP_ROOT/repo" sparse-checkout init --cone
  git -C "$APP_ROOT/repo" sparse-checkout set vps-panel
  git -C "$APP_ROOT/repo" checkout main
else
  git -C "$APP_ROOT/repo" fetch origin main
  git -C "$APP_ROOT/repo" merge --ff-only origin/main
fi
RELEASE="$(git -C "$APP_ROOT/repo" rev-parse --short=12 HEAD)-$(date -u +%Y%m%d%H%M%S)"
RELEASE_DIR="$APP_ROOT/releases/$RELEASE"
install -d -o "$SERVICE_USER" -g "$SERVICE_USER" -m 0750 "$RELEASE_DIR"
cp -a "$APP_ROOT/repo/vps-panel/." "$RELEASE_DIR/"
chown -R "$SERVICE_USER:$SERVICE_USER" "$RELEASE_DIR"
sudo -u "$SERVICE_USER" env PATH="$PATH" npm --prefix "$RELEASE_DIR" ci --no-audit --no-fund
sudo -u "$SERVICE_USER" env PATH="$PATH" npm --prefix "$RELEASE_DIR" run lint
sudo -u "$SERVICE_USER" env PATH="$PATH" npm --prefix "$RELEASE_DIR" run typecheck
sudo -u "$SERVICE_USER" env PATH="$PATH" npm --prefix "$RELEASE_DIR" test
sudo -u "$SERVICE_USER" env PATH="$PATH" npm --prefix "$RELEASE_DIR" run build
chown -R root:"$SERVICE_USER" "$RELEASE_DIR"
chmod -R go-w "$RELEASE_DIR"
chmod 0755 "$RELEASE_DIR"
ln -s "$RELEASE_DIR" "$APP_ROOT/current"

KEY="$(openssl rand -hex 32)"
cat > /etc/hbn-vps-panel/panel.env <<EOF
NODE_ENV=production
HOST=127.0.0.1
PORT=4030
DATABASE_PATH=/var/lib/hbn-vps-panel/panel.sqlite
PANEL_ENCRYPTION_KEY=$KEY
PANEL_ORIGIN=https://$DOMAIN
PANEL_TIMEZONE=Asia/Kolkata
PANEL_FILE_ROOTS=/opt/hbn-vps-panel
PANEL_BACKUP_ROOT=/var/backups/hbn-vps-panel
SSH_PORT=22
PANEL_HTTPS_PORT=443
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
EOF
unset KEY
chown root:"$SERVICE_USER" /etc/hbn-vps-panel/panel.env
chmod 0640 /etc/hbn-vps-panel/panel.env
SCRIPT_DIR="$APP_ROOT/repo/vps-panel/deploy"
install -o root -g root -m 0644 "$SCRIPT_DIR/systemd/hbn-vps-panel.service" /etc/systemd/system/hbn-vps-panel.service
sed "s/__PANEL_DOMAIN__/$DOMAIN/g" "$SCRIPT_DIR/nginx/hbn-vps-panel.conf.template" > /etc/nginx/sites-available/hbn-vps-panel
ln -s /etc/nginx/sites-available/hbn-vps-panel /etc/nginx/sites-enabled/hbn-vps-panel
nginx -t
systemctl daemon-reload
systemctl enable --now hbn-vps-panel.service
READY=false
for attempt in $(seq 1 30); do
  if curl --fail --silent http://127.0.0.1:4030/api/health >/dev/null && curl --fail --silent http://127.0.0.1:4030/ | grep -q '<div id="root"'; then READY=true; break; fi
  sleep 2
done
[[ "$READY" == true ]] || { echo 'Panel did not become healthy; inspect its journal before enabling the site.' >&2; exit 1; }
systemctl reload nginx
echo "Panel HTTP and loopback health checks passed for $RELEASE."
echo 'Issue the panel TLS certificate separately, then set the hbn-panel OS password privately.'
