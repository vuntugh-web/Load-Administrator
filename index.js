import { initStorage } from './storage/schema.js';
import { createArchiveDb } from './storage/archive-db.js';
import { createObserver } from './modules/observer.js';
import { scanCurrentChat, scanCharacters } from './modules/chat-reader.js';
import { scanAllArchives } from './modules/archive-indexer.js';
import { createMemoryManager } from './modules/memory.js';
import { createCharacterBinding } from './modules/character-binding.js';
import { buildDashboard } from './ui/dashboard.js';

jQuery(async () => {
    if (document.querySelector('#load-admin-root')) return;
    const context = SillyTavern.getContext();
    const storage = initStorage();
    const archiveDb = createArchiveDb();
    const memory = createMemoryManager(storage, archiveDb);
    const binding = createCharacterBinding(storage, archiveDb);
    const observer = createObserver(context, storage);
    const panel = await buildDashboard({
        storage, archiveDb, memory, binding,
        onScanChat: async () => {
            const scan = scanCurrentChat(SillyTavern.getContext());
            await archiveDb.put({
                id: `current::${scan.chatId || scan.characterId || 'active'}::${scan.scannedAt}`,
                characterName: scan.characterName, characterAvatar: null,
                fileName: 'Current chat snapshot',
                lastMessageAt: scan.messages.at(-1)?.timestamp || null,
                indexedAt: scan.scannedAt, messageCount: scan.messageCount,
                messages: scan.messages, source: 'current-chat',
            });
            return scan;
        },
        onScanCharacters: () => scanCharacters(SillyTavern.getContext()),
        onScanArchives: progress => scanAllArchives(SillyTavern.getContext(), archiveDb, progress),
        onExport: async () => {
            const payload = storage.exportData(await archiveDb.all());
            const blob = new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'});
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href=url; a.download='load-administrator-backup.json'; a.click();
            URL.revokeObjectURL(url);
        },
        onClear: async () => { storage.clear(); await archiveDb.clear(); },
    });
    const host = document.querySelector('#extensions_settings2');
    if (host) host.append(panel);
    observer.start();
    console.info('[Load Administrator] v0.3.0 Yandere Core loaded. Local indexing and character binding enabled.');
});
