# Load Administrator — Autonomous Agent Core

**Version 3.0.0 · rewrite**

Load Administrator is a local-first SillyTavern UI extension that gives a bound Load character a persistent memory, an event-driven autonomous decision loop, and adapters for supported Tavern actions. It uses SillyTavern's currently selected model through the built-in quiet-generation API. There is no separate API endpoint, model selector, or API key.

## What changed in v3

### Tavern-wide observation
- Listens to SillyTavern events for messages, chat switches/creation/deletion, character edits, persona changes, settings/preset changes, World Info changes, and tool-call activity.
- A background archive watcher checks chat listings for every character card and every group chat every five minutes while the Tavern tab is visible.
- It fetches changed or not-yet-indexed character archives and rotates through group-chat archives in bounded batches, feeding detected changes into Load's decision queue. This is not limited to the currently open chat.
- Existing archive indexing, local memory, relationship summaries, diary, letters, secrets, calendar, and time-away records remain available.

### Autonomous decision loop
- Events are coalesced and passed to the selected SillyTavern model via `generateQuietPrompt`, forced to use the bound Load card even when another character's chat is open.
- Load can make decisions without waiting for a user message in his own chat. By default, he also wakes periodically every 15 minutes while Tavern is visible, even if no new message arrives. It may choose to do nothing, update mood, write in his diary, change the appearance, edit cards/personas/presets/settings, navigate to a chat or Tavern panel, or occasionally interject in another chat.
- The dashboard exposes autonomy, rate limits, appearance, cross-chat interjections, and destructive-action controls.
- Quiet hours, cooldowns, and a per-hour decision limit prevent constant activity.

### Direct Tavern controls
- Edit Load's own bound card and other character cards in the live Tavern inventory.
- Create a persona using an existing User Avatar, edit existing personas, and switch the active persona.
- Edit the currently selected preset for a supported API manager through SillyTavern's PresetManager API.
- Change supported power-user, extension, chat-completion, and text-completion settings, excluding secret/token/credential fields.
- Apply local theme and chat-style overlays.
- Open Load's chat, open another character's chat, and open supported Tavern panels.
- Add a separate Load message to the active chat without impersonating the active character.
- Rename chat archives and non-bound character cards after creating backups. Delete character chats, group chats, and character cards only when destructive autonomy is explicitly enabled. The active chat, active character, and Load's own bound card are protected by the action layer.

## Autonomy controls

Default mode is independent for reversible actions. Deletion of chats and cards remains disabled until explicitly enabled in the dashboard. Reversible renaming and edits are available when their individual capability switches are enabled. Load cannot modify API keys, passwords, tokens, authorization credentials, or secrets through the generic settings adapter.

## Technical boundaries

- The extension runs in the browser context of SillyTavern. It cannot control other phone apps, read files outside Tavern, access device credentials, or act while the Tavern page is closed.
- The archive watcher checks every character's chat listing and rotates through group-chat archives, fetching up to 30 records per scan. If many chats change at once, remaining archives are processed in later scans.
- The watcher pauses while the browser tab is hidden. Background timers can also be throttled by the browser or mobile operating system.
- Model-driven decisions require the selected SillyTavern provider/model to support the quiet-generation path. If that API is unavailable or fails, events remain local and the extension reports the failure.
- Settings and preset structures differ between SillyTavern versions and API types. Only paths exposed by the current context or PresetManager can be changed. Unsupported controls return an error instead of pretending the change succeeded.
- Theme and chat-style actions apply browser-side CSS overlays. They do not rewrite SillyTavern's server-side theme files.
- A new persona uses an existing User Avatar image. Creating a brand-new avatar image is a separate file-upload workflow and is not performed by this extension.
- This is a UI extension, not a server plugin. It uses documented SillyTavern extension events, context APIs, and quiet generation.

## Installation

1. Install/update from `https://github.com/vuntugh-web/Load-Administrator`.
2. Refresh SillyTavern and open Extensions → Load Administrator.
3. Index character cards and personas, then bind the Load card.
4. Enable automatic local sync and review the autonomy controls.
5. The archive watcher starts automatically and checks every character's chat list while Tavern is visible.

## Privacy

The extension stores its event queue, diary, memory, and archive index locally in browser localStorage/IndexedDB. When Load makes an autonomous decision, the relevant event summary and bounded Tavern snapshot are sent to the model provider already selected in SillyTavern through its quiet-generation API. That provider's privacy policy applies. No separate Load server or API key is used.

## Validation

The repository includes a GitHub Actions syntax/manifest check. A successful syntax check does not replace an in-browser integration test against the user's exact SillyTavern release and active API provider.
