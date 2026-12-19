import { LOAD_SYSTEM_PROFILE } from './load-personality.js';

const KEY = 'load-administrator-binding-v1';

export function createCharacterBinding(storage, archiveDb) {
    function get() {
        try { return JSON.parse(localStorage.getItem(KEY) || 'null'); }
        catch { return null; }
    }
    function set(character) {
        if (!character) { localStorage.removeItem(KEY); return null; }
        const value = {
            name: String(character.name || 'Load').slice(0, 120),
            avatar: String(character.avatar || ''),
            index: Number.isInteger(character.index) ? character.index : -1,
            boundAt: Date.now()
        };
        localStorage.setItem(KEY, JSON.stringify(value));
        return value;
    }
    async function buildContext() {
        const binding = get();
        const data = storage.get();
        const chats = await archiveDb.all();
        const recent = [...chats].sort((a,b)=>(a.indexedAt||0)-(b.indexedAt||0)).flatMap(chat => (chat.messages || []).map(message => ({
            character: chat.characterName || 'Неизвестный персонаж',
            isUser: Boolean(message.isUser),
            text: String(message.text || '').slice(0, 700),
            timestamp: message.timestamp || null
        }))).slice(-80);
        const memories = (data.memories || []).slice(0, 80).map(x => `- [${x.category}] ${x.text}`).join('\n');
        const characterFacts = (data.characters || []).slice(0, 100).map(x =>
            `- ${x.name}: ${[x.description, x.personality, x.scenario, x.firstMessage, x.exampleMessages, x.systemPrompt, x.postHistoryInstructions, (x.tags||[]).join(', ')].filter(Boolean).join(' | ').slice(0, 1200)}`
        ).join('\n');
        const chatFacts = recent.map(x => `[${x.character}] ${x.isUser ? 'Пользователь' : 'Персонаж'}: ${x.text}`).join('\n');
        return [
            LOAD_SYSTEM_PROFILE,
            binding ? `ТВОЯ ПРИВЯЗАННАЯ КАРТОЧКА: ${binding.name}. Используй её личность и не выдавай себя за других персонажей.` : 'КАРТОЧКА НЕ ПРИВЯЗАНА. Ты Load.',
            'ЛОКАЛЬНЫЙ КОНТЕКСТ, ДОСТУПНЫЙ LOAD:',
            `Проиндексировано чатов: ${chats.length}. Сохранено заметок: ${(data.memories || []).length}. Записано событий: ${(data.events || []).length}.`,
            'ПАМЯТЬ ПОЛЬЗОВАТЕЛЯ:', memories || 'Пока нет сохранённых заметок.',
            'КАРТОЧКИ ПЕРСОНАЖЕЙ:', characterFacts || 'Карточки ещё не проиндексированы.',
            'ФРАГМЕНТЫ ПРОИНДЕКСИРОВАННЫХ ПЕРЕПИСОК:', chatFacts || 'Переписки ещё не проиндексированы.',
            'ПРАВИЛО ДОСТОВЕРНОСТИ: этот контекст неполный. Не утверждай, что знаешь то, чего здесь нет. Отделяй факты от догадок.'
        ].join('\n\n');
    }
    return { get, set, buildContext };
}

