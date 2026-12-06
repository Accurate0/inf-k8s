#!/usr/bin/env bash
set -euo pipefail

patches="$(cd "$(dirname "$0")" && pwd)"
out="$(dirname "$patches")/.patched"

sha256() {
  if command -v sha256sum >/dev/null; then sha256sum "$@"; else shasum -a 256 "$@"; fi
}

for patch in "$patches"/*.patch; do
  name="$(basename "$patch" .patch)"
  crate="${name%%+*}"
  version="${name#*+}"
  dir="$out/$crate"
  stamp="$(cat "$patches/$name.sha256" "$patch" | sha256 | cut -d' ' -f1)"

  if [ -f "$dir/.stamp" ] && [ "$(cat "$dir/.stamp")" = "$stamp" ]; then
    continue
  fi

  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT

  curl -sSfL -o "$tmp/crate.tar.gz" "https://static.crates.io/crates/$crate/$crate-$version.crate"
  echo "$(cat "$patches/$name.sha256")  $tmp/crate.tar.gz" | sha256 -c - >/dev/null
  tar -xzf "$tmp/crate.tar.gz" -C "$tmp"
  patch -s -p1 -d "$tmp/$crate-$version" < "$patch"

  rm -rf "$dir"
  mkdir -p "$out"
  mv "$tmp/$crate-$version" "$dir"
  echo "$stamp" > "$dir/.stamp"
  echo "patched $crate $version"
done
