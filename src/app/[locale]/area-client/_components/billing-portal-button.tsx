import { Button } from '@/components/admin/ui';

/** Plain form POST: works without JavaScript and keeps the Stripe call on the server. */
export function BillingPortalButton({ locale, label }: { locale: string; label: string }) {
  return (
    <form action="/api/stripe/portal" method="post">
      <input type="hidden" name="locale" value={locale} />
      <Button type="submit">{label}</Button>
    </form>
  );
}
