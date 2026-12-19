# Load Administrator — Yandere Core

**Version 0.3.0**

A local-first SillyTavern extension with a fictional yandere administrator persona, local archive indexing, user-managed memory, and character-card binding.

## New in 0.3.0
- Character Binding: bind Load's identity to an indexed character card.
- Yandere Core: a Russian persona profile with intense jealousy, possessiveness, attachment, initiative, and explicit evidence boundaries.
- Context Builder: combine the persona profile with locally indexed chats, character-card details, and saved notes, then copy the context into the clipboard for insertion into the bound character's chat.
- Dashboard labels and controls in Russian.
- JSON backup download.

## Important: how binding works
The extension stores the selected card identity locally. It does not rewrite the character card or automatically inject prompts into the model. Use **Сформировать контекст и скопировать для чата Load**, then paste the generated context into the bound card's chat (for example, into a suitable system prompt or author's note). Rebuild it after indexing new data.

## Existing features
- Manual indexing of character chat archives exposed by the installed SillyTavern API.
- Current-chat snapshots and basic character-card indexing.
- Local IndexedDB archive storage and localStorage notes/events.
- Activity event observations and archive statistics.
- JSON backup export.

## Limits
- The extension cannot know every fact about the user. It only knows data that SillyTavern exposes and that the user has indexed or saved.
- Context is currently copied manually; automatic model-context injection is not implemented.
- It does not autonomously run an LLM analysis, read arbitrary device files, access other apps, or send private archives to external services.
- Group-chat indexing, full extension management, and chat/card CRUD are not implemented yet.
- Destructive actions remain disabled; proposals do not delete or modify source chats or cards.

## Install
Extensions → Install Extension from URL → paste:
https://github.com/vuntugh-web/Load-Administrator

Refresh SillyTavern after installation/update. If your build does not support URL installation, install the repository into the third-party extensions directory.

## Privacy
Data stays in the browser's local IndexedDB/localStorage unless the user exports it. The generated context is copied to the clipboard only after pressing the button. Treat exported backups and clipboard contents as private.
