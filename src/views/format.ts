import { PiSession } from '../sessions/types';

export const NO_COST = '–';

/** Formats a USD cost with two decimals, or an en dash when unknown (FR-8 to FR-10). */
export function formatCost(cost: number | undefined): string {
	if (cost === undefined || !Number.isFinite(cost)) {
		return NO_COST;
	}
	// Round half away from zero on the decimal representation, so 1.005 gives $1.01.
	const rounded = Math.round(Number((Math.abs(cost) * 100).toPrecision(15))) / 100;
	const text = rounded.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	return `${cost < 0 ? '-' : ''}$${text}`;
}

/** Sum of the known costs, or `undefined` when no session has a cost (FR-11). */
export function totalCost(sessions: readonly PiSession[]): number | undefined {
	let total: number | undefined;
	for (const s of sessions) {
		if (s.cost !== undefined) {
			total = (total ?? 0) + s.cost;
		}
	}
	return total;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Time since `date`, short: "now", "5m ago", "3h ago" or "2d ago". After a week it
 * shows the date and hour instead, such as "Nov 23 14:00" (FR-3).
 */
export function formatAge(date: Date, now: number): string {
	const age = now - date.getTime();
	if (age < MINUTE) {
		return 'now';
	}
	if (age < HOUR) {
		return `${Math.floor(age / MINUTE)}m ago`;
	}
	if (age < DAY) {
		return `${Math.floor(age / HOUR)}h ago`;
	}
	if (age < 7 * DAY) {
		return `${Math.floor(age / DAY)}d ago`;
	}
	const day = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
	return `${day} ${String(date.getHours()).padStart(2, '0')}:00`;
}
