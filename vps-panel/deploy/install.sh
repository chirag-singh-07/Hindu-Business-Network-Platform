#!/usr/bin/env bash
set -Eeuo pipefail

REPO_URL="https://github.com/chirag-singh-07/Hindu-Business-Network-Platform.git"
APP_ROOT="/opt/hbn-vps-panel"
CONFIG_DIR="/etc/hbn-vps-panel"
DATA_DIR="/var/lib/hbn-vps-panel"
BACKUP_DIR="/var/backups/hbn-vps-panel"
SERVICE_USER="hbn-panel"
BRANCH="main"

fail() { echo "ERROR: $*" >&2; exit 1; }
[[ "$(id -u)" -eq 0 ]] || fail "Run this installer as root (sudo bash install.sh)."
[[ -r /etc/os-release ]] || fail "Cannot identify this Linux distribution."
source /etc/os-release
[[ "${ID:-}" == ubuntu && ("${VERSION_ID:-}" == 22.04 || "${VERSION_ID:-}" == 24.04) ]] || fail "Supported systems are Ubuntu 22.04 and 24.04 LTS. Detected ${PRETTY_NAME:-unknown}."
command -v systemctl >/dev/null || fail "systemd is required."
command -v ss >/dev/null || fail "Install iproute2 before running this installer."
SSH_PORT="$(sshd -T 2>/dev/null | awk '$1=="port" {print $2; exit}' || true)"
[[ "$SSH_PORT" =~ ^[0-9]{1,5}$ ]] && (( SSH_PORT >= 1 && SSH_PORT <= 65535 )) || SSH_PORT=22

