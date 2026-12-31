#!/usr/bin/env bash
# Phase 12 - Production Docker smoke test
# Usage: BASE_URL=http://localhost:8000 bash scripts/smoke-test.sh

set -uo pipefail

BASE_URL="${BASE_URL:-http://localhost:8000}"
BASE_URL="${BASE_URL%/}"

PASS=0
FAIL=0
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

ok() {
    PASS=$((PASS + 1))
    echo "[PASS] $1"
}

bad() {
    FAIL=$((FAIL + 1))
    echo "[FAIL] $1"
}

check() {
    local expected="$1"
    local actual="$2"
    local label="$3"

    if [ "$expected" = "$actual" ]; then
        ok "$label ($actual)"
    else
        bad "$label (expected $expected, received $actual)"
    fi
}

request() {
    local method="$1"
    local path="$2"
    local token="${3:-}"
    local body="${4:-}"
    local idem="${5:-}"

    local args=(-sS -o "$TMP/body" -w '%{http_code}'
                -X "$method" "$BASE_URL$path")

    if [ -n "$token" ]; then
        args+=(-H "Authorization: Bearer $token")
    fi

    if [ -n "$body" ]; then
        args+=(-H 'Content-Type: application/json' -d "$body")
    fi

    if [ -n "$idem" ]; then
        args+=(-H "Idempotency-Key: $idem")
    fi

    curl "${args[@]}" 2>"$TMP/curl-error" || echo "000"
}

field() {
    python3 -c "import json,sys; print(json.load(sys.stdin)$1)" \
        < "$TMP/body" 2>/dev/null
}

echo
echo "========================================"
echo " BANK APPLICATION - PHASE 12 SMOKE TEST"
echo "========================================"
echo "Target: $BASE_URL"
echo

read -r -p "ADMIN email: " ADMIN_EMAIL
read -r -s -p "ADMIN password: " ADMIN_PASSWORD
echo

echo
echo "1. HEALTH AND AUTHENTICATION"

STATUS=$(request GET /api/health)
check 200 "$STATUS" "Public API health"

STATUS=$(request GET /api/v1/accounts)
check 401 "$STATUS" "Unauthenticated account access"

STATUS=$(request GET /api/v1/accounts invalid-token)
check 401 "$STATUS" "Invalid JWT rejected"

echo
echo "2. ADMIN LOGIN"

LOGIN_BODY=$(python3 -c \
'import json,sys; print(json.dumps({"email":sys.argv[1],"password":sys.argv[2]}))' \
"$ADMIN_EMAIL" "$ADMIN_PASSWORD")

STATUS=$(request POST /api/v1/auth/login "" "$LOGIN_BODY")
check 200 "$STATUS" "ADMIN login"

ADMIN_TOKEN=$(field "['token']")

unset ADMIN_PASSWORD LOGIN_BODY

if [ -z "$ADMIN_TOKEN" ]; then
    echo "[STOP] ADMIN token unavailable. Cannot continue safely."
    exit 1
fi

echo
echo "3. TEMPORARY CUSTOMER REGISTRATION"

SUFFIX="$(date +%s)-$$"
CUSTOMER_EMAIL="smoke-$SUFFIX@example.test"
CUSTOMER_NAME="Smoke Test Customer"

REGISTER_BODY=$(python3 -c \
'import json,sys; print(json.dumps({"name":sys.argv[1],"email":sys.argv[2],"password":"SmokeTestPass123!"}))' \
"$CUSTOMER_NAME" "$CUSTOMER_EMAIL")

STATUS=$(request POST /api/v1/auth/register "" "$REGISTER_BODY")
check 201 "$STATUS" "Register temporary CUSTOMER"

CUSTOMER_TOKEN=$(field "['token']")
CUSTOMER_ID=$(field "['customer']['id']")

unset REGISTER_BODY

if [ -z "$CUSTOMER_TOKEN" ] || [ -z "$CUSTOMER_ID" ]; then
    echo "[STOP] CUSTOMER registration failed. Cannot continue safely."
    exit 1
fi

echo
echo "4. ROLE-BASED ACCESS CONTROL"

STATUS=$(request GET /api/v1/accounts "$CUSTOMER_TOKEN")
check 200 "$STATUS" "CUSTOMER can read accounts"

STATUS=$(request POST /api/v1/transactions/deposit "$CUSTOMER_TOKEN" \
'{"accountNumber":"invalid","amount":100}')
check 403 "$STATUS" "CUSTOMER cannot deposit"

STATUS=$(request POST /api/v1/transactions/withdraw "$CUSTOMER_TOKEN" \
'{"accountNumber":"invalid","amount":100}')
check 403 "$STATUS" "CUSTOMER cannot withdraw"

STATUS=$(request DELETE /api/v1/accounts/invalid "$CUSTOMER_TOKEN")
check 403 "$STATUS" "CUSTOMER cannot delete accounts"

STATUS=$(request GET /api/v1/reports/totals-by-type "$CUSTOMER_TOKEN")
check 403 "$STATUS" "CUSTOMER cannot access reports"

STATUS=$(request GET /api/v1/reports/totals-by-type "$ADMIN_TOKEN")
check 200 "$STATUS" "ADMIN can access reports"

