#!/usr/bin/env bash
set -Eeuo pipefail
umask 027
cd "$(dirname "$(realpath "$0")")"
base=/srv/hbn
[[ $(id -un) == hbn && $PWD == "$base/repo" ]] || { echo "Run as hbn from /srv/hbn/repo"; exit 1; }
export XDG_RUNTIME_DIR=/run/user/$(id -u)
export NEXT_TELEMETRY_DISABLED=1
exec 9>"$base/deploy.lock"
flock -n 9 || { echo "Deployment already running"; exit 1; }
[[ -s $base/shared/backend.env ]] || { echo "Missing shared/backend.env"; exit 1; }
node -e 'const [major,minor]=process.versions.node.split(".").map(Number); if(major!==24 || minor<15)process.exit(1)' || { echo "Use Node 24.15+ within 24.x"; exit 1; }
[[ $(npm -v) == 11.* ]] || { echo "Use npm 11"; exit 1; }
[[ -d $base/shared/uploads ]] || { echo "Missing upload directory"; exit 1; }
ctl=(systemctl --user)
units=(hbn-api.service hbn-site.service hbn-members.service hbn-admin.service)
ports=(5000 3000 8080 8443)
paths=(api/v1/health "" login "")
old=$(readlink -f "$base/current" || true)
[[ $old == "$base/releases/"* && -d $old/backend ]] || old=""
switch_to(){
  ln -s "$1" "$base/.next-$$"
  mv -Tf "$base/.next-$$" "$base/current"
}
healthy(){
  local i j
  for i in 0 1 2 3; do
    for j in {1..45}; do
      if "${ctl[@]}" is-active --quiet "${units[i]}" && curl -fsS --max-time 4 "http://127.0.0.1:${ports[i]}/${paths[i]}" -o /dev/null 2>/dev/null; then break; fi
      if (( j == 45 )); then echo "Unhealthy: ${units[i]}"; return 1; fi
      sleep 2
    done
  done
}
restore(){
  echo "Activation failed"
  if [[ -n $old ]]; then
    switch_to "$old"
    "${ctl[@]}" restart "${units[@]}"
    healthy && echo "Previous release restored"
  else
    "${ctl[@]}" stop "${units[@]}"
  fi
}
for i in 0 1 2 3; do
  sockets=$(ss -Hltpn "sport = :${ports[i]}")
  if [[ -n $sockets ]]; then
    pid=$("${ctl[@]}" show -p MainPID --value "${units[i]}")
    [[ $pid != 0 && $sockets != *$'\n'* && $sockets == *"pid=$pid,"* ]] || { echo "Port ${ports[i]} occupied by another service"; exit 1; }
  fi
done
if [[ ${1:-} == --rollback ]]; then
  release=$(readlink -e "$base/previous")
  [[ $release == "$base/releases/"* && -f $release/backend/dist/main.js ]]
else
  [[ $# == 0 && $(git branch --show-current) == main && -z $(git status --porcelain) ]] || { echo "Expected clean main checkout and no arguments"; exit 1; }
  before=$(git rev-parse HEAD)
  git fetch origin refs/heads/main:refs/remotes/origin/main
  git merge --ff-only origin/main
  [[ $(git rev-parse HEAD) == $(git rev-parse origin/main) ]]
  if ! git diff --quiet "$before" HEAD -- deploy.sh; then
    flock -u 9
    exec ./deploy.sh
  fi
  release=$(mktemp -d "$base/releases/$(git rev-parse --short HEAD)-XXXXXXXX")
  git archive HEAD backend website member-website admin-panel | tar -x -C "$release"

  for app in backend website member-website admin-panel; do
    (
      cd "$release/$app"
      npm ci --include=dev --no-audit --no-fund
      case $app in
        website)
          if [[ -f $base/shared/website.env ]]; then
            if grep -q '^HBN_API_BASE_URL=' "$base/shared/website.env"; then
              sed -i 's|^HBN_API_BASE_URL=.*|HBN_API_BASE_URL=https://api.hindubusinessnetwork.in/api/v1|' "$base/shared/website.env"
            else
              printf '%s\n' 'HBN_API_BASE_URL=https://api.hindubusinessnetwork.in/api/v1' >> "$base/shared/website.env"
            fi
          fi
          if [[ -s $base/shared/website.env ]]; then
            cp "$base/shared/website.env" "$release/website/.env.production"
            chmod 600 "$release/website/.env.production"
          fi
          export NEXT_PUBLIC_SITE_URL=https://hindubusinessnetwork.in
          export NEXT_PUBLIC_MEMBER_SITE_URL=https://members.hindubusinessnetwork.in
          export HBN_API_BASE_URL=https://api.hindubusinessnetwork.in/api/v1
          ;;
        member-website) export NEXT_PUBLIC_API_BASE_URL=https://members.hindubusinessnetwork.in/api/v1 ;;
        admin-panel) export NEXT_PUBLIC_API_BASE_URL=https://admin.hindubusinessnetwork.in/api/v1 ;;
      esac
      NODE_ENV=production npm run build
    )
  done
  ln -s "$base/shared/uploads" "$release/backend/uploads"
  (cd "$release/backend" && node --env-file="$base/shared/backend.env" scripts/production-indexes.cjs)
fi
if [[ -n $old && $old != "$release" ]]; then ln -sfn "$old" "$base/previous"; fi
switch_to "$release"
trap 'trap - ERR; restore; exit 1' ERR
"${ctl[@]}" restart "${units[@]}"
healthy
trap - ERR
echo "Healthy release: $release"
