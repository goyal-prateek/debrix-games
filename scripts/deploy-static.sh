#!/usr/bin/env bash
set -euo pipefail

build_directory="${1:?Pass the verified static build directory}"
: "${AWS_S3_BUCKET:?Set AWS_S3_BUCKET}"
: "${CLOUDFRONT_DISTRIBUTION_ID:?Set CLOUDFRONT_DISTRIBUTION_ID}"

# Validate the artifact before any sync can delete remote documents.
test -s "${build_directory}/index.html"
test -s "${build_directory}/404.html"
test -d "${build_directory}/_astro"
test -d "${build_directory}/images"

# Upload assets before documents. Keep previous assets available to old pages and rollback builds.
aws s3 sync "${build_directory}/_astro/" "s3://${AWS_S3_BUCKET}/_astro/" \
  --cache-control 'public,max-age=31536000,immutable' --only-show-errors
aws s3 sync "${build_directory}/images/" "s3://${AWS_S3_BUCKET}/images/" \
  --cache-control 'public,max-age=86400' --only-show-errors
aws s3 sync "${build_directory}/" "s3://${AWS_S3_BUCKET}/" \
  --delete --exclude '_astro/*' --exclude 'images/*' --exclude '_headers' \
  --cache-control 'public,max-age=0,must-revalidate' --only-show-errors

invalidation_id="$(aws cloudfront create-invalidation \
  --distribution-id "${CLOUDFRONT_DISTRIBUTION_ID}" --paths '/*' \
  --query 'Invalidation.Id' --output text)"
printf 'Waiting for CloudFront invalidation %s\n' "${invalidation_id}"
aws cloudfront wait invalidation-completed \
  --distribution-id "${CLOUDFRONT_DISTRIBUTION_ID}" --id "${invalidation_id}"
