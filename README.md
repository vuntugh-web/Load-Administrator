# Load Administrator — Private Companion

**Version 6.1.0 · full systems entry point**

This extension uses the modular Tavern-wide implementation in `index.js`, not the lightweight standalone prototype.

## Included systems

- **Load identity and companion:** persistent mood, diary, letters, secrets, puzzles, lore, stickers, and a floating companion.
- **Memory and archives:** current-chat scanning, character/persona scanning, archive indexing and analysis, local archive database.
- **Relationship and personality systems:** relationship profiles/history, gradual personality evolution, habits, preferences, and continuity context.
- **Tavern observation:** event-based tracking of chats, cards, personas, presets, settings, and generation activity.
- **Autonomous supervisor:** uses the active SillyTavern model through quiet generation to assess events and decide whether to act.
- **Tavern controls:** supported actions for cards, personas, chat navigation, appearance, settings, presets, reminders, and Load's own chat, subject to capabilities and policy.
- **Permissions and audit:** granular capability toggles, action proposals, approval gates, backups for supported destructive operations, and an audit log.
- **Presence and reminders:** local device/browser time, Tavern visit/absence tracking, and reminders while Tavern is running.

## Install / update

Use the repository URL in SillyTavern's Extensions → Install extension:

`https://github.com/vuntugh-web/Load-Administrator`

Then update the extension and reload SillyTavern.

## Boundaries

This is not unrestricted access to the phone or operating system. Browser-based tracking cannot see what happens in other apps, and scheduled actions cannot run while SillyTavern is fully closed. Supported Tavern operations depend on the installed SillyTavern version and its available APIs. Dangerous changes are permission-gated; destructive actions are disabled by default in autonomous mode.

Local memory and archive data are stored in the browser / IndexedDB. Export backups before clearing site data. Do not store API keys or other secrets in Load's memory.
