/** How close two clicks on the same session must be to count as a double click. */
export const DOUBLE_CLICK_MS = 500;

/**
 * Tells a double click from a single one. The VS Code tree runs an item's command
 * on every click and has no double-click event, so this times the clicks itself.
 */
export class ClickTracker {
	private last: { id: string; at: number } | undefined;

	constructor(private readonly windowMs = DOUBLE_CLICK_MS) {}

	/** Records a click on `id` and returns true if it completes a double click. */
	click(id: string, now: number): boolean {
		const double = this.last !== undefined && this.last.id === id && now - this.last.at <= this.windowMs;
		// A double click resets, so a third click starts over.
		this.last = double ? undefined : { id, at: now };
		return double;
	}
}
