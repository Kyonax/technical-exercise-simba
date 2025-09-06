#!/bin/sh
#    ___  ____   ______  ____   __ __
#   /  _]|    \ |      ||    \ |  |  |
#  /  [_ |  _  ||      ||  D  )|  |  |
# |    _]|  |  ||_|  |_||    / |  ~  |
# |   [_ |  |  |  |  |  |    \ |___, |     __
# |     ||  |  |  |  |  |  .  \|     |    |  |
# |_____||__|__|  |__|  |__|\_||____/     |__|
#                                             ```
#  Initialization script for setting up PostgreSQL:
#   - [x] Configures the database
#   - [x] Runs all pending migrations
#   - [x] Loads default fixtures into the database
#
#  Author: Cristian D. Moreno - Kyonax
#  Contact: kyonax.corp@gmail.com

set -e

echo "Ø :: WAITING FOR POSTGRES..."
MAX_WAIT=60
COUNT=0
while ! pg_isready -h "${DB_HOST:-db}" -p "${DB_PORT:-5432}" -U "${POSTGRES_USER:-forms_user}" > /dev/null 2>&1; do
  sleep 1
  COUNT=$((COUNT+1))
  if [ $COUNT -ge $MAX_WAIT ]; then
    echo "Ø :: ERROR_ENTRY - POSTGRES DID NOT BECOME READY IN TIME!"
    exit 1
  fi
done
echo "Ø :: SUCCESS - POSTGRES IS READY!"

if [ ! -d "rules/migrations" ] || [ -z "$(ls -A rules/migrations)" ]; then
  echo "Ø :: INFO - NO MIGRATIONS FOUND FOR 'RULES', GENERATING..."
  python manage.py makemigrations rules
fi

echo "Ø :: APPLYING MIGRATIONS..."
python manage.py migrate --noinput

if [ -d "fixtures" ]; then
  echo "Ø :: LOADING FIXTURES..."
  for fixture in fixtures/*.json; do
    echo "Ø :: LOADING $fixture..."
    python manage.py loaddata "$fixture"
  done
fi

# START GUNICORN SERVER
exec gunicorn backend_project.wsgi:application --bind 0.0.0.0:8000
