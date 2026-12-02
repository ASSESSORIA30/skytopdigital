'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Announcer, FakeTag, Segmented, btn, cx, money, useCopy, useLabLocale, useTimers } from '../ui';

type Cat = 'all' | 'vase' | 'cup' | 'plate';
interface Product { id: string; cat: Exclude<Cat, 'all'>; name: string; price: number; a: string; b: string }

const ca = {
  shop: 'Ceràmica Exemple',
  tagline: 'Peces fetes a mà al taller (botiga fictícia)',
  fake: 'Dades fictícies',
  filter: 'Categoria',
  cats: { all: 'Tot', vase: 'Gerros', cup: 'Tasses', plate: 'Plats' } as Record<Cat, string>,
  add: 'Afegeix',
  addAria: (n: string) => `Afegeix ${n} a la cistella`,
  added: (n: string) => `${n} afegit a la cistella.`,
  cart: 'Cistella',
  openCart: (n: number) => `Obre la cistella, ${n} articles`,
  close: 'Tanca la cistella',
  empty: 'La cistella és buida. Afegeix alguna peça per provar el pagament de demostració.',
  qty: 'Quantitat',
  less: (n: string) => `Treu una unitat de ${n}`,
  more: (n: string) => `Afegeix una unitat de ${n}`,
  subtotal: 'Subtotal',
  shipping: 'Enviament',
  free: 'Gratuït',
  total: 'Total',
  checkout: 'Finalitza la compra',
  back: 'Torna a la cistella',
  demoPay: 'Pagament de demostració: no es cobra res i no cal cap targeta.',
  name: 'Nom',
  email: 'Correu',
  card: 'Mètode de pagament',
  testCard: 'Targeta de prova',
  pay: (t: string) => `Paga ${t} (demo)`,
  paying: 'Processant el pagament de prova…',
  done: 'Comanda de demostració confirmada',
  doneText: (ref: string) => `Referència ${ref}. No s’ha fet cap càrrec ni s’ha enviat cap correu.`,
  again: 'Torna a la botiga',
  products: [
    { id: 'p1', cat: 'vase', name: 'Gerro Núvol', price: 42, a: '#dcefff', b: '#2e9bff' },
    { id: 'p2', cat: 'cup', name: 'Tassa Alba', price: 18, a: '#ffffff', b: '#93d1ff' },
    { id: 'p3', cat: 'plate', name: 'Plat Glaç', price: 24, a: '#e6f4fb', b: '#7fc6ff' },
    { id: 'p4', cat: 'vase', name: 'Gerro Nit', price: 56, a: '#93d1ff', b: '#001852' },
    { id: 'p5', cat: 'cup', name: 'Tassa Cel', price: 20, a: '#bfe3ff', b: '#0085f4' },
    { id: 'p6', cat: 'plate', name: 'Plat Marina', price: 29, a: '#dcefff', b: '#0a4fa3' },
  ] as Product[],
};
const es: typeof ca = {
  shop: 'Cerámica Ejemplo',
  tagline: 'Piezas hechas a mano en el taller (tienda ficticia)',
  fake: 'Datos ficticios',
  filter: 'Categoría',
  cats: { all: 'Todo', vase: 'Jarrones', cup: 'Tazas', plate: 'Platos' },
  add: 'Añadir',
  addAria: (n) => `Añade ${n} al carrito`,
  added: (n) => `${n} añadido al carrito.`,
  cart: 'Carrito',
  openCart: (n) => `Abre el carrito, ${n} artículos`,
  close: 'Cierra el carrito',
  empty: 'El carrito está vacío. Añade alguna pieza para probar el pago de demostración.',
  qty: 'Cantidad',
  less: (n) => `Quita una unidad de ${n}`,
  more: (n) => `Añade una unidad de ${n}`,
  subtotal: 'Subtotal',
  shipping: 'Envío',
  free: 'Gratis',
  total: 'Total',
  checkout: 'Finalizar la compra',
  back: 'Volver al carrito',
  demoPay: 'Pago de demostración: no se cobra nada y no hace falta ninguna tarjeta.',
  name: 'Nombre',
  email: 'Correo',
  card: 'Método de pago',
  testCard: 'Tarjeta de prueba',
  pay: (t) => `Pagar ${t} (demo)`,
  paying: 'Procesando el pago de prueba…',
  done: 'Pedido de demostración confirmado',
  doneText: (ref) => `Referencia ${ref}. No se ha hecho ningún cargo ni se ha enviado ningún correo.`,
  again: 'Volver a la tienda',
  products: [
    { id: 'p1', cat: 'vase', name: 'Jarrón Nube', price: 42, a: '#dcefff', b: '#2e9bff' },
    { id: 'p2', cat: 'cup', name: 'Taza Alba', price: 18, a: '#ffffff', b: '#93d1ff' },
    { id: 'p3', cat: 'plate', name: 'Plato Hielo', price: 24, a: '#e6f4fb', b: '#7fc6ff' },
    { id: 'p4', cat: 'vase', name: 'Jarrón Noche', price: 56, a: '#93d1ff', b: '#001852' },
    { id: 'p5', cat: 'cup', name: 'Taza Cielo', price: 20, a: '#bfe3ff', b: '#0085f4' },
    { id: 'p6', cat: 'plate', name: 'Plato Marina', price: 29, a: '#dcefff', b: '#0a4fa3' },
  ],
};

