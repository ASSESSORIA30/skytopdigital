import type { Locale } from '@/i18n/routing';

/** Product demos with FICTITIOUS data, used where real client data must stay private. */

const crmRows = {
  ca: [
    { name: 'Empresa Exemple 1', stage: 'Proposta enviada', value: '1.200 €' },
    { name: 'Comerç Fictici SL', stage: 'Qualificat', value: '640 €' },
    { name: 'Estudi Demo', stage: 'Negociació', value: '2.050 €' },
    { name: 'Taller de Prova', stage: 'Nou contacte', value: '—' },
  ],
  es: [
    { name: 'Empresa Ejemplo 1', stage: 'Propuesta enviada', value: '1.200 €' },
    { name: 'Comercio Ficticio SL', stage: 'Cualificado', value: '640 €' },
    { name: 'Estudio Demo', stage: 'Negociación', value: '2.050 €' },
    { name: 'Taller de Prueba', stage: 'Nuevo contacto', value: '—' },
  ],
};

export function CrmDemo({ locale }: { locale: Locale }) {
  const stages = locale === 'ca' ? ['Nou contacte', 'Qualificat', 'Proposta', 'Negociació', 'Guanyat'] : ['Nuevo contacto', 'Cualificado', 'Propuesta', 'Negociación', 'Ganado'];
  const counts = [9, 6, 4, 2, 3];
  return (
    <figure className="overflow-hidden rounded-xl border border-line-strong bg-night-950">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" /><span className="h-2.5 w-2.5 rounded-full bg-line-strong" /><span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
        <span className="ml-3 text-xs text-mist-600">crm.demo</span>
      </div>
      <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:p-8">
        <div>
          <p className="text-sm text-mist">{locale === 'ca' ? 'Embut de vendes' : 'Embudo de ventas'}</p>
          <ul className="mt-4 space-y-2">
            {stages.map((s, i) => (
              <li key={s} className="flex items-center gap-3 text-sm">
                <span className="w-24 shrink-0 text-mist sm:w-28">{s}</span>
                <span className="min-w-0 flex-1"><span className="block h-6 rounded bg-electric/70" style={{ width: `${counts[i]! * 10}%` }} /></span>
                <span className="tabular text-ice">{counts[i]}</span>
              </li>
            ))}
          </ul>
        </div>
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">{locale === 'ca' ? 'Oportunitats fictícies' : 'Oportunidades ficticias'}</caption>
          <thead className="text-xs text-mist-600"><tr><th className="pb-2 font-normal">{locale === 'ca' ? 'Client' : 'Cliente'}</th><th className="pb-2 font-normal">{locale === 'ca' ? 'Estat' : 'Estado'}</th><th className="pb-2 text-right font-normal">{locale === 'ca' ? 'Quota/mes' : 'Cuota/mes'}</th></tr></thead>
          <tbody className="divide-y divide-line">
            {crmRows[locale].map((r) => (
              <tr key={r.name}><td className="py-2.5">{r.name}</td><td className="py-2.5 text-cyan">{r.stage}</td><td className="tabular py-2.5 text-right">{r.value}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export function AiDemo({ locale }: { locale: Locale }) {
  const msgs =
    locale === 'ca'
      ? [
          { me: false, t: 'Hola! Sóc l’assistent virtual. En què et puc ajudar?' },
          { me: true, t: 'Voldria saber quant em costaria revisar la factura de la llum del meu negoci.' },
          { me: false, t: 'T’ho puc preparar. Em pots dir la potència contractada i si tens una factura recent a mà? Si ho prefereixes, et passo amb una persona de l’equip.' },
        ]
      : [
          { me: false, t: '¡Hola! Soy el asistente virtual. ¿En qué te puedo ayudar?' },
          { me: true, t: 'Quería saber cuánto me costaría revisar la factura de la luz de mi negocio.' },
          { me: false, t: 'Te lo puedo preparar. ¿Me dices la potencia contratada y si tienes una factura reciente a mano? Si lo prefieres, te paso con una persona del equipo.' },
        ];
  return (
    <figure className="mx-auto max-w-xl rounded-xl border border-line-strong bg-night-950 p-5">
      <ul className="space-y-3">
        {msgs.map((m, i) => (
          <li key={i} className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${m.me ? 'ml-auto bg-action text-white' : 'bg-night-800 text-ice'}`}>{m.t}</li>
        ))}
      </ul>
    </figure>
  );
}
