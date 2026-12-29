#!/bin/bash
set -eu
export PYTHONPATH=tests SPARSE=1
K=.agent/skydash-kit
ARRIVE=1 DENSE='440:740:4' MARKS='612,4844' node "$K/run.mjs" capture towers ward-0-corner 4800 120 640
DENSE='116:416:4' node "$K/run.mjs" capture airport ward-2-east 720 120 640
