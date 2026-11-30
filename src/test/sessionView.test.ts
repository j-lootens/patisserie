import * as assert from 'node:assert';
import { PiSession } from '../sessions/types';
import { formatAge, formatCost, totalCost } from '../views/format';
import { ClickTracker } from '../views/clickTracker';
import { SessionTreeProvider } from '../views/sessionTreeProvider';

function session(over: Partial<PiSession> = {}): PiSession {
	return {
		id: 'abc',
		filePath: '/tmp/abc.jsonl',
		startTime: new Date('2026-01-01T10:00:00Z'),
		lastActivity: new Date('2026-01-01T11:00:00Z'),
		...over,
	};
}

suite('session view', () => {
	test('formatCost', () => {
		assert.strictEqual(formatCost(0), '$0.00');
		assert.strictEqual(formatCost(1.005), '$1.01');
		assert.strictEqual(formatCost(1.234), '$1.23');
		assert.strictEqual(formatCost(1234567.891), '$1,234,567.89');
		assert.strictEqual(formatCost(undefined), '–');
	});

	test('totalCost', () => {
		assert.strictEqual(totalCost([]), undefined);
		assert.strictEqual(totalCost([session()]), undefined);
		assert.strictEqual(totalCost([session({ cost: 1 }), session({}), session({ cost: 0.5 })]), 1.5);
		assert.strictEqual(totalCost([session({ cost: 0 })]), 0);
	});

	test('formatAge', () => {
		const at = new Date(2026, 10, 23, 14, 37);
		const now = at.getTime();
		assert.strictEqual(formatAge(at, now + 30_000), 'now');
		assert.strictEqual(formatAge(at, now + 5 * 60_000), '5m ago');
		assert.strictEqual(formatAge(at, now + 3 * 3_600_000 + 1), '3h ago');
		assert.strictEqual(formatAge(at, now + 2 * 86_400_000), '2d ago');
		assert.strictEqual(formatAge(at, now + 8 * 86_400_000), 'Nov 23 14:00');
	});

	test('getTreeItem', () => {
		const provider = new SessionTreeProvider(undefined);
		const s = session({ name: 'My session', cost: 1.234 });
		const item = provider.getTreeItem(s);
		assert.match(String(item.label), / · \$1\.23$/);
		assert.strictEqual(item.description, 'My session');
		assert.strictEqual(item.id, 'abc');
		assert.strictEqual(item.command?.command, 'patisserie.sessionClicked');
		assert.deepStrictEqual(item.command?.arguments, [s]);
		const noName = provider.getTreeItem(session());
		assert.match(String(noName.label), / · –$/);
		assert.strictEqual(noName.description, 'abc');
		provider.dispose();
	});

	test('no workspace gives no children', async () => {
		const provider = new SessionTreeProvider(undefined);
		assert.deepStrictEqual(await provider.getChildren(), []);
		provider.dispose();
	});
});

suite('ClickTracker', () => {
	test('two quick clicks on the same session are a double click', () => {
		const clicks = new ClickTracker(500);
		assert.strictEqual(clicks.click('a', 0), false);
		assert.strictEqual(clicks.click('a', 400), true);
		// A third click starts over.
		assert.strictEqual(clicks.click('a', 600), false);
	});

	test('slow clicks or clicks on another session are single clicks', () => {
		const clicks = new ClickTracker(500);
		assert.strictEqual(clicks.click('a', 0), false);
		assert.strictEqual(clicks.click('a', 900), false);
		assert.strictEqual(clicks.click('b', 1000), false);
	});
});
