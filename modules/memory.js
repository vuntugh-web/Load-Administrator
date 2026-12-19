export function createMemoryManager(storage, archiveDb) {
    return {
        add(text, category = 'personal note') {
            const value = String(text || '').trim();
            if (!value) throw new Error('Memory cannot be empty.');
            storage.addMemory({ text: value.slice(0, 4000), category, source: 'user', confidence: 'confirmed' });
        },
        remove(id) { storage.removeMemory(id); },
        async buildOverview() {
            const chats = await archiveDb.all();
            const messages = chats.flatMap(c => c.messages || []);
            const userMessages = messages.filter(m => m.isUser);
            const characterMessages = messages.filter(m => !m.isUser && !m.isSystem);
            const counts = new Map();
            for (const chat of chats) counts.set(chat.characterName, (counts.get(chat.characterName) || 0) + 1);
            const frequent = [...counts.entries()].sort((a,b) => b[1]-a[1]).slice(0,8).map(([name,count]) => ({name,count}));
            return {
                chatCount: chats.length,
                messageCount: messages.length,
                userMessageCount: userMessages.length,
                characterMessageCount: characterMessages.length,
                characterChatFrequency: frequent,
                generatedAt: Date.now(),
                caveat: 'Statistics describe the indexed archive only; they are not psychological conclusions.'
            };
        }
    };
}