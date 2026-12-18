#!/bin/sh
# Apply each recipe independently so two examples never share a modified base.
set -eu
project_dir=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
work_dir=$(mktemp -d)
trap 'rm -rf -- "$work_dir"' EXIT
for recipe in "$project_dir"/templates/*.patch; do
    name=$(basename "$recipe" .patch)
    sample="$work_dir/$name"
    mkdir -p "$sample"
    cp -R "$project_dir/dist" "$sample/"
    (cd "$sample" && git apply --check "$recipe" && git apply "$recipe")
    for script in "$sample"/dist/*.js; do node --check "$script"; done
    echo "$name"
    node "$project_dir/tools/check-content.cjs" "$sample"
done
