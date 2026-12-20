const KEY = 'load-administrator:v2';
const empty = () => ({ version: 4, scans: [], characters: [], personas: [], events: [], notes: [], memories: [], pendingActions: [], proposals: [], hiddenPersonas: [], journal: [], auditLog: [], backups: [], companionInbox: [], autonomy: { enabled: true, mode: 'independent' } });
export function initStorage() {
    const read = () => {
        try {
            const data = JSON.parse(localStorage.getItem(KEY)) || empty();
            return { ...empty(), ...data, autonomy: { ...empty().autonomy, ...(data.autonomy||{}) }, memories: Array.isArray(data.memories) ? data.memories : [], proposals: Array.isArray(data.proposals) ? data.proposals : [], hiddenPersonas: Array.isArray(data.hiddenPersonas) ? data.hiddenPersonas : [], journal: Array.isArray(data.journal) ? data.journal : [], auditLog: Array.isArray(data.auditLog) ? data.auditLog : [], backups: Array.isArray(data.backups) ? data.backups : [], companionInbox: Array.isArray(data.companionInbox) ? data.companionInbox : [] };
        } catch { return empty(); }
    };
    const write = data => localStorage.setItem(KEY, JSON.stringify(data));
    return {
        get: read,
        addScan(scan) { const d=read(); d.scans.unshift(scan); d.scans=d.scans.slice(0,100); write(d); },
        setCharacters(characters) { const d=read(); d.characters=characters; write(d); },
        setPersonas(personas) { const d=read(); d.personas=personas; write(d); },
        addEvent(event) { const d=read(); d.events.unshift(event); d.events=d.events.slice(0,1000); write(d); },
        setAutonomy(config) { const d=read(); d.autonomy={...d.autonomy,...config}; write(d); return d.autonomy; },
        addNote(note) { const d=read(); d.notes.unshift({id:crypto.randomUUID(),createdAt:Date.now(),...note}); write(d); },
        addMemory(memory) { const d=read(); d.memories.unshift({id:crypto.randomUUID(),createdAt:Date.now(),...memory}); write(d); },
        removeMemory(id) { const d=read(); d.memories=d.memories.filter(x=>x.id!==id); write(d); },
        queueAction(action) { const d=read(); d.pendingActions.unshift({id:crypto.randomUUID(),status:'pending',createdAt:Date.now(),...action}); write(d); },
        addProposal(item) { const d=read(); d.proposals.unshift(item); d.proposals=d.proposals.slice(0,200); write(d); },
        resolveProposal(id,status) { const d=read(); const item=d.proposals.find(x=>x.id===id); if(!item||item.status!=='pending') return null; item.status=status; item.resolvedAt=Date.now(); write(d); return item; },
        updateProposal(id,patch) { const d=read(); const item=d.proposals.find(x=>x.id===id); if(!item) return null; Object.assign(item,patch,{updatedAt:Date.now()}); write(d); return item; },
        addBackup(backup) { const d=read(); const item={id:crypto.randomUUID(),createdAt:Date.now(),...backup}; d.backups.unshift(item); d.backups=d.backups.slice(0,100); write(d); return item; },
        saveHiddenPersona(persona) { const d=read(); const i=d.hiddenPersonas.findIndex(x=>x.id===persona.id); if(i>=0)d.hiddenPersonas[i]=persona; else d.hiddenPersonas.unshift(persona); write(d); },
        removeHiddenPersona(id) { const d=read(); d.hiddenPersonas=d.hiddenPersonas.filter(x=>x.id!==id); write(d); },
        addJournal(entry) { const d=read(); d.journal.unshift({id:crypto.randomUUID(),createdAt:Date.now(),...entry}); d.journal=d.journal.slice(0,500); write(d); },
        addCompanionItem(item) { const d=read(); const entry={id:crypto.randomUUID(),createdAt:Date.now(),status:'new',...item}; d.companionInbox.unshift(entry); d.companionInbox=d.companionInbox.slice(0,100); write(d); return entry; },
        updateCompanionItem(id,patch) { const d=read(); const item=d.companionInbox.find(x=>x.id===id); if(!item)return null; Object.assign(item,patch,{updatedAt:Date.now()}); write(d); return item; },
        addAudit(entry) { const d=read(); d.auditLog.unshift({id:crypto.randomUUID(),...entry}); d.auditLog=d.auditLog.slice(0,1000); write(d); },
        exportData(archives = []) {
            const blob=new Blob([JSON.stringify({localData:read(),archives},null,2)],{type:'application/json'});
            const url=URL.createObjectURL(blob); const a=document.createElement('a');
            a.href=url; a.download='load-administrator-backup.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
        },
        clear() { localStorage.removeItem(KEY); },
    };
}