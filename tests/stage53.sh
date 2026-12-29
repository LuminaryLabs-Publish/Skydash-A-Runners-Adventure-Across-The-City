#!/bin/bash
set -eu
export PYTHONPATH=tests
python3 nfstage.py index.html dist
python3 tests/package53.py
python3 tests/host53.py ../candidate53 proof/v53/iframe
