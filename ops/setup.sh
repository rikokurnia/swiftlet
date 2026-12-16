#!/bin/bash
set -eu
umask 077
cd /home/swiftlet
export TMPDIR=$HOME
units=$HOME/.config/systemd/user
mkdir -p "$units"
for n in 1 2; do
  dir=node$n
  mkdir -p "$dir/ckb"
  test -e "$dir/ckb/key" || openssl rand -hex 32 > "$dir/ckb/key"
  test -e "$dir/password" || echo "FIBER_SECRET_KEY_PASSWORD=$(openssl rand -hex 32)" > "$dir/password"
  port=$((8227+n))
  sed -e "s@0.0.0.0/tcp/8228@0.0.0.0/tcp/$port@" \
    -e "s@127.0.0.1:8227@127.0.0.1:$((8217+10*n))@" \
    -e "s@^  rpc_url:.*@  rpc_url: https://testnet.ckb.dev/rpc@" \
    -e "/^  announced_addrs:/a\    - /ip4/43.134.170.239/tcp/$port" \
    -e '/^  udt_whitelist:/,/^services:/{ /^services:/!d; }' bin/config/testnet/config.yml > "$dir/config.yml"
done
for name in node1 node2 bridge; do
  exec_line="%h/bin/fnn -d %h/$name -c %h/$name/config.yml"
  if [[ $name == bridge ]]; then exec_line="%h/bin/node server.mjs"; fi
  cat > "$units/swiftlet-$name.service" <<EOF
[Unit]
Description=Swiftlet $name
StartLimitBurst=4
StartLimitIntervalSec=120
[Service]
WorkingDirectory=%h/$name
UMask=0077
Environment=RUST_LOG=warn TMPDIR=%h FIBER_AUTO_ACCEPT_CHANNEL_CKB_FUNDING_AMOUNT=0
EnvironmentFile=-%h/$name/password
ExecStart=$exec_line
Restart=on-failure
RestartSec=10
Nice=10
CPUQuota=30%
MemoryHigh=300M
MemoryMax=400M
TasksMax=96
LogRateLimitIntervalSec=30
LogRateLimitBurst=50
NoNewPrivileges=yes
LimitCORE=0
[Install]
WantedBy=default.target
EOF
done
systemctl --user daemon-reload
systemctl --user enable --now swiftlet-node{1,2}
for key in signer vault token; do
  test -e "bridge/$key" || openssl rand -hex 32 > "bridge/$key"
done
