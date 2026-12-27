#!/usr/bin/env bash
# Nightly PostgreSQL backup for RoomMate production VM only.
# Security:
#   - Set permissions: chmod 700 /opt/roommate/backup-db.sh
#   - Keep /opt/roommate/.env at chmod 600 (credentials are never hardcoded here)
#   - Ensure OCI Object Storage bucket is strictly PRIVATE
#   - Set BACKUP_ENCRYPT_PASSPHRASE in .env to encrypt dumps before upload

set -euo pipefail

DEPLOY_DIR="${DEPLOY_DIR:-/opt/roommate}"
ENV_FILE="${DEPLOY_DIR}/.env"
COMPOSE_FILE="${DEPLOY_DIR}/docker-compose.prod.yml"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "ERROR: ${ENV_FILE} not found" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "${ENV_FILE}"
set +a

BACKUP_DIR="${BACKUP_DIR:-${DEPLOY_DIR}/backups}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BACKUP_FILE="${BACKUP_DIR}/roommate-${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

echo "[${TIMESTAMP}] Starting PostgreSQL backup..."
docker compose -f "${COMPOSE_FILE}" exec -T postgres \
  pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" --clean --if-exists \
  | gzip -9 > "${BACKUP_FILE}"

chmod 600 "${BACKUP_FILE}"

UPLOAD_FILE="${BACKUP_FILE}"
if [[ -n "${BACKUP_ENCRYPT_PASSPHRASE:-}" ]]; then
  if ! command -v gpg >/dev/null 2>&1; then
    echo "ERROR: BACKUP_ENCRYPT_PASSPHRASE is set but gpg is not installed" >&2
    exit 1
  fi
  ENCRYPTED_FILE="${BACKUP_FILE}.gpg"
  gpg --batch --yes --symmetric --cipher-algo AES256 \
    --passphrase "${BACKUP_ENCRYPT_PASSPHRASE}" \
    --output "${ENCRYPTED_FILE}" "${BACKUP_FILE}"
  rm -f "${BACKUP_FILE}"
  chmod 600 "${ENCRYPTED_FILE}"
  UPLOAD_FILE="${ENCRYPTED_FILE}"
fi

if [[ -n "${OCI_BACKUP_BUCKET:-}" ]]; then
  if ! command -v oci >/dev/null 2>&1; then
    echo "ERROR: OCI_BACKUP_BUCKET is set but oci CLI is not installed" >&2
    exit 1
  fi
  OBJECT_NAME="$(basename "${UPLOAD_FILE}")"
  oci os object put \
    --bucket-name "${OCI_BACKUP_BUCKET}" \
    --name "${OBJECT_NAME}" \
    --file "${UPLOAD_FILE}" \
    --no-overwrite
  echo "[${TIMESTAMP}] Uploaded ${OBJECT_NAME} to private bucket ${OCI_BACKUP_BUCKET}"
else
  echo "[${TIMESTAMP}] WARNING: OCI_BACKUP_BUCKET not set; kept local backup only at ${UPLOAD_FILE}" >&2
fi

find "${BACKUP_DIR}" -type f -name "roommate-*.sql.gz*" -mtime +"${BACKUP_RETENTION_DAYS}" -delete
echo "[${TIMESTAMP}] Backup complete (retention: ${BACKUP_RETENTION_DAYS} days)"
