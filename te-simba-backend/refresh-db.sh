#!/usr/bin/env bash
#  ____     ___  _____  ____     ___  _____ __ __
# |    \   /  _]|     ||    \   /  _]/ ___/|  |  |
# |  D  ) /  [_ |   __||  D  ) /  [_(   \_ |  |  |
# |    / |    _]|  |_  |    / |    _]\__  ||  _  |
# |    \ |   [_ |   _] |    \ |   [_ /  \ ||  |  |
# |  .  \|     ||  |   |  .  \|     |\    ||  |  |
# |__|\_||_____||__|   |__|\_||_____| \___||__|__|
#                                                 ```
#  Database refresh script:
#   - [x] Loads rules from fixtures/rules JSON file
#   - [x] Compares each rule with the database
#   - [x] Updates existing rules (PUT) or creates new
#         ones (POST) as needed
#
#  Author: Cristian D. Moreno - Kyonax
#  Contact: kyonax.corp@gmail.com

set -euo pipefail

FIXTURES_FILE="fixtures/rules.json"
BACKEND_URL="http://localhost:8000/api/rules"

echo "Ø :: REFRESHING RULES VIA BACKEND ENDPOINTS FROM $FIXTURES_FILE..."
jq -c '.[]' "$FIXTURES_FILE" | while read -r rule; do
    PK=$(echo "$rule" | jq -r '.pk')
    FIELDS=$(echo "$rule" | jq -c '.fields')

    echo "Ø :: CHECKING IF RULE EXISTS..."
    HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BACKEND_URL/single/$PK/")
    if [[ "$HTTP_STATUS" == "200" ]]; then
        echo "Ø :: UPDATING EXISTING RULE pk=$PK..."
        curl -s -X PUT "$BACKEND_URL/$PK/" \
            -H "Content-Type: application/json" \
            -d "$FIELDS" \
            | jq
    else
        echo "Ø :: CREATING NEW RULE pk=$PK..."
        curl -s -X POST "$BACKEND_URL/" \
            -H "Content-Type: application/json" \
            -d "$FIELDS" \
            | jq
    fi
done

echo "Ø :: RULES REFRESH COMPLETE"
echo "Ø :: INFO - YOU CAN NOW REFRESH THE BROWSER!"
