#!/usr/bin/env bash
# Deploy the tokenomics demo to Google Cloud Run.
# Prereqs: gcloud CLI authenticated (`gcloud auth login`) and a project set
# (`gcloud config set project YOUR_PROJECT`). Cloud Run + Cloud Build APIs enabled.
set -euo pipefail

SERVICE="${SERVICE:-tokenomics-demo}"
REGION="${REGION:-us-central1}"

echo "Deploying '$SERVICE' to Cloud Run in $REGION ..."
gcloud run deploy "$SERVICE" \
  --source . \
  --region "$REGION" \
  --allow-unauthenticated \
  --port 8080

echo "Done. The service URL is printed above."
