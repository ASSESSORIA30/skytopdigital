/**
 * The site is "live" only when the owner explicitly sets SITE_LIVE=true (after approving the launch
 * and connecting the final domain). Until then, every deployment — including Vercel "production"
 * deployments on *.vercel.app — is a non-indexable preview.
 */
export const isLiveSite = process.env.SITE_LIVE === 'true';
