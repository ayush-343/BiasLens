/**
 * Validates the x-biaslens-admin-secret (or legacy x-biasly-admin-secret) header against the BIASLENS_ADMIN_SECRET env var.
 * Returns true if the secret is present and matches.
 */
export function validateAdminSecret(request: Request): boolean {
  const secret = request.headers.get("x-biaslens-admin-secret") || request.headers.get("x-biasly-admin-secret");
  const expected = process.env.BIASLENS_ADMIN_SECRET || process.env.BIASLY_ADMIN_SECRET;

  if (!expected) {
    console.error("[auth] BIASLENS_ADMIN_SECRET env var is not set");
    return false;
  }

  return !!secret && secret === expected;
}
