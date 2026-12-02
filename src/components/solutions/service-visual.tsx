import { getTranslations } from 'next-intl/server';
import { BrowserWindow, ChatScreen, DashCard, MiniSite, Phone, Toast, cx } from '@/components/aero/mockups';
import type { Service } from '@/content/services';

/**
 * Floating glass interfaces that show what each service builds. Purely illustrative (labelled demo),
 * hidden from assistive tech, CSS-only motion (neutralised by prefers-reduced-motion).
 */
export async function ServiceVisual({ kind, className }: { kind: Service['key']; className?: string }) {
  const t = await getTranslations('services.mock');
  const frame = cx('relative h-[20rem] sm:h-[28rem] lg:h-[32rem]', className);

  if (kind === 'web') {
    return (
      <div aria-hidden className={frame}>
        <div className="absolute left-0 top-[6%] w-[88%] max-w-[30rem]">
          <BrowserWindow url="studio.demo"><MiniSite headline={t('webHeadline')} /></BrowserWindow>
        </div>
        <div className="absolute bottom-[4%] right-0 hidden w-[40%] max-w-[13rem] rotate-[4deg] sm:block">
          <BrowserWindow url="m.studio.demo"><MiniSite headline={t('webToast')} tone="navy" /></BrowserWindow>
        </div>
        <div className="absolute bottom-[14%] left-[4%]"><Toast className="aero-float" title={t('webToast')} sub={t('webToastSub')} /></div>
      </div>
    );
  }

  if (kind === 'crm') {
    const cols = t.raw('crmCols') as string[];
    return (
      <div aria-hidden className={frame}>
        <div className="absolute left-0 top-[4%] w-[90%] max-w-[30rem]">
          <BrowserWindow url="crm.demo">
            <div className="grid grid-cols-3 gap-2 bg-linear-to-b from-sky-50 to-white p-3">
              {cols.map((c, i) => (
                <div key={c} className="rounded-xl bg-white/80 p-2 ring-1 ring-sky-100">
                  <p className="flex items-center justify-between text-[10px] font-semibold text-ink">{c}<span className="rounded-full bg-sky-100 px-1.5 text-electric-ink">{3 - i}</span></p>
                  {Array.from({ length: 3 - i }, (_, k) => (
                    <div key={k} className="mt-2 rounded-lg bg-sky-50 p-2">
                      <span className="block h-1.5 w-[70%] rounded-full bg-ink/20" />
                      <span className="mt-1.5 block h-1.5 w-[45%] rounded-full bg-electric/40" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </BrowserWindow>
        </div>
        <div className="absolute bottom-0 right-0 w-[52%] max-w-[15rem]"><DashCard title={t('crmTitle')} label={t('crmLabel')} value="24" demo={t('demo')} /></div>
        <div className="absolute bottom-[30%] left-[2%]"><Toast className="aero-float" title={t('crmToast')} sub={t('crmToastSub')} /></div>
      </div>
    );
  }

  if (kind === 'automation') {
    const steps = t.raw('flowSteps') as string[];
    return (
      <div aria-hidden className={frame}>
        <div className="absolute left-0 top-[4%] w-[80%] max-w-[24rem]">
        <div className="glass glass-rim rounded-[1.4rem] p-5">
          <p className="flex items-center justify-between text-xs font-semibold text-ink">{t('flowTitle')}<span className="rounded-full bg-sky-100 px-2 py-0.5 text-[9px] font-medium text-electric-ink">{t('demo')}</span></p>
          <ol className="relative mt-4 space-y-3">
            <span className="absolute bottom-4 left-[0.95rem] top-4 w-[2px] rounded-full bg-linear-to-b from-electric to-sky-200" />
            {steps.map((s, i) => (
              <li key={s} className="aero-pop relative flex items-center gap-3 rounded-xl bg-white/80 p-2.5 shadow-sm" style={{ animationDelay: `${0.3 + i * 0.35}s` }}>
                <span className="tabular grid h-6 w-6 shrink-0 place-items-center rounded-full bg-action text-[10px] font-semibold text-white">{i + 1}</span>
                <span className="text-[12px] text-ink">{s}</span>
              </li>
            ))}
          </ol>
        </div>
        </div>
        <div className="absolute bottom-0 right-0 w-[50%] max-w-[14rem]"><DashCard title={t('flowTitle')} label={t('flowToast')} value="4/4" demo={t('demo')} /></div>
        <div className="absolute bottom-[34%] right-[6%] hidden sm:flex"><Toast className="aero-float" title={t('flowToast')} sub={t('flowToastSub')} /></div>
      </div>
    );
  }

  const chat = [
    { me: true, text: t('chat1') },
    { me: false, text: t('chat2') },
    { me: true, text: t('chat3') },
  ];
  return (
    <div aria-hidden className={frame}>
      <div className="absolute left-0 top-[8%] w-[70%] max-w-[22rem]">
        <BrowserWindow url="assistent.demo"><MiniSite headline={t('webHeadline')} tone="ice" /></BrowserWindow>
      </div>
      <div className="absolute right-[2%] top-0 w-[11.5rem] sm:w-[13rem]">
        <Phone className="aero-float"><ChatScreen name={t('aiName')} messages={chat} typing={t('typing')} demo={t('demo')} /></Phone>
      </div>
      <div className="absolute bottom-[4%] left-[6%]"><Toast title={t('aiToast')} sub={t('aiToastSub')} /></div>
    </div>
  );
}