echo
echo "5. ACCOUNT OPERATIONS"

ACCOUNT_BODY=$(python3 -c \
'import json,sys; print(json.dumps({"customer":{"id":sys.argv[1],"name":sys.argv[2],"email":sys.argv[3]},"accountType":"SAVINGS","initialDeposit":5000}))' \
"$CUSTOMER_ID" "$CUSTOMER_NAME" "$CUSTOMER_EMAIL")

STATUS=$(request POST /api/v1/accounts "$ADMIN_TOKEN" "$ACCOUNT_BODY")
check 201 "$STATUS" "Create first savings account"

ACCOUNT_ONE=$(field "['accountNumber']")

if [ -z "$ACCOUNT_ONE" ]; then
    echo "[STOP] First account creation failed."
    exit 1
fi

STATUS=$(request GET "/api/v1/accounts/$ACCOUNT_ONE" "$ADMIN_TOKEN")
check 200 "$STATUS" "Read first account"

STATUS=$(request POST /api/v1/transactions/deposit "$ADMIN_TOKEN" \
"{\"accountNumber\":\"$ACCOUNT_ONE\",\"amount\":500}")
check 200 "$STATUS" "Deposit 500"

STATUS=$(request POST /api/v1/transactions/deposit "$ADMIN_TOKEN" \
"{\"accountNumber\":\"$ACCOUNT_ONE\",\"amount\":-1}")
check 400 "$STATUS" "Reject negative deposit"

STATUS=$(request POST /api/v1/transactions/withdraw "$ADMIN_TOKEN" \
"{\"accountNumber\":\"$ACCOUNT_ONE\",\"amount\":6000}")
check 422 "$STATUS" "Reject withdrawal below savings minimum"



echo
echo "6. TRANSFER AND IDEMPOTENCY"

CUSTOMER_TWO_ID="SMOKE-$SUFFIX-B"
CUSTOMER_TWO_EMAIL="smoke-$SUFFIX-b@example.test"

ACCOUNT_TWO_BODY=$(python3 -c \
'import json,sys; print(json.dumps({"customer":{"id":sys.argv[1],"name":"Smoke Test B","email":sys.argv[2]},"accountType":"SAVINGS","initialDeposit":3000}))' \
"$CUSTOMER_TWO_ID" "$CUSTOMER_TWO_EMAIL")

STATUS=$(request POST /api/v1/accounts "$ADMIN_TOKEN" "$ACCOUNT_TWO_BODY")
check 201 "$STATUS" "Create second savings account"

ACCOUNT_TWO=$(field "['accountNumber']")

if [ -z "$ACCOUNT_TWO" ]; then
    echo "[STOP] Second account creation failed."
    exit 1
fi

IDEM_KEY="smoke-idem-$SUFFIX"

TRANSFER_BODY=$(python3 -c \
'import json,sys; print(json.dumps({"fromAccount":sys.argv[1],"toAccount":sys.argv[2],"amount":200}))' \
"$ACCOUNT_ONE" "$ACCOUNT_TWO")

STATUS=$(request POST /api/v1/transactions/transfer \
"$CUSTOMER_TOKEN" "$TRANSFER_BODY" "$IDEM_KEY")
check 200 "$STATUS" "First customer transfer"

STATUS=$(request POST /api/v1/transactions/transfer \
"$CUSTOMER_TOKEN" "$TRANSFER_BODY" "$IDEM_KEY")
check 200 "$STATUS" "Idempotent transfer retry"

CHANGED_BODY=$(python3 -c \
'import json,sys; print(json.dumps({"fromAccount":sys.argv[1],"toAccount":sys.argv[2],"amount":201}))' \
"$ACCOUNT_ONE" "$ACCOUNT_TWO")

STATUS=$(request POST /api/v1/transactions/transfer \
"$CUSTOMER_TOKEN" "$CHANGED_BODY" "$IDEM_KEY")
check 409 "$STATUS" "Reject changed request with reused key"

STATUS=$(request GET "/api/v1/accounts/$ACCOUNT_ONE" "$ADMIN_TOKEN")
BALANCE=$(field "['balance']")

if python3 -c "import sys; sys.exit(0 if abs(float('$BALANCE') - 5300.0) < 0.01 else 1)" 2>/dev/null; then
    ok "Idempotency preserves balance ($BALANCE)"
else
    bad "Idempotency balance (expected 5300, received $BALANCE)"
fi

STATUS=$(request DELETE "/api/v1/accounts/$ACCOUNT_ONE" "$ADMIN_TOKEN")
check 204 "$STATUS" "Delete non-zero account"
echo
echo "7. FRONTEND"

STATUS=$(request GET /index.html)
check 200 "$STATUS" "SPA index page"

STATUS=$(request GET /api/bankApi.js)
check 200 "$STATUS" "Frontend API module"

echo
echo "========================================"
printf " PASS: %d    FAIL: %d\n" "$PASS" "$FAIL"
echo "========================================"

if [ "$PASS" -eq 24 ] && [ "$FAIL" -eq 0 ]; then
    echo "PHASE 12 SMOKE TEST SUCCESS"
    exit 0
else
    echo "PHASE 12 SMOKE TEST FAILED"
    exit 1
fi
