# Load Administrator — Yandere Core

**Version 0.4.1**

A local-first SillyTavern extension that gives a bound character the Load persona, locally indexes chats and character cards, synchronizes the active chat, and injects Load's saved context into prompts for the bound card.

## New in 0.4.0
- Automatic prompt injection through SillyTavern's documented `generate_interceptor` API. The Load context is injected only when the bound character is the active character and automatic injection is enabled.
- Automatic local synchronization of the active chat after message, edit, delete, and chat-change events (toggle in the dashboard).
- Model-assisted archive analysis on demand using the currently selected SillyTavern generation API. The analysis is stored as inferred memory, not as confirmed fact.
- Controls for automatic injection and live synchronization.
- Local context size is capped to keep prompts bounded.
- Disable hook detaches live event listeners.
- User Persona indexing: reads persona names and descriptions exposed by SillyTavern settings and includes them in Load's context.
- Tavern Monitor: reports the active character/chat, model/API metadata, character/group counts, and extension inventory when the local SillyTavern discovery endpoint is available. It does not toggle or install other extensions.

## v0.3.0 features
- Character Binding: bind Load's identity to an indexed character card.
- Russian Yandere Core personality profile: intense jealousy, possessiveness, attachment, initiative, and explicit evidence boundaries.
- Local context builder combines indexed chats, character-card details, and saved notes.
- Russian dashboard and JSON backup export.

## Setup
1. Install/update the extension from:
   `https://github.com/vuntugh-web/Load-Administrator`
2. Refresh SillyTavern.
3. Open Load Administrator in Extensions.
4. Click **Индексировать карточки персонажей**.
5. Click **Индексировать мои персоны** to add the user persona descriptions to Load's archive.
6. Select the Load card and click **Привязать карточку**.
7. Enable **Автоматически добавлять память Load...**.
8. Click **Индексировать все архивы персонажей** once to import older chat archives.
9. Keep **Автоматически сохранять новые сообщения...** enabled to maintain the local archive.

After setup, the extension injects the Load profile and a bounded selection of local memories/card/chat excerpts into generation requests for the bound character. You no longer need to copy/paste the context manually.

## Analysis
Click **Load, проанализируй мои архивы** to ask the currently selected SillyTavern model to analyze the indexed local archive. The resulting report is stored as inferred memory. The model can only reason over the context provided to it and may make mistakes; verify important conclusions.

## Admin capabilities and limits
- Local indexing of character chat archives exposed by the installed SillyTavern API.
- Current-chat snapshots and automatic local synchronization.
- Character-card metadata indexing.
- User-managed memories and model-assisted archive analysis.
- Event observations, archive statistics, and JSON backup export.
- Automatic prompt injection for the bound card only.
- Read-only Tavern and extension inventory monitor.
- Destructive source-chat/card actions, full extension installation/removal, group-chat archive discovery, and arbitrary server filesystem access are not implemented.
- The extension does not bypass SillyTavern permissions or read arbitrary device files, credentials, other apps, or hidden logs.
- The model does not run continuously in the background. Analysis is triggered by the user; automatic prompt injection happens only during generation with the bound card.

## Privacy and safety
Indexed data stays in the browser's local IndexedDB/localStorage unless the user exports it. The context is passed to the currently configured model provider when a generation is made with the bound character; provider privacy policies therefore apply. Do not enable automatic injection if you do not want indexed excerpts sent with those generation requests. The extension does not silently delete or edit original chats or cards.

## Backup
Use **Экспортировать резервную копию** to download local Load data and indexed archives. Store the resulting file securely.