function Piece({ p, className }: { p: Product; className?: string }) {
  const shape = p.cat === 'vase' ? 'h-[62%] w-[38%] rounded-t-[42%] rounded-b-[28%]' : p.cat === 'cup' ? 'h-[36%] w-[40%] rounded-b-[40%] rounded-t-md' : 'h-[16%] w-[62%] rounded-[50%]';
  return (
    <div className={cx('relative grid place-items-center overflow-hidden', className)} style={{ background: `radial-gradient(90% 80% at 30% 20%, #ffffff, ${p.a})` }} aria-hidden>
      <span className={cx('relative shadow-[0_18px_30px_-14px_rgb(0_40_100/0.55)]', shape)} style={{ background: `linear-gradient(160deg, ${p.a} 0%, ${p.b} 100%)` }}>
        <span className="absolute left-[18%] top-[12%] h-[40%] w-[14%] rounded-full bg-white/45 blur-[1px]" />
      </span>
      {p.cat === 'cup' ? <span className="absolute left-[66%] top-[44%] h-[14%] w-[9%] rounded-r-full border-[3px] border-l-0" style={{ borderColor: p.b }} /> : null}
    </div>
  );
}

export default function ShopDemo() {
  const c = useCopy({ ca, es });
  const locale = useLabLocale();
  const { later } = useTimers();
  const id = useId();
  const [cat, setCat] = useState<Cat>('all');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'cart' | 'checkout' | 'paying' | 'done'>('cart');
  const [msg, setMsg] = useState('');
  const [bump, setBump] = useState(0);
  const [ref, setRef] = useState('');
  const drawer = useRef<HTMLDivElement>(null);
  const cartBtn = useRef<HTMLButtonElement>(null);

  const items = c.products.filter((p) => cat === 'all' || p.cat === cat);
  const lines = c.products.filter((p) => cart[p.id]);
  const count = lines.reduce((a, p) => a + cart[p.id]!, 0);
  const subtotal = lines.reduce((a, p) => a + p.price * cart[p.id]!, 0);
  const shipping = subtotal >= 60 || subtotal === 0 ? 0 : 5.9;
  const total = subtotal + shipping;

  const add = (p: Product) => {
    setCart((x) => ({ ...x, [p.id]: (x[p.id] ?? 0) + 1 }));
    setMsg(c.added(p.name));
    setBump((b) => b + 1);
  };
  const setQty = (pid: string, q: number) => setCart((x) => {
    const n = { ...x };
    if (q <= 0) delete n[pid];
    else n[pid] = q;
    return n;
  });
  const close = () => {
    setOpen(false);
    if (step === 'done') {
      setStep('cart');
      setCart({});
    } else if (step !== 'paying') setStep('cart');
    cartBtn.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    drawer.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        cartBtn.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const pay = () => {
    setStep('paying');
    later(() => {
      setRef(`DEMO-${String(1000 + count * 37 + Math.round(subtotal)).slice(-4)}`);
      setStep('done');
    }, 1400);
  };

  return (
    <div className="relative flex min-h-full flex-col bg-[radial-gradient(80%_60%_at_100%_0%,#dcefff_0%,transparent_60%),radial-gradient(70%_60%_at_0%_100%,#e6f4fb_0%,transparent_70%)] p-3 sm:p-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-sm text-ink-soft">{c.tagline}<FakeTag className="hidden sm:inline-flex">{c.fake}</FakeTag></p>
          <h2 className="mt-1 text-2xl font-light tracking-[-0.02em] text-ink md:text-3xl">{c.shop}</h2>
        </div>
        <button ref={cartBtn} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={c.openCart(count)} className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white shadow-[0_10px_24px_-12px_rgb(0_60_140/0.5)] transition-transform hover:-translate-y-px">
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-ink" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M5 7h14l-1.2 11.2a2 2 0 01-2 1.8H8.2a2 2 0 01-2-1.8z" /><path d="M9 7a3 3 0 016 0" /></svg>
          {count ? <span key={bump} className="aero-pop tabular absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-action px-1 text-[11px] font-bold text-white">{count}</span> : null}
        </button>
      </header>

      <Segmented legend={c.filter} hideLegend name="shop-cat" value={cat} onChange={setCat} options={(['all', 'vase', 'cup', 'plate'] as Cat[]).map((x) => ({ value: x, label: c.cats[x] }))} className="mt-4 max-w-md" />

      <ul className="mt-4 grid flex-1 grid-cols-2 content-start gap-3 md:grid-cols-3 2xl:grid-cols-3">
        {items.map((p) => (
          <li key={`${cat}-${p.id}`} className="aero-pop glass-soft flex flex-col overflow-hidden rounded-[1.4rem]">
            <Piece p={p} className="aspect-[4/3] xl:aspect-[16/10]" />
            <div className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">{p.name}</h3>
                <p className="tabular text-sm text-ink-soft">{money(locale, p.price)}</p>
              </div>
              <button type="button" onClick={() => add(p)} aria-label={c.addAria(p.name)} className="inline-flex min-h-9 items-center rounded-full bg-action px-3.5 text-sm font-medium text-white hover:bg-action-hover">
                {c.add}
              </button>
            </div>
          </li>
        ))}
      </ul>

      {open ? (
        <>
          <div className="absolute inset-0 z-40 bg-ink/15 backdrop-blur-[2px]" onClick={close} aria-hidden />
          <div
            ref={drawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-title`}
            className="glass ring-1 ring-white/80 absolute inset-y-2 right-2 z-50 flex w-[calc(100%-1rem)] max-w-md flex-col overflow-hidden rounded-[1.6rem] sm:inset-y-3 sm:right-3"
            onKeyDown={(e) => {
              if (e.key !== 'Tab') return;
              const f = drawer.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input');
              if (!f?.length) return;
              const first = f[0]!;
              const last = f[f.length - 1]!;
              if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
              else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
            }}
          >
            <div className="flex items-center justify-between border-b border-white/70 px-5 py-4">
              <h3 id={`${id}-title`} className="text-lg font-semibold tracking-tight text-ink">{step === 'cart' ? c.cart : step === 'done' ? c.done : c.checkout}</h3>
              <button type="button" onClick={close} data-autofocus={step === 'cart' || undefined} className="grid h-9 w-9 place-items-center rounded-full bg-white/80 hover:bg-white" aria-label={c.close}>
                <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4" data-lenis-prevent>
              {step === 'cart' ? (
                lines.length ? (
                  <ul className="space-y-3">
                    {lines.map((p) => (
                      <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-white/70 p-2">
                        <Piece p={p} className="h-14 w-14 shrink-0 rounded-xl" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                          <p className="tabular text-sm text-ink-soft">{money(locale, p.price * cart[p.id]!)}</p>
                        </div>
                        <div className="flex items-center gap-1" role="group" aria-label={`${c.qty}: ${p.name}`}>
                          <button type="button" onClick={() => setQty(p.id, cart[p.id]! - 1)} aria-label={c.less(p.name)} className="grid h-8 w-8 place-items-center rounded-full bg-sky-50 text-ink hover:bg-sky-100">−</button>
                          <span className="tabular w-6 text-center text-sm font-medium text-ink" aria-live="polite">{cart[p.id]}</span>
                          <button type="button" onClick={() => setQty(p.id, cart[p.id]! + 1)} aria-label={c.more(p.name)} className="grid h-8 w-8 place-items-center rounded-full bg-sky-50 text-ink hover:bg-sky-100">+</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-ink-soft">{c.empty}</p>
                )
              ) : step === 'done' ? (
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                  <span className="aero-pop grid h-16 w-16 place-items-center rounded-full bg-[#0f7a55] text-white" aria-hidden>
                    <svg viewBox="0 0 20 20" className="h-7 w-7"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                  <p className="text-xl font-semibold text-ink" role="status">{c.done}</p>
                  <p className="max-w-[32ch] text-sm text-ink-soft">{c.doneText(ref)}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="rounded-2xl bg-[#fff5d6] p-3 text-sm font-medium text-[#6b4000]">{c.demoPay}</p>
                  <div>
                    <label htmlFor={`${id}-name`} className="text-sm font-medium text-ink">{c.name}</label>
                    <input id={`${id}-name`} data-autofocus defaultValue={locale === 'ca' ? 'Client Demo' : 'Cliente Demo'} autoComplete="off" className="mt-1 min-h-11 w-full rounded-xl bg-white/85 px-3 text-ink shadow-[inset_0_0_0_1px_rgb(10_26_58/0.12)] outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-action)]" />
                  </div>
                  <div>
                    <label htmlFor={`${id}-mail`} className="text-sm font-medium text-ink">{c.email}</label>
                    <input id={`${id}-mail`} type="email" defaultValue="demo@exemple.test" autoComplete="off" className="mt-1 min-h-11 w-full rounded-xl bg-white/85 px-3 text-ink shadow-[inset_0_0_0_1px_rgb(10_26_58/0.12)] outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-action)]" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink">{c.card}</p>
                    {/* A picture of a test card, never an input: the demo does not accept card data. */}
                    <div className="mt-1 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#022a6e,#0085f4_60%,#31c8ff)] p-4 text-white shadow-[var(--shadow-float)]">
                      <div className="flex items-center justify-between text-xs"><span>{c.testCard}</span><span className="font-semibold tracking-widest">DEMO</span></div>
                      <p className="tabular mt-6 text-lg tracking-[0.18em]">4242 •••• •••• 4242</p>
                      <div className="mt-2 flex justify-between text-xs text-white/85"><span>{locale === 'ca' ? 'CLIENT DEMO' : 'CLIENTE DEMO'}</span><span className="tabular">12/30</span></div>
                    </div>
                  </div>
                  <button type="button" onClick={() => setStep('cart')} className="text-sm font-medium text-electric-ink underline-offset-4 hover:underline">{c.back}</button>
                </div>
              )}
            </div>

            {step !== 'done' && lines.length ? (
              <div className="space-y-1.5 border-t border-white/70 px-5 py-4 text-sm">
                <p className="flex justify-between text-ink-soft"><span>{c.subtotal}</span><span className="tabular">{money(locale, subtotal, 2)}</span></p>
                <p className="flex justify-between text-ink-soft"><span>{c.shipping}</span><span className="tabular">{shipping ? money(locale, shipping, 2) : c.free}</span></p>
                <p className="flex justify-between text-base font-semibold text-ink"><span>{c.total}</span><span className="tabular">{money(locale, total, 2)}</span></p>
                {step === 'cart' ? (
                  <button type="button" onClick={() => setStep('checkout')} className={cx(btn.primary, 'mt-2 w-full min-h-12 text-base')}>{c.checkout}</button>
                ) : (
                  <button type="button" onClick={pay} disabled={step === 'paying'} className={cx(btn.primary, 'mt-2 w-full min-h-12 text-base')}>
                    {step === 'paying' ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" aria-hidden />{c.paying}</> : c.pay(money(locale, total, 2))}
                  </button>
                )}
              </div>
            ) : step === 'done' ? (
              <div className="border-t border-white/70 px-5 py-4">
                <button type="button" onClick={close} className={cx(btn.primary, 'w-full min-h-12')}>{c.again}</button>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
      <Announcer message={msg} />
    </div>
  );
}
