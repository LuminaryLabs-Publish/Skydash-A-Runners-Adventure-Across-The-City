#!/bin/bash
set -eu
export PYTHONPATH=tests PYTHONDONTWRITEBYTECODE=1
python3 nfstage.py index.html dist
python3 tests/60/package.py
python3 tests/60/host.py ../web60 proof/v60/iframe
