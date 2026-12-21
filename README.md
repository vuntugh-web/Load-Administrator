# Load — Private Instance

A local-first SillyTavern extension built around a persistent, understated Load persona.

## Current build

**6.0.0 — clean rewrite**

- Replaced the previous entry point and interface with a compact, responsive private console.
- Local persistent memory, personal notes, activity trail, and visit tracking.
- Optional context injection, limited to the character card explicitly bound by the user.
- Subtle / quiet / intense expression profiles.
- Export and reset of local data.
- Escaped user content in rendered UI.

## Install

Install this repository as a SillyTavern extension from its URL:

`https://github.com/vuntugh-web/Load-Administrator`

Then update the extension and reload SillyTavern.

## Important boundaries

This build does not claim unrestricted access to Tavern internals. It does not edit arbitrary character cards, personas, themes, or other chats. Those operations require supported SillyTavern APIs and explicit permission flows; they are not simulated in this release.

The extension runs only while SillyTavern is open. Visit duration is measured from browser-local timestamps; it cannot observe phone activity or run in the background after Tavern is closed.

Data is stored in browser localStorage and is not encrypted. Export a backup before clearing browser data.

## Compatibility

The extension uses the standard SillyTavern extension entry-point import for `getContext`. Runtime compatibility should be checked against the installed SillyTavern version.
