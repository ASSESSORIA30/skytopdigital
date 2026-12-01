import 'server-only';

/** Server-side feature detection. Every integration degrades gracefully when not configured. */
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
  resendApiKey: process.env.RESEND_API_KEY ?? '',
  emailFrom: process.env.EMAIL_FROM ?? 'SkyTopDigital <hola@skytopdigital.com>',
  salesNotifyEmail: process.env.SALES_NOTIFY_EMAIL ?? '',
  whatsappToken: process.env.WHATSAPP_TOKEN ?? '',
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? '',
  aiModel: process.env.AI_MODEL ?? 'anthropic/claude-sonnet-5-5',
  cronSecret: process.env.CRON_SECRET ?? '',
};

export const features = {
  supabase: Boolean(env.supabaseUrl && env.supabaseAnonKey),
  supabaseAdmin: Boolean(env.supabaseUrl && env.supabaseServiceKey),
  // Hard safety rule: only Stripe TEST keys are accepted until live billing is explicitly authorised.
  stripe: env.stripeSecretKey.startsWith('sk_test_'),
  stripeLiveKeyRejected: env.stripeSecretKey.startsWith('sk_live_') || env.stripeSecretKey.startsWith('rk_live_'),
  email: Boolean(env.resendApiKey),
  whatsapp: Boolean(env.whatsappToken && env.whatsappPhoneNumberId),
  // On Vercel the AI Gateway authenticates with OIDC; locally an API key is needed.
  ai: Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN),
};
