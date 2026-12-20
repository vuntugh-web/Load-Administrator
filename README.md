# Load Administrator — Personal Administrator

**Version 0.6.0**

A local-first SillyTavern extension for a bound Load character. It indexes accessible local chat archives, stores persistent memory, tracks selected Tavern events, injects a bounded context into the bound character's prompts, and provides a granular capability console.

## v0.6.0
- Approval-gated action executor using SillyTavern's current local API routes.
- A SillyTavern function-calling tool lets the bound Load model create pending admin proposals during supported chat-completion generations. It cannot execute them directly; the user must approve them in the dashboard.
- Function calling must be supported by the selected chat-completion API and enabled in SillyTavern settings.
- Executes chat rename/delete and character rename/edit/delete operations after explicit confirmation.
- Creates local backups before each destructive or modifying operation; backups can be downloaded from the dashboard.
- Validates character/chat targets against the indexed character list and SillyTavern chat list.
- Refuses to delete the currently open chat or rename/delete the currently active character to avoid stale UI state.
- Card deletion preserves associated chat histories. Deleting a character together with chats is deliberately blocked.
- Group chat CRUD and native persona editing are not yet implemented.

## v0.5.0
- Individual on/off switches for 12 Load capabilities: long-term memory, change tracking, relationship analysis, appearance, suggestions, jealousy, log reading, persona management, card management, chat management, hidden actions, and self-development.
- Local private space for Load: hidden persona-like instruction profiles, personal notes, journal entries, and audit history. These profiles are private extension records injected into Load's context; they are not native SillyTavern personas and do not silently switch the active user persona.
- Local appearance controls: accent/background colors and optional HTTP(S) wallpaper. The selected theme is stored locally and restored when the extension starts.
- Action proposal records with approve/reject status and an audit trail. Approval currently records consent; it does not execute unsupported source-chat/card operations.
- Permission-aware context assembly: disabling log reading removes indexed chat excerpts; disabling long-term memory, card/persona context, jealousy, hidden actions, or self-development suppresses the corresponding context.
- Change tracking stops recording observed events when its permission is disabled.
- Relationship analysis requires both relationship-analysis and log-reading permissions.
- Backup export includes local Load data and indexed chat records.

## Existing features
- Automatic prompt injection through SillyTavern's generate_interceptor, scoped to the bound character and enabled by the user.
- Local live synchronization of the active chat through available SillyTavern events.
- Manual indexing of only the newest N chat archives globally across all character cards (default 10, configurable 1–30), plus character cards and user personas.
- On-demand model-assisted archive analysis using the currently selected SillyTavern generation API; the resulting report is saved as a local Load memory note.
- Read-only Tavern and extension inventory monitor.
- Russian yandere personality profile with evidence boundaries.

## Setup
1. Install or update from https://github.com/vuntugh-web/Load-Administrator.
2. Refresh SillyTavern and open Load Administrator in Extensions.
3. Index character cards and user personas.
4. Select the Load card and bind it.
5. Index accessible older chat archives once.
6. Set the global recent-chat limit (default 10) before indexing. Load reads only that many newest chats across the whole Tavern, not 10 per character.\n7. Keep automatic injection and live synchronization enabled if desired.
7. Review the 12 capability switches and disable anything you do not want Load to use.

## Important capability boundaries
- The extension can read only data exposed by the installed SillyTavern context/events and data that has been indexed locally.
- Hidden personas are local Load-managed prompt profiles, not native SillyTavern persona records.
- Appearance controls currently change the browser-side SillyTavern page background/accent. They do not replace server-side theme files.
- Card and chat management currently supports indexing, analysis, recommendations, and approval records. Editing or deleting original SillyTavern cards/chats is not yet wired to a verified public API in this extension.
- Persona management currently indexes persona descriptions and supports private Load-managed profiles; it does not silently alter the active native persona.
- Proposal approval records consent only. It does not imply that the proposed action has been executed.
- Self-development currently consists of a persistent private journal/context, not autonomous model training or continuous background cognition.
- The extension does not install/uninstall other extensions, access arbitrary server files, bypass Tavern permissions, or read other apps or credentials. Function-tool proposals are available only when SillyTavern and the selected provider support function calling.

## Privacy
Indexed data and private Load records remain in browser localStorage/IndexedDB unless the user exports a backup. When automatic injection or model-assisted analysis is used, the relevant excerpts are included in requests to the currently configured model provider; that provider's privacy policy applies. The extension does not upload the complete archive to a separate Load server.

## Validation
GitHub Actions checks JavaScript syntax and manifest JSON. Passing these checks is not a substitute for a live test inside the user's SillyTavern installation.


## v1.2.0 — единое пространство Load

- Load Companion теперь показывает входящие записки и предложения, которые создаёт Load Administrator.
- Выбор пользователем одного из предложенных вариантов возвращается в общую память Load.
- Настроение, изменённое инструментами Administrator, сразу обновляет выражение Companion.
- Заметки, созданные через подключённый совместимый API, сохраняются и в долговременную память Administrator, и в дневник общего мира Companion.
- Удалена отдельная кнопка показа Companion из меню расширений: плавающий Companion остаётся единственной визуальной точкой входа, а Administrator открывается отдельно из меню расширений.

### Границы административного доступа

Load может выполнять только операции, для которых SillyTavern предоставляет поддерживаемый интерфейс или API. Операции с удалением/редактированием существующих чатов и карточек требуют проверки цели и резервной копии; некоторые действия остаются в очереди подтверждения. Это расширение не получает доступ к другим приложениям или файлам устройства вне доступных интерфейсов SillyTavern.
