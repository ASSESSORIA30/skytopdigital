/** Shared result shape of every CRM server action (consumed by `useActionState`). */
export type ActionState = { ok: boolean; message: string; href?: string; hrefLabel?: string } | null;
export const initialActionState: ActionState = null;
