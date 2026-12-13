/** The design directions on trial. `?ui=` picks one and a cookie remembers it. */
export const UIS = ['a', 'b', 'c'] as const;
export type Ui = (typeof UIS)[number];
export const DEFAULT_UI: Ui = 'a';
export const UI_COOKIE = 'recap_ui';

export const UI_NAMES: Record<Ui, string> = { a: 'Broadcast', b: 'Sports page', c: 'Theater' };

export function isUi(value: string | null | undefined): value is Ui {
	return UIS.includes(value as Ui);
}
