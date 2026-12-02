/** Server-safe helpers shared by Lab previews and demos. */
export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}