read -r -p "Panel DNS name (for example panel.example.com): " PANEL_DOMAIN
[[ "$PANEL_DOMAIN" =~ ^([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$ ]] || fail "Enter a valid public DNS hostname."
read -r -p "TLS certificate email: " CERT_EMAIL
[[ "$CERT_EMAIL" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]] || fail "Enter a valid email address."
echo "Confirm the DNS A/AAAA record points to this server before continuing. Existing firewall rules will be preserved."
read -r -p "Type INSTALL to proceed: " CONFIRM
[[ "$CONFIRM" == INSTALL ]] || fail "Installation cancelled."

if [[ -x /opt/hbn-node/bin/node && "$(/opt/hbn-node/bin/node -p 'process.versions.node.split(".")[0]')" == 24 ]]; then
  export PATH="/opt/hbn-node/bin:$PATH"
fi
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y ca-certificates curl git gnupg nginx certbot python3-certbot-nginx ufw fail2ban build-essential python3 make g++
if ! command -v node >/dev/null || [[ "$(node -p 'Number(process.versions.node.split(".")[0])' 2>/dev/null || echo 0)" -ne 24 ]]; then
  install -d -m 0755 /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
  chmod 0644 /etc/apt/keyrings/nodesource.gpg
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_24.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
  apt-get update
  DEBIAN_FRONTEND=noninteractive apt-get install -y nodejs
fi
node -e 'if (+process.versions.node.split(".")[0] !== 24) process.exit(1)' || fail "Node.js 24 LTS is required."

if ! id "$SERVICE_USER" >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash "$SERVICE_USER"
  passwd "$SERVICE_USER"
fi
usermod -aG sudo "$SERVICE_USER"
install -d -o "$SERVICE_USER" -g "$SERVICE_USER" -m 0750 "$APP_ROOT" "$DATA_DIR"
install -d -o "$SERVICE_USER" -g "$SERVICE_USER" -m 0700 "$BACKUP_DIR"
install -d -o root -g "$SERVICE_USER" -m 0750 "$CONFIG_DIR"
chmod 0750 "$APP_ROOT" "$DATA_DIR"
chmod 0700 "$BACKUP_DIR"
chmod 0750 "$CONFIG_DIR"
chown "$SERVICE_USER:$SERVICE_USER" "$APP_ROOT" "$DATA_DIR" "$BACKUP_DIR"
chown "root:$SERVICE_USER" "$CONFIG_DIR"

if [[ ! -d "$APP_ROOT/repo/.git" ]]; then
  git clone --filter=blob:none --no-checkout --branch "$BRANCH" "$REPO_URL" "$APP_ROOT/repo"
  git -C "$APP_ROOT/repo" sparse-checkout init --cone
  git -C "$APP_ROOT/repo" sparse-checkout set vps-panel
  git -C "$APP_ROOT/repo" checkout "$BRANCH"
else
  git -C "$APP_ROOT/repo" fetch origin "$BRANCH"
  git -C "$APP_ROOT/repo" reset --hard "origin/$BRANCH"
fi
RELEASE="$(git -C "$APP_ROOT/repo" rev-parse --short=12 HEAD)-$(date -u +%Y%m%d%H%M%S)"
RELEASE_DIR="$APP_ROOT/releases/$RELEASE"
install -d -o "$SERVICE_USER" -g "$SERVICE_USER" -m 0750 "$APP_ROOT/releases"
install -d -o "$SERVICE_USER" -g "$SERVICE_USER" -m 0750 "$RELEASE_DIR"
cp -a "$APP_ROOT/repo/vps-panel/." "$RELEASE_DIR/"
chown -R "$SERVICE_USER:$SERVICE_USER" "$RELEASE_DIR"
sudo -u "$SERVICE_USER" env PATH="$PATH" npm --prefix "$RELEASE_DIR" ci
sudo -u "$SERVICE_USER" env PATH="$PATH" npm --prefix "$RELEASE_DIR" run build
ln -sfn "$RELEASE_DIR" "$APP_ROOT/current.next"
mv -Tf "$APP_ROOT/current.next" "$APP_ROOT/current"

if [[ ! -f "$CONFIG_DIR/panel.env" ]]; then
  KEY="$(openssl rand -hex 32)"
  cat > "$CONFIG_DIR/panel.env" <<EOF
NODE_ENV=production
HOST=127.0.0.1
PORT=4030
DATABASE_PATH=$DATA_DIR/panel.sqlite
PANEL_ENCRYPTION_KEY=$KEY
PANEL_ORIGIN=https://$PANEL_DOMAIN
PANEL_TIMEZONE=Asia/Kolkata
PANEL_FILE_ROOTS=/srv,/var/log
PANEL_BACKUP_ROOT=$BACKUP_DIR
SSH_PORT=$SSH_PORT
PANEL_HTTPS_PORT=443
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
EOF
  chmod 0640 "$CONFIG_DIR/panel.env"
  chown root:"$SERVICE_USER" "$CONFIG_DIR/panel.env"
fi
install -o root -g root -m 0644 "$(dirname "$0")/systemd/hbn-vps-panel.service" /etc/systemd/system/hbn-vps-panel.service

NGINX_TMP="/etc/nginx/sites-available/hbn-vps-panel"
sed "s/__PANEL_DOMAIN__/$PANEL_DOMAIN/g" "$(dirname "$0")/nginx/hbn-vps-panel.conf.template" > "$NGINX_TMP"
ln -sfn "$NGINX_TMP" /etc/nginx/sites-enabled/hbn-vps-panel
nginx -t
systemctl daemon-reload
systemctl enable --now hbn-vps-panel.service nginx

# Keep the firewall as-is; add only required access, and open the detected SSH port before enabling it.
if command -v ufw >/dev/null && ufw status | grep -q '^Status: active'; then
  ufw allow "$SSH_PORT/tcp" comment 'HBN VPS panel installer SSH safety'
  ufw allow 80/tcp comment 'HBN VPS panel HTTP TLS setup'
  ufw allow 443/tcp comment 'HBN VPS panel HTTPS'
fi
systemctl reload nginx
certbot --nginx --non-interactive --agree-tos --redirect --email "$CERT_EMAIL" -d "$PANEL_DOMAIN"

echo
echo "Panel installed at https://$PANEL_DOMAIN"
echo "Create the first-admin token with: sudo -u $SERVICE_USER npm --prefix $APP_ROOT/current run bootstrap:token"
echo "The $SERVICE_USER account uses password-protected sudo. Do not add NOPASSWD rules."
echo "Review /etc/hbn-vps-panel/panel.env and keep its encryption key backed up separately."
