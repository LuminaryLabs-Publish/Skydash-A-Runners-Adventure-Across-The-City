#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p ../renders ../proof
blender -b --factory-startup -t 7 --python-exit-code 1 -P verify.py -- factories/"$1".nexus >../proof/"$1".log 2>&1
python3 sheet.py "$1"
