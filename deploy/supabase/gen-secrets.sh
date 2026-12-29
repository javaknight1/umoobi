#!/bin/sh
# Prints a fresh set of self-hosted Supabase secrets as .env lines (same method as Supabase's
# docker/utils/generate-keys.sh). Pipe it straight into Bitwarden, never into a file or the chat, e.g.:
#   sh deploy/supabase/gen-secrets.sh | <store as the "Umoobi alpha Supabase env" secure note>
# Then add SMTP_PASS (a Resend API key) and SMTP_ADMIN_EMAIL to that note. See docs/DEPLOY.md.
set -eu

b64url() { openssl enc -base64 -A | tr '+/' '-_' | tr -d '='; }
jwt() {
  h=$(printf '%s' '{"alg":"HS256","typ":"JWT"}' | b64url)
  p=$(printf '%s' "$1" | b64url)
  s=$(printf '%s' "$h.$p" | openssl dgst -binary -sha256 -hmac "$JWT_SECRET" | b64url)
  printf '%s.%s.%s' "$h" "$p" "$s"
}

JWT_SECRET=$(openssl rand -hex 32)
iat=$(date +%s)
exp=$((iat + 5 * 365 * 24 * 3600))

echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)"
echo "JWT_SECRET=$JWT_SECRET"
anon_payload='{"role":"anon","iss":"supabase","iat":'$iat',"exp":'$exp'}'
service_payload='{"role":"service_role","iss":"supabase","iat":'$iat',"exp":'$exp'}'
anon_key=$(jwt "$anon_payload")
service_key=$(jwt "$service_payload")
echo "ANON_KEY=$anon_key"
echo "SERVICE_ROLE_KEY=$service_key"
echo "DASHBOARD_PASSWORD=$(openssl rand -hex 16)"
echo "S3_PROTOCOL_ACCESS_KEY_ID=$(openssl rand -hex 16)"
echo "S3_PROTOCOL_ACCESS_KEY_SECRET=$(openssl rand -hex 32)"
