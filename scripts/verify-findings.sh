#!/usr/bin/env bash
# Re-runs the reproduction commands for the confirmed review findings against the local server (127.0.0.1:8080).
echo "# Verification of review findings ($(date -Iseconds), commit $(git rev-parse --short HEAD))"
echo "## F3 .git / docs exposure";  for p in /.git/config /docs/evidence/timing-log.txt /package.json; do curl -s -o /dev/null -w "GET $p -> %{http_code}\n" "http://127.0.0.1:8080$p"; done
echo "## F2 sibling-prefix traversal"; curl -s -o /dev/null -w "GET /..%%2Fevent-registration-checker-old%%2Fsecret.txt -> %{http_code}\n" "http://127.0.0.1:8080/..%2Fevent-registration-checker-old%2Fsecret.txt"
echo "## F8 response headers"; curl -sI http://127.0.0.1:8080/ | tr -d '\r' | grep -iE "^(HTTP|x-frame|content-security|x-content)"
echo "## F4 / F6"; node --input-type=module -e "import {register} from './src/registration.js'; import {validateRequest} from './src/validation.js'; console.log('F4 missing capacity ->', register({events:[{id:'EV-101',title:'t',status:'OPEN'}],registrations:[]},{studentId:'S2001',eventId:'EV-101',seats:'1'}).decision.code); console.log('F6 look-alike ->', validateRequest({studentId:'ſ2001',eventId:'EV-101',seats:'1'}).code, '| 0004 ->', validateRequest({studentId:'S2001',eventId:'EV-101',seats:'0004'}).code)"
echo "## F1 malformed escape"; curl -s -o /dev/null -w "GET /%% -> %{http_code}\n" "http://127.0.0.1:8080/%"; curl -s -o /dev/null -w "GET / afterwards -> %{http_code}\n" http://127.0.0.1:8080/
