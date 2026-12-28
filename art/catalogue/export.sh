#!/bin/bash
# Rebuilds data/catalogue.json from the app's own library files.
#   bash art/catalogue/export.sh [path to akshara-ios]
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
app="${1:-$here/../../../Akshara/akshara-ios}/Akshara"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cp "$here/export.swift" "$work/main.swift"
sources=("$app"/Reading/Feelings.swift "$app"/Reading/Daily.swift "$app"/Reading/ReadingStore.swift
         "$app"/DesignSystem/Language.swift "$app"/DesignSystem/SanskritScript.swift
         "$app"/Copy/Copy.swift "$app"/Auth/AuthModels.swift)
while IFS= read -r file; do sources+=("$file"); done < <(find "$app/Library" -name '*.swift' ! -name '._*' ! -name AgeGate.swift)
(cd "$work" && swiftc -swift-version 5 -Onone -D DEBUG -module-name Export main.swift "${sources[@]}" -o export)
# (debug, because a release build looks for its texts inside the app bundle)
AKSHARA_TEXTS_DIR="$app/Resources/Texts" "$work/export" "$here/../../data/catalogue.json"
