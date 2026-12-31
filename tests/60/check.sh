#!/bin/bash
set -eu
mkdir -p proof/v60
: >proof/v60/checks.log
: >proof/v60/suites.log
for test in 'node tests/60/profile-contract.mjs' 'node tests/60/rewards.mjs' 'node tests/60/style.mjs' 'node tests/60/continuity.mjs' 'node tests/migration53.mjs' 'npm run test:52' 'node tests/art52.mjs' 'node tests/paths52.mjs' 'node tests/camera52.mjs' 'npm test' 'npm run test:50' 'npm run test:51' 'node tests/edge51.mjs' 'node tests/contacts51.mjs' 'npm run test:48' 'npm run test:calendar' 'node tests/system4.mjs' 'node tests/hour4.mjs' 'node tests/trials.mjs';do
 echo TEST "$test" >>proof/v60/suites.log; if $test >>proof/v60/suites.log 2>&1;then echo PASS "$test";else echo FAIL "$test";fi >>proof/v60/checks.log
done
cat proof/v60/checks.log
! grep -q FAIL proof/v60/checks.log
