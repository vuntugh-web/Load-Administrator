const KEY = 'load-administrator:v2';
const empty = () => ({ version: 2, scans: [], characters: [], personas: [], events: [], notes: [], memories: [], pendingActions: [] });
export function initStorage() {
    const read = () => {
        try {
            const data = JSON.parse(localStorage.getItem(KEY)) || empty();
            return { ...empty(), ...data, memories: Array.isArray(data.memories) ? data.memories : [] };
        } catch { return empty(); }
    };
    const write = data => localStorage.setItem(KEY, JSON.stringify(data));
    return {
        get: read,
        addScan(scan) { const d=read(); d.scans.unshift(scan); d.scans=d.scans.slice(0,100); write(d); },
        setCharacters(characters) { const d=read(); d.characters=characters; write(d); },
        setPersonas(personas) { const d=read(); d.personas=personas; write(d); },
        addEvent(event) { const d=read(); d.events.unshift(event); d.events=d.events.slice(0,500); write(d); },
        addNote(note) { const d=read(); d.notes.unshift({id:crypto.randomUUID(),createdAt:Date.now(),...note}); write(d); },
        addMemory(memory) { const d=read(); d.memories.unshift({id:crypto.randomUUID(),createdAt:Date.now(),...memory}); write(d); },
        removeMemory(id) { const d=read(); d.memories=d.memories.filter(x=>x.id!==id); write(d); },
        queueAction(action) { const d=read(); d.pendingActions.unshift({id:crypto.randomUUID(),status:'pending',createdAt:Date.now(),...action}); write(d); },
        exportData(archives = []) {
            const blob=new Blob([JSON.stringify({localData:read(),archives},null,2)],{type:'application/json'});
            const url=URL.createObjectURL(blob); const a=document.createElement('a');
            a.href=url; a.download='load-administrator-backup.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
        },
        clear() { localStorage.removeItem(KEY); },
    };
}