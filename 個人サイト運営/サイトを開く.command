#!/bin/zsh
set -e
site_folder="$(cd -- "$(dirname -- "$0")" && pwd)"
exec /usr/bin/python3 "$site_folder/preview.py"
