# Load Administrator for SillyTavern

**Version 0.2.1 — local archive indexing and user-managed memory foundation**

Load Administrator is an experimental SillyTavern UI extension. It indexes local character-chat archives, keeps a separate local archive index, records basic activity observations, and provides a user-managed memory list.

## Install

In SillyTavern:
1. Open **Extensions**.
2. Find **Install Extension** / **Install extension from URL**.
3. Paste `https://github.com/vuntugh-web/Load-Administrator`.
4. Install, then refresh SillyTavern.
5. Enable **Load Administrator** and open its panel.

If URL installation is unavailable in your SillyTavern build, clone or download this repository into `SillyTavern/public/scripts/extensions/third-party/Load-Administrator/`, then refresh SillyTavern.

## Current features

- Manually index individual character-chat archives exposed by the current character list.
- Retrieve archive JSON through SillyTavern's local `/api/characters/chats` and `/api/chats/get` endpoints.
- Store the separate archive index in browser IndexedDB.
- Show indexed chat/message totals and per-character chat frequency.
- Save a local snapshot of the currently open chat and index basic character-card fields.
- Record selected SillyTavern activity events.
- Save and remove user-managed memory notes.
- Export a JSON backup of local settings, memories, observations, and indexed archives.
- Clear Load's local data without deleting original SillyTavern chats.

## Limitations — read before installing

This is an early foundation, **not yet a full autonomous administrator**.

- Archive indexing is manual and currently covers individual character chats available through the current character list. Group-chat archive indexing is not implemented.
- It does not yet perform LLM-based semantic analysis, relationship analysis, autonomous reasoning, or autonomous journal writing.
- The current memory list is user-managed; it is not yet a semantic or automatically consolidated memory system.
- Character/chat deletion, editing, renaming, and moving are not implemented.
- Pending proposals and jealousy logic are not connected to a full approval workflow yet.
- Compatibility depends on the SillyTavern API endpoints available in your installed version. Test on a backup and report issues before relying on it.

## Privacy and safety

- Indexed archives and settings are stored locally in the browser (IndexedDB/localStorage).
- Archive content is requested from the local SillyTavern server API; this extension does not intentionally send it to an external service.
- The extension does not delete or modify original chats or character cards.
- Export files may contain private conversation content. Keep backups private.
- This build is a browser-side UI extension; it does not add a server plugin or claim unrestricted filesystem/device access.

## Development

Repository: https://github.com/vuntugh-web/Load-Administrator

Issues and compatibility reports are welcome. Destructive operations must remain disabled until a preview-and-explicit-approval flow is implemented.
