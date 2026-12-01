/** Admin navigation. Each module owns the pages under its href. `adminOnly` hides it from staff. */
export const adminNav: { group: string; items: { href: string; label: string; adminOnly?: boolean }[] }[] = [
  {
    group: 'Comercial',
    items: [
      { href: '/admin', label: 'Dashboard' },
      { href: '/admin/leads', label: 'Clients potencials' },
      { href: '/admin/propostes', label: 'Propostes' },
      { href: '/admin/comunicacions', label: 'Comunicacions' },
      { href: '/admin/tasques', label: 'Tasques' },
      { href: '/admin/estadistiques', label: 'Estadístiques' },
    ],
  },
  {
    group: 'Clients',
    items: [
      { href: '/admin/clients', label: 'Clients actius' },
      { href: '/admin/contractes', label: 'Contractes' },
      { href: '/admin/projectes', label: 'Projectes' },
      { href: '/admin/incidencies', label: 'Sol·licituds i incidències' },
    ],
  },
  {
    group: 'Ingressos',
    items: [
      { href: '/admin/subscripcions', label: 'Subscripcions' },
      { href: '/admin/facturacio', label: 'Facturació' },
      { href: '/admin/finances', label: 'Ingressos i despeses', adminOnly: true },
    ],
  },
  {
    group: 'Sistema',
    items: [
      { href: '/admin/automatitzacions', label: 'Automatitzacions', adminOnly: true },
      { href: '/admin/tarifes', label: 'Tarifes', adminOnly: true },
      { href: '/admin/insights', label: 'Insights (blog)' },
    ],
  },
];
