import { Badge } from '@/components/admin/ui';

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent';

const TONES: Record<string, Tone> = {
  // subscriptions
  active: 'success', trialing: 'info', past_due: 'danger', unpaid: 'danger', incomplete: 'warning', paused: 'neutral', canceled: 'neutral',
  // invoices
  paid: 'success', open: 'warning', draft: 'neutral', uncollectible: 'danger', void: 'neutral',
  // contracts
  signed: 'success', pending_signature: 'warning', ended: 'neutral', cancelled: 'neutral',
  // projects
  planning: 'info', design: 'accent', development: 'accent', review: 'warning', live: 'success',
  // tickets
  in_progress: 'accent', waiting_client: 'warning', resolved: 'success', closed: 'neutral',
};

export function toneFor(status: string): Tone {
  return TONES[status] ?? 'neutral';
}

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <Badge tone={toneFor(status)}>{label}</Badge>;
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-mist">
        <span>{label}</span>
        <span className="tabular">{v} %</span>
      </div>
      <div role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-night-700">
        <div className="h-full rounded-full bg-cyan" style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}
