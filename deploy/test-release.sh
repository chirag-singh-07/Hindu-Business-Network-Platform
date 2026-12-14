#!/usr/bin/env bash
# Run from the repository root with Bash. Simulate external services only.
set -eu
bash -n deploy.sh
# Reuse the actual preflight and activation functions without modifying a host.
eval "$(sed -n '/^ctl=/,/^paths=/p; /^healthy()/,/^}/p; /^restore()/,/^}/p' deploy.sh)"
preflight=$(sed -n '/^for i in 0 1 2 3; do/,/^done$/p' deploy.sh)
ss(){ echo "users:((node,pid=$listener,fd=3))"; }
systemctl(){
  case "$2" in
    show) echo 1234 ;;
    restart) echo "restart $*" ;;
    is-active) [[ $active == stable ]] ;;
  esac
}
curl(){ return 0; }
sleep(){ :; }
listener=1234
eval "$preflight"
listener=91234
if (eval "$preflight"); then echo 'Unexpected port acceptance'; exit 1; fi
old=stable
release=broken
switch_to(){ active=$1; echo "activated $active"; }
activation=$(sed -n '/^switch_to "\$release"/,$p' deploy.sh)
set +e
log=$(set -Ee; eval "$activation")
rc=$?
set -e
[[ $rc == 1 ]]
[[ $log == *'Previous release restored'* ]]
echo 'Port guard and health rollback simulation passed'
