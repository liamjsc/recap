import type { Ui } from '$lib/ui';

declare global {
	namespace App {
		interface Locals {
			ui: Ui;
		}
	}
}

export {};
