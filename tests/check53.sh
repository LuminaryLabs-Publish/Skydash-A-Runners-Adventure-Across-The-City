#!/bin/bash
set -eu
mkdir -p proof/v53
: >proof/v53/checks.log
: >proof/v53/suites.log
for test in 'npm run test:52' 'node tests/art52.mjs' 'node tests/paths52.mjs' 'node tests/camera52.mjs' 'npm test' 'npm run test:50' 'npm run test:51' 'node tests/edge51.mjs' 'node tests/contacts51.mjs' 'npm run test:48' 'npm run test:calendar' 'node tests/system4.mjs' 'node tests/hour4.mjs' 'node tests/trials.mjs';do
 echo TEST "$test" >>proof/v53/suites.log; if $test >>proof/v53/suites.log 2>&1;then echo PASS "$test";else echo FAIL "$test";fi >>proof/v53/checks.log
done
cat proof/v53/checks.log
! grep -q FAIL proof/v53/checks.log
