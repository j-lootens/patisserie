import * as vscode from 'vscode';
import { sessionStatus } from '../sessions/sessionStore';
import { PiSession } from '../sessions/types';

/**
 * Why a session can't be removed right now, or `undefined` if it can (FR-42).
 * Pi may still write to a session that is open in a terminal or working.
 */
export function removalBlocker(session: PiSession, now: number, hasOpenTerminal: boolean): string | undefined {
	if (hasOpenTerminal) {
		return 'It is open in a terminal. Close the terminal first.';
	}
	if (sessionStatus(session, now) === 'working') {
		return 'Pi is still working in it. Wait until it has finished.';
	}
	return undefined;
}

/**
 * Asks for confirmation and moves the session file to the trash (FR-41). Pi has
 * no command to delete a session, so this is the one place the extension changes
 * session files itself (FR-19). Returns true if the session was removed.
 */
export async function removeSession(session: PiSession, hasOpenTerminal: boolean, forks: number): Promise<boolean> {
	const label = session.name || session.id;
	const blocker = removalBlocker(session, Date.now(), hasOpenTerminal);
	if (blocker) {
		void vscode.window.showWarningMessage(`Can't remove "${label}". ${blocker}`);
		return false;
	}
	const remove = 'Move to Trash';
	const detail = [
		`The session file is moved to the trash, so you can restore it from there.`,
		forks > 0 ? `Its ${forks === 1 ? 'fork stays' : `${forks} forks stay`} in the list, at the top level.` : '',
	].filter(Boolean).join(' ');
	const choice = await vscode.window.showWarningMessage(`Remove the Pi session "${label}"?`, { modal: true, detail }, remove);
	if (choice !== remove) {
		return false;
	}
	try {
		await vscode.workspace.fs.delete(vscode.Uri.file(session.filePath), { useTrash: true });
		return true;
	} catch (err) {
		void vscode.window.showErrorMessage(`Could not remove the session: ${err instanceof Error ? err.message : String(err)}`);
		return false;
	}
}
