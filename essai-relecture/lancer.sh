#!/usr/bin/env bash
# Temporaire : 7 bugs que les tests ne voient pas et 4 PR telles quelles, 2 à la fois.
set -u
git config user.name essai; git config user.email essai@localhost
W=$GITHUB_WORKSPACE; mkdir -p /tmp/cas
declare -A B=([21]=2530f28 [23]=5cf1918 [24]=510d437 [25]=fa1effc [26]=3e76bf4 [27]=3e76bf4 [28]=5f4fb9b [29]=207e9da [30]=bc946e1)
declare -A P=([m01]=24 [m02]=24 [m03]=24 [m04]=25 [m05]=26 [m06]=26 [m07]=28 [m08]=28 [m09]=29 [m10]=29 [m11]=30 [m12]=30)
for n in "${!B[@]}"; do git fetch -q origin "refs/pull/$n/head:refs/essai/pr$n"; done
for n in "${!B[@]}"; do git worktree add -q --detach "/tmp/cas/pr$n" "refs/essai/pr$n"; echo "pr$n ${B[$n]}"; done > /tmp/liste
for m in "${!P[@]}"; do n=${P[$m]}; d=/tmp/cas/$m; git worktree add -q --detach "$d" "refs/essai/pr$n"
  git -C "$d" apply "$W/essai-relecture/$m.patch" && git -C "$d" commit -qam essai; echo "$m ${B[$n]}"; done >> /tmp/liste
for c in m03 m11 pr30 m09 m12 pr28 m05 m06 pr29 m10 pr24; do grep "^$c " /tmp/liste; done |
  xargs -P 2 -L 1 bash -c 'cd /tmp/cas/$0 && timeout 1600 node $GITHUB_WORKSPACE/essai-relecture/cas.mjs $0 $1 2>&1 | sed "s/^/[$0] /"'
