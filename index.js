import { initStorage } from './storage/schema.js';
import { createArchiveDb } from './storage/archive-db.js';
import { createObserver } from './modules/observer.js';
import { scanCurrentChat, scanCharacters } from './modules/chat-reader.js';
import { scanAllArchives } from './modules/archive-indexer.js';
import { createMemoryManager } from './modules/memory.js';
import { buildDashboard } from './ui/dashboard.js';

jQuery(async () => {
    if (document.querySelector('#load-admin-root')) return;
    const context = SillyTavern.getContext();
    const storage = initStorage();
    const archiveDb = createArchiveDb();
    const memory = createMemoryManager(storage, archiveDb);
    const observer = createObserver(context, storage);
    const panel = await buildDashboard({
        storage,
        archiveDb,
        memory,
        onScanChat: async () => {
            const scan = scanCurrentChat(SillyTavern.getContext());
            await archiveDb.put({
                id: `current::${scan.chatId || scan.characterId || 'active'}::${scan.scannedAt}`,
                characterName: scan.characterName,
                characterAvatar: null,
                fileName: 'Current chat snapshot',
                lastMessageAt: scan.messages.at(-1)?.timestamp || null,
                indexedAt: scan.scannedAt,
                messageCount: scan.messageCount,
                messages: scan.messages,
                source: 'current-chat',
            });
            return scan;
        },
        onScanCharacters: () => scanCharacters(SillyTavern.getContext()),
        onScanArchives: (progress) => scanAllArchives(SillyTavern.getContext(), archiveDb, progress),
        onExport: async () => storage.exportData(await archiveDb.all()),
        onClear: async () => { storage.clear(); await archiveDb.clear(); },
    });
    const host = document.querySelector('#extensions_settings2');
    if (host) host.append(panel);
    observer.start();
    console.info('[Load Administrator] v0.2.1 loaded. Local archive index and user-approved memory enabled.');
});
