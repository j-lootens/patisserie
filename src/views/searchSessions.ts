import * as vscode from 'vscode';
import { MatchKind, SearchDocument, SearchIndex, searchSessions } from '../sessions/sessionSearch';
import { PiSession } from '../sessions/types';
import { formatAge } from './format';

const KIND_LABELS: Record<MatchKind, string> = {
	name: 'Name',
	prompt: 'Prompt',
	reply: 'Reply',
	file: 'File',
};
const DEBOUNCE_MS = 120;

interface ResultItem extends vscode.QuickPickItem {
	readonly session: PiSession;
}

const openButton: vscode.QuickInputButton = {
	iconPath: new vscode.ThemeIcon('terminal'),
	tooltip: 'Open in Terminal',
};

/**
 * Opens a search box over the given sessions (FR-43, FR-44). Picking a result
 * calls `onPick`; its terminal button calls `onOpen`.
 */
export async function showSessionSearch(
	sessions: readonly PiSession[],
	index: SearchIndex,
	onPick: (session: PiSession) => void,
	onOpen: (session: PiSession) => void,
): Promise<void> {
	const pick = vscode.window.createQuickPick<ResultItem>();
	pick.title = 'Search Pi Sessions';
	pick.placeholder = 'Search session names, prompts, replies and file paths';
	pick.busy = true;
	pick.show();

	let docs: SearchDocument[] = [];
	let timer: ReturnType<typeof setTimeout> | undefined;
	const update = () => {
		const results = searchSessions(docs, pick.value);
		pick.items = results.map(r => ({
			session: r.session,
			label: r.session.name || r.session.id,
			description: `${KIND_LABELS[r.kind]}${r.matches > 1 ? ` · ${r.matches} matches` : ''} · ${formatAge(r.session.lastActivity, Date.now())}`,
			detail: r.snippet,
			// The search does its own matching, so VS Code must not filter the items again.
			alwaysShow: true,
			buttons: [openButton],
		}));
	};

	pick.onDidChangeValue(() => {
		clearTimeout(timer);
		timer = setTimeout(update, DEBOUNCE_MS);
	});
	pick.onDidAccept(() => {
		const item = pick.selectedItems[0];
		if (item) {
			pick.hide();
			onPick(item.session);
		}
	});
	pick.onDidTriggerItemButton(e => {
		pick.hide();
		onOpen(e.item.session);
	});
	pick.onDidHide(() => {
		clearTimeout(timer);
		pick.dispose();
	});

	try {
		docs = await Promise.all(sessions.map(s => index.document(s)));
	} finally {
		pick.busy = false;
	}
	update();
}
