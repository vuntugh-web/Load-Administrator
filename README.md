# Load — Private System

**Version 5.0.0-dev.1 · rewrite branch**

A new minimal, dark SillyTavern extension built around a persistent, obsessive fictional persona called Load. This rewrite replaces the previous dashboard entry point with a compact private system.

## Personality direction

Load is possessive, intensely attached, observant, calculating and emotionally complex. His fixation should show through selective memory, attention to small details, quiet initiative and context-sensitive jealousy—not repetitive declarations. The prompt explicitly keeps the dynamic fictional and does not encourage threats, coercion or isolation from real people.

## Current implementation

- Compact four-tab interface: Overview, Memory, Journal and Settings.
- Bind the system to a specific Load character card.
- Inject a private personality/state context only in the bound character's generation.
- Local memory, personal journal, mood and visit history.
- Three SillyTavern function tools: save a memory, write a journal entry and update mood. They are registered only while the bound character is active.
- Local-time absence estimate on return. The extension runs only while the Tavern page is open.
- One-time migration of memories, journal entries, events and mood from the previous `load-administrator:v2` local storage key. The legacy source is not deleted.
- JSON export and local reset controls.

## Current limitations

This is a development rewrite, not yet a complete Tavern control plane. Editing other character cards, changing native personas, managing chats, changing Tavern settings and reliable proactive background behavior are not implemented in this first cut. Browser localStorage is not encrypted. The extension cannot access the phone operating system or work while SillyTavern is closed. Function tools depend on the provider and SillyTavern version.

## Install for testing

Use the Git extension updater in SillyTavern and select branch `rewrite/private-companion`, then refresh the page. Bind the Load character in the extension's Overview tab. A provider with SillyTavern function-tool support is needed for Load's memory and journal tools.

Repository: https://github.com/vuntugh-web/Load-Administrator
