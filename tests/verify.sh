#!/bin/sh
# Battery for realm-business-vocabulary. The vocabulary holds no data, so what it must prove is
# that its declarations say what the realms filling them, and the models reading them, rely on.
# Each check reads types/vocabulary.yml; it needs no appliance.
#
#   sh tests/verify.sh
set -e
DIR="$(dirname "$0")/.."
python3 - "$DIR/types/vocabulary.yml" <<'PY'
import sys, yaml
types = {t["name"]: t for t in yaml.safe_load(open(sys.argv[1]))}
fail = 0
def check(name, ok, detail=""):
    global fail
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else ": " + detail))
    if not ok: fail = 1
def desc(v): return v if isinstance(v, str) else (v or {}).get("description", "")
s = types["BillingSubscription"]
end = desc(s["properties"]["periodEndsOn"]).lower()
whole = " ".join(s["description"].split()).lower()
print("== a renewal is the next period's START ==")
# A period end read as the renewal is a day early, and only right for the current period.
check("periodEndsOn is the last day of the period", "last day" in end, end)
check("periodEndsOn is not called the renewal", "not the renewal" in end and "next renewal" not in end, end)
check("periodEndsOn says the renewal is the day after", "day after" in end, end)
check("the type counts renewals as period starts", "period start" in whole and "every period end" not in whole, whole)
check("the type states the anchor and the short-month clamp", "anchor" in whole and "short month" in whole, whole)
sys.exit(fail)
PY
echo "ALL CHECKS PASS"
