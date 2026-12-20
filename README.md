# Load Administrator — Possessive Autonomy

**Version 2.0.0**

A local-first SillyTavern extension for a bound Load character. Load keeps a local memory and diary, observes supported Tavern events, and can use the currently selected SillyTavern model's function calling to perform administrative actions.

## v2.0.0 — Possessive Autonomy

- Removed the separate API endpoint, model, and API-key settings. Load uses the model already selected in SillyTavern.
- Removed the API notes module and clears the legacy `load-administrator-api-v1` localStorage entry on extension startup.
- Expanded Load's yandere personality: restrained most of the time, but capable of rare jealous outbursts, coldness, teasing, possessive remarks, and later regret.
- Added a subtle Load-presence prompt to non-Load chats. When the active model supports function calling, Load can occasionally add a separate in-chat interjection instead of impersonating the active character.
- Exposed Load's administrative function tool in chats beyond its own bound card.
- Added direct Load-initiated rename/delete actions for indexed chats and character cards. Existing backup and target validation logic is retained; active chats/cards remain protected by the executor, and Load cannot delete its own bound card.
- Load can edit its own card, edit other indexed cards, create/update native personas, change the current theme/chat style, open its own chat, manage diary/letters/secrets, and adjust its mood and traits when the corresponding capability is enabled.
- Administrative operations are audited. Card/chat modifications create local backups before changes.

## Existing features

- Automatic prompt injection scoped to the bound Load character, plus a lightweight Load-presence instruction in other chats.
- Local live synchronization of the active chat through available SillyTavern events.
- Manual indexing of recent chat archives, character cards, and native personas.
- Local memory, relationship summaries, diary, letters, secrets, puzzles, calendar, and time-away tracking.
- Load Companion widget and a Russian-language administrator dashboard.
- Individual capability switches for memory, logs, jealousy, appearance, cards, chats, personas, reminders, and other actions.

## Installation

1. Install or update from https://github.com/vuntugh-web/Load-Administrator.
2. Refresh SillyTavern and open Load Administrator in Extensions.
3. Index character cards and user personas.
4. Select the Load card and bind it.
5. Index chat archives if you want Load to use older conversations.
6. Enable the capabilities you want Load to use.

## Autonomy and limitations

- Load's autonomous decisions are made by the currently selected SillyTavern model through function calling. The selected provider/model must support tool calling, and SillyTavern must permit it.
- Function calls happen during model generations. This is not continuous background cognition: Load cannot independently reason or start a generation while Tavern is idle or closed unless a separate supported trigger initiates a generation.
- Cross-chat interjections are occasional tool actions during another character's generation. They are not guaranteed for every model or every turn.
- Opening Load's own chat is supported. Arbitrary tab/window control is limited to the interfaces exposed by the installed SillyTavern version; the extension does not claim unrestricted desktop control.
- The extension only changes the current browser-side Tavern appearance through supported local styling; it does not rewrite server-side theme files.
- Destructive actions retain target validation and local backups. The active chat and active character are protected. Load's own bound card cannot be deleted by its tool.
- Native persona editing uses SillyTavern's available slash-command interface. Exact support may vary by SillyTavern version.
- No access is granted to other apps, device files, passwords, microphone, camera, or activity outside Tavern.

## Privacy

Indexed data and Load's private records remain in browser localStorage/IndexedDB unless the user exports a backup. When automatic injection or function calling is used, the relevant prompt context is sent to the model provider selected in SillyTavern; that provider's privacy policy applies. This extension has no separate API key or external Load server.

## Validation

GitHub Actions checks JavaScript syntax and manifest JSON. Passing CI is not a substitute for a live test inside the user's SillyTavern installation.
