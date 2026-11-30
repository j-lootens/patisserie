import { stat } from 'node:fs/promises';
import { readSessionContext } from '../context/sessionContext';
import { PiSession } from './types';

/** Where in a session a match was found, best first. */
export type MatchKind = 'name' | 'prompt' | 'reply' | 'file';

const KIND_ORDER: readonly MatchKind[] = ['name', 'prompt', 'reply', 'file'];

/** The searchable text of one session. */
export interface SearchDocument {
	readonly session: PiSession;
	readonly texts: readonly { readonly kind: MatchKind; readonly text: string }[];
}

export interface SearchResult {
	readonly session: PiSession;
	readonly kind: MatchKind;
	/** Text around the first match, on one line. */
	readonly snippet: string;
	/** Number of texts in the session that contain the query. */
	readonly matches: number;
}

const SNIPPET_BEFORE = 30;
const SNIPPET_AFTER = 70;

/** One line of text around `index`, with an ellipsis where it was cut. */
function snippetAt(text: string, index: number, length: number): string {
	const start = Math.max(0, index - SNIPPET_BEFORE);
	const end = Math.min(text.length, index + length + SNIPPET_AFTER);
	const body = text.slice(start, end).replace(/\s+/g, ' ').trim();
	return `${start > 0 ? '…' : ''}${body}${end < text.length ? '…' : ''}`;
}

/**
 * Finds the sessions whose name, prompts, replies or touched file paths contain
 * `query` as plain text, ignoring case (FR-43). Sessions with a match in a better
 * place (name, then prompts, replies, files) come first, then the most recent.
 */
export function searchSessions(docs: readonly SearchDocument[], query: string): SearchResult[] {
	const needle = query.trim().toLowerCase();
	if (!needle) {
		return [];
	}
	const results: SearchResult[] = [];
	for (const doc of docs) {
		let best: { kind: MatchKind; snippet: string } | undefined;
		let matches = 0;
		for (const kind of KIND_ORDER) {
			for (const { text } of doc.texts.filter(t => t.kind === kind)) {
				const index = text.toLowerCase().indexOf(needle);
				if (index < 0) {
					continue;
				}
				matches++;
				best ??= { kind, snippet: snippetAt(text, index, needle.length) };
			}
		}
		if (best) {
			results.push({ session: doc.session, ...best, matches });
		}
	}
	return results.sort((a, b) =>
		KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)
		|| b.session.lastActivity.getTime() - a.session.lastActivity.getTime());
}

/** Builds a session's search document, cached until its file changes. */
export class SearchIndex {
	private readonly cache = new Map<string, { mtime: number; texts: SearchDocument['texts'] }>();

	async document(session: PiSession): Promise<SearchDocument> {
		const name = { kind: 'name' as const, text: session.name ?? '' };
		let mtime: number;
		try {
			mtime = (await stat(session.filePath)).mtimeMs;
		} catch {
			return { session, texts: [name] };
		}
		let cached = this.cache.get(session.filePath);
		if (!cached || cached.mtime !== mtime) {
			const ctx = await readSessionContext(session.filePath);
			cached = {
				mtime,
				texts: [
					...ctx.prompts.map(p => ({ kind: 'prompt' as const, text: p.text })),
					...ctx.replies.map(text => ({ kind: 'reply' as const, text })),
					...ctx.files.map(f => ({ kind: 'file' as const, text: f.path })),
				],
			};
			this.cache.set(session.filePath, cached);
		}
		// The name comes from the session list, so a rename shows without a reparse.
		return { session, texts: [name, ...cached.texts] };
	}
}
