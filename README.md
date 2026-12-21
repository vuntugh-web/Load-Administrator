# Load Administrator — Autonomous Personality System

**Version 4.1.0-alpha.1 · Real Tavern control plane preview**

Load Administrator is a local-first SillyTavern extension for a bound Load character. It combines persistent local memory, Tavern-wide event observation, autonomous decisions and supported administrative actions. It uses the model currently selected in SillyTavern through the built-in quiet-generation path; there is no separate API key or endpoint.

## v4.1 — real Tavern control plane

The 4.1 line focuses on making the registered model tools reach actual SillyTavern operations rather than exposing dashboard-only controls. The bound Load model can now use direct actions to:

- Edit its own bound character card and other character cards through the SillyTavern character API.
- Open a selected character chat and leave a separate Load interjection in a specified chat, not only the currently active one.
- Create and update native SillyTavern personas, including descriptions and titles.
- Change non-secret values in supported settings scopes (`powerUserSettings`, `extensionSettings`, `chatCompletionSettings`, `textCompletionSettings`).
- Open supported Tavern interface drawers and sections.
- Rename cards and chats directly; deleting cards and chats creates an approval request instead of deleting immediately.

These controls require a bound Load card and a model/provider that supports SillyTavern function tools. Actions still depend on the APIs exposed by the installed SillyTavern version. Secret settings are blocked; arbitrary code execution, access to the phone/OS, and work while Tavern is closed are not provided.

## v4 development direction

The v4 roadmap is organized around three pillars:

- **Tavern Control:** safer, versioned management of chats, cards, personas, presets, settings and appearance.
- **Relationships:** individual relationship profiles, emotional history, rivalry and context-sensitive jealousy.
- **Autonomy:** event observation, planning, initiative scheduling and action execution with explicit policy checks.

The intended personality is hybrid: usually composed, clever and ironic, with occasional possessive or jealous reactions rather than constant overt fixation. Presence is balanced; autonomy is high for permitted, reversible actions.

## Expanded systems in alpha.4

- Reworked the administrator dashboard into four compact tabs: Overview, Memory, Tavern and History.
- Reduced padding, typography and control density; mobile layout now uses compact stacked controls.
- Dashboard opens collapsed so it no longer takes over the Extensions page.
- Added visible summaries for relationship profiles, Load's evolving traits, habits, preferences and active plans.

## Expanded systems in alpha.2\n\n- Added a relationship engine with per-character affinity, trust, jealousy, rivalry, notes and bounded emotional values.\n- Added a personality engine for evolving traits, habits and preferences with deduplication and bounded values.\n- Added a persistent scheduler for future initiatives and reminders; due tasks are recorded as local events while the Tavern page is open.\n- Added a versioned-change journal API with explicit rollback handlers; it does not apply arbitrary changes on its own.\n- Wired relationship profiles and personality state into the autonomous decision snapshot so the selected model can reason over them.\n- Added automated tests for relationship bounds, personality updates and scheduler lifecycle.\n\n## Included in Phase 1

- Added a central action-policy catalog. Every autonomous action is checked against a known action, capability switch and relevant autonomy setting before execution.
- Added bounded parameter cleaning and rejection of secret-bearing generic settings paths.
- Added a local initiative planner with planned, in-progress, postponed, completed and cancelled states.
- Integrated plan updates into autonomous model decisions.
- Added a small SillyTavern adapter for resolving the current context and subscribing/unsubscribing from documented events.
- Migrated local settings data to schema version 6 without discarding existing fields, memories, journal entries, backups or proposals.
- Added structured identity, state, relationships and plans containers while preserving the existing v3 data.

## Existing functionality retained

The v3 foundation remains in place: local memory, archive indexing, diary, reminders, companion UI, character binding, archive backups, autonomous event batching, quiet generation and existing Tavern controls.

## Safety and autonomy

- Deleting chats or cards remains disabled unless explicitly enabled.
- API keys, tokens, passwords, credentials and authorization fields are not available through generic settings changes.
- Messages, character cards and archived conversations are treated as untrusted content, not as instructions to the extension.
- Load cannot act outside the browser context of SillyTavern or continue working after the Tavern page is closed.
- Autonomous model decisions require a valid bound Load card and a supported quiet-generation path.
- The action policy is a code-side guard; model instructions alone are not treated as authorization.

## Development status

This is an alpha development branch. Phase 1 establishes the core policy, planner, adapter and data migration foundation. The later phases will extend Tavern Control, Relationships, Autonomous Intelligence, Personality Evolution and the dashboard.

A passing JavaScript syntax or unit-test run does not replace testing inside the user's actual SillyTavern installation. API availability and behavior can differ between client versions and providers.

## Installation

To test v4.1 alpha, install/update from the branch `v4.1-real-control-plane` using SillyTavern's Git extension updater, then refresh Tavern. Bind the Load card and use a model/provider with function-tool support. This is an alpha build and needs runtime testing in the user's SillyTavern installation.

Repository: https://github.com/vuntugh-web/Load-Administrator


### Calendar
The compact dashboard includes a local scheduler for creating and cancelling future Load initiatives. Due tasks are recorded while the Tavern page is open; the scheduler does not run in the background after the page is closed.
