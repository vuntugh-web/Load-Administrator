const CHAT_LIMIT = 25000;
const MESSAGE_LIMIT = 6000;

function headers() {
    return typeof getRequestHeaders === 'function'
        ? getRequestHeaders()
        : { 'Content-Type': 'application/json' };
}

async function postJson(url, body) {
    const response = await fetch(url, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify(body),
        cache: 'no-cache',
    });
    if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
    return response.json();
}

function normalizeMessages(raw, characterName) {
    const list = Array.isArray(raw) ? raw : [];
    const messages = list.filter((m, i) => !(i === 0 && m && m.chat_metadata));
    return messages.map((m, index) => ({
        index,
        name: String(m.name || (m.is_user ? 'User' : characterName)),
        isUser: Boolean(m.is_user),
        isSystem: Boolean(m.is_system),
        text: String(m.mes || '').slice(0, MESSAGE_LIMIT),
        timestamp: m.send_date || null,
    })).filter(m => m.text.trim()).slice(0, CHAT_LIMIT);
}

export async function scanAllArchives(context, archiveDb, onProgress = () => {}, perCharacterLimit = 5) {
    const limit = Math.max(1, Math.min(30, Number(perCharacterLimit) || 5));
    const characters = Array.isArray(context.characters) ? context.characters : [];
    const eligible = characters.filter(c => c && c.avatar && c.name);
    let totalChats = 0;
    let indexedChats = 0;
    let failedChats = 0;
    const errors = [];

    for (let ci = 0; ci < eligible.length; ci++) {
        const character = eligible[ci];
        onProgress({ phase: 'listing', character: character.name, characterIndex: ci + 1, characterTotal: eligible.length, indexedChats, totalChats });
        let chatFiles;
        try {
            const listing = await postJson('/api/characters/chats', { avatar_url: character.avatar });
            if (!listing || listing.error) continue;
            chatFiles = Object.values(listing).filter(item => item && item.file_name)
                .sort((a,b) => Number(b.last_mes||0) - Number(a.last_mes||0)).slice(0, limit);
        } catch (error) {
            errors.push(`${character.name}: ${error.message}`);
            continue;
        }

        totalChats += chatFiles.length;
        for (const file of chatFiles) {
            const fileName = String(file.file_name).replace(/\.jsonl$/i, '');
            try {
                const raw = await postJson('/api/chats/get', {
                    ch_name: character.name,
                    file_name: fileName,
                    avatar_url: character.avatar,
                });
                const messages = normalizeMessages(raw, character.name);
                const record = {
                    id: `${character.avatar}::${fileName}`,
                    characterName: character.name,
                    characterAvatar: character.avatar,
                    fileName,
                    lastMessageAt: file.last_mes || null,
                    indexedAt: Date.now(),
                    messageCount: messages.length,
                    messages,
                };
                await archiveDb.put(record);
                indexedChats++;
            } catch (error) {
                failedChats++;
                errors.push(`${character.name}/${fileName}: ${error.message}`);
            }
            onProgress({ phase: 'indexing', character: character.name, characterIndex: ci + 1, characterTotal: eligible.length, indexedChats, totalChats, failedChats });
        }
    }

    return { charactersScanned: eligible.length, chatsPerCharacter: limit, totalChats, indexedChats, failedChats, errors };
}