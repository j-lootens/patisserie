# Patisserie

Manage your [Pi](https://github.com/badlogic/pi-mono) coding agent sessions from VS Code: see every session in the workspace, what it cost and what it is doing, search through them, and jump back into one with a double click.

## Features

### Sessions view

The pie icon in the activity bar opens the sessions of the open workspace, newest first.

- **At a glance:** each session shows the time since its last activity, its cost, and its title. The total cost of all sessions is shown in the view's title.
- **Live status:** the icon shows whether Pi is working, waiting for your input, or inactive.
- **Forks:** a forked session is nested under the session it came from. Its cost counts only what it added, so the total counts nothing twice.
- **Details:** hover over a session for its full name, status, start time, last activity and cost.

### Working with sessions

| Action | How |
|---|---|
| Show a session's context | Click it |
| Resume it in a terminal | Double-click it, press Enter, or choose **Open in Terminal** |
| Start a new named session | **New Named Session** in the title bar |
| Continue the latest session | **Continue Latest Session** in the title bar |
| Fork a session | **Fork Session in Terminal** in its context menu |
| Rename a session | F2, or **Rename Session…** in its context menu |
| Remove a session | ⌘⌫ (Delete on Windows and Linux), or **Remove Session…** in its context menu |
| Search sessions | ⌘F (Ctrl+F), or the search icon in the title bar |

If a session is already open in a terminal, opening it again brings that terminal to the front.

### Search

Search matches text in session names, your prompts, Pi's replies and the paths of files Pi read or changed. Each result shows where the match is and a snippet around it. Pick a result to select the session, or open it straight in a terminal.

### Context view

Below the session list, the Context view shows what the selected session used:

- your prompts, most recent first;
- the context files (`AGENTS.md`, `CLAUDE.md`) and skills it loaded;
- the files it read, edited or wrote;
- the tools it called, the models it used, and any compactions.

Click a prompt, file or skill to open it.

## Requirements

- [Pi](https://github.com/badlogic/pi-mono) (the `pi` CLI) installed and on your `PATH`. If it is somewhere else, set **Patisserie: Pi Path** (`patisserie.piPath`) in the settings.
- VS Code 1.100 or later.

## How it handles your sessions

Patisserie reads Pi's session files; it does not edit them. Renaming goes through Pi itself. Removing a session moves its file to the system trash, so you can restore it. A session can't be removed while it is open in a terminal or Pi is still working in it.

## Development

```bash
npm install
npm run compile
npm test
```

Press F5 in VS Code to start an Extension Development Host.

To package the extension and install it into your own VS Code:

```bash
npm run install-local
```

Then run **Developer: Restart Extension Host** in VS Code to load the new version.

To build a release, push a tag that matches the version in `package.json`, such as `v0.0.16`. The release workflow tests and packages the extension and attaches the `.vsix` to the run as an artifact.

See [docs/requirements.md](docs/requirements.md) for the functional requirements and [docs/feature-ideas.md](docs/feature-ideas.md) for ideas for next features.
