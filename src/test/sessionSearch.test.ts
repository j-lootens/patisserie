import * as assert from 'node:assert';
import { SearchDocument, searchSessions } from '../sessions/sessionSearch';
import { PiSession } from '../sessions/types';

function doc(id: string, minutesAgo: number, texts: SearchDocument['texts'], name?: string): SearchDocument {
	const session: PiSession = {
		id, name, filePath: `/s/${id}.jsonl`, startTime: new Date(0), lastActivity: new Date(Date.now() - minutesAgo * 60_000),
	};
	return { session, texts: [{ kind: 'name', text: name ?? '' }, ...texts] };
}

suite('sessionSearch', () => {
	const docs = [
		doc('old', 60, [{ kind: 'prompt', text: 'Fix the login bug in auth.ts' }]),
		doc('new', 5, [{ kind: 'reply', text: 'I changed the Login form to validate first.' }, { kind: 'reply', text: 'The login now works.' }]),
		doc('named', 300, [{ kind: 'file', text: '/repo/src/login.ts' }], 'Login refactor'),
		doc('other', 1, [{ kind: 'prompt', text: 'Write the README' }]),
	];

	test('matches plain text in names, prompts, replies and file paths, ignoring case', () => {
		const ids = searchSessions(docs, 'LOGIN').map(r => r.session.id);
		// Name first, then prompt, then reply; file-only matches would come last.
		assert.deepStrictEqual(ids, ['named', 'old', 'new']);
	});

	test('matches the query as one piece of text, not as separate words', () => {
		assert.deepStrictEqual(searchSessions(docs, 'login bug').map(r => r.session.id), ['old']);
		assert.deepStrictEqual(searchSessions(docs, 'bug login'), []);
	});

	test('counts matching texts and gives a one-line snippet', () => {
		const result = searchSessions(docs, 'login').find(r => r.session.id === 'new');
		assert.strictEqual(result?.kind, 'reply');
		assert.strictEqual(result?.matches, 2);
		assert.strictEqual(result?.snippet, 'I changed the Login form to validate first.');
	});

	test('cuts long snippets around the match', () => {
		const long = doc('long', 1, [{ kind: 'reply', text: `${'a '.repeat(60)}needle${' b'.repeat(60)}` }]);
		const [result] = searchSessions([long], 'needle');
		assert.match(result.snippet, /^….*needle.*…$/);
		assert.ok(result.snippet.length < 120);
	});

	test('an empty query finds nothing', () => {
		assert.deepStrictEqual(searchSessions(docs, '   '), []);
	});
});
