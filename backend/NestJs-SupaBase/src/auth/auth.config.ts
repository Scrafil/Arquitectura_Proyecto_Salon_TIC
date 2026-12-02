export function getJwtSecret(): string {
  const secret =
    process.env.JWT_SECRET ??
    (process.env.NODE_ENV === 'production'
      ? undefined
      : 'local-development-secret-change-before-deployment');

  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters');
  }

  return secret;
}
