const KEY = 'load-administrator:v2';
const empty = () => ({
  version: 6,
  scans: [], characters: [], personas: [], events: [], notes: [], memories: [],
  pendingActions: [], proposals: [], hiddenPersonas: [], journal: [], auditLog: [],
  backups: [], companionInbox: [], plans: [], scheduledTasks: [], changeHistory: [],
  identity: { personalityVersion: 1, traits: {}, habits: [], preferences: [] },
  state: { mood: 'calm', emotions: {}, lastActivity: null, lastVisit: null },
  relationships: { characters: {}, history: [] },
  autonomy: { enabled: true, mode: 'independent', idleWakeIntervalMs: 900000, maxDecisionsPerHour: 18 }
});

function normalize(input) {
  const base = empty();
  const data = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const arrays = ['scans','characters','personas','events','notes','memories','pendingActions','proposals','hiddenPersonas','journal','auditLog','backups','companionInbox','plans','scheduledTasks','changeHistory'];
  const result = { ...base, ...data, version: 6 };
  for (const key of arrays) result[key] = Array.isArray(data[key]) ? data[key] : [];
  result.identity = { ...base.identity, ...(data.identity || {}) };
  result.state = { ...base.state, ...(data.state || {}) };
  result.relationships = { ...base.relationships, ...(data.relationships || {}) };
  result.relationships.characters = result.relationships.characters && typeof result.relationships.characters === 'object' ? result.relationships.characters : {};
  result.relationships.history = Array.isArray(result.relationships.history) ? result.relationships.history : [];
  result.autonomy = { ...base.autonomy, ...(data.autonomy || {}) };
  return result;
}

export function initStorage() {
  const migrateLegacy = () => {
    const current = localStorage.getItem(KEY);
    if (current) return normalize(JSON.parse(current));
    const target = empty();
    const importList = (value, category) => Array.isArray(value) ? value.slice(0, 200).map(item => ({
      id: String(item.id || crypto.randomUUID()),
      category: String(item.category || category),
      text: String(item.text || '').slice(0, 3000),
      createdAt: Number(item.at || item.createdAt) || Date.now()
    })) : [];
    try {
      const legacy = JSON.parse(localStorage.getItem('load-administrator:v6') || 'null');
      if (legacy && typeof legacy === 'object') {
        target.memories.push(...importList(legacy.memories, 'наблюдение'));
        target.journal.push(...importList(legacy.observations, 'личная заметка'));
        target.journal.push(...importList(legacy.journal, 'дневник'));
        if (legacy.mood) target.state.mood = String(legacy.mood).slice(0, 80);
        target.state.lastVisit = Number(legacy.lastVisit) || null;
        target.events.push(...importList(legacy.events, 'событие').map(x => ({type:'LEGACY_EVENT',timestamp:x.createdAt,summary:x.text})));
      }
    } catch (error) { console.warn('[Load Administrator] v6 local data migration skipped:', error); }
    try {
      const legacy = JSON.parse(localStorage.getItem('load-private-system-v1') || 'null');
      if (legacy && typeof legacy === 'object') {
        target.memories.push(...importList(legacy.memories, 'наблюдение'));
        target.journal.push(...importList(legacy.journal, 'дневник'));
        if (legacy.mood) target.state.mood = String(legacy.mood).slice(0, 80);
        if (legacy.boundAvatar) target.identity.boundAvatar = String(legacy.boundAvatar);
      }
    } catch (error) { console.warn('[Load Administrator] private data migration skipped:', error); }
    localStorage.setItem(KEY, JSON.stringify(normalize(target)));
    return normalize(target);
  };
  const read = () => {
    try { return normalize(JSON.parse(localStorage.getItem(KEY) || 'null')); }
    catch { return migrateLegacy(); }
  };
  if (!localStorage.getItem(KEY)) {
    try { migrateLegacy(); } catch (error) { console.warn('[Load Administrator] Migration failed:', error); }
  }
  const write = data => localStorage.setItem(KEY, JSON.stringify(normalize(data)));
  return {
    get: read,
    update(mutator) { const data = read(); const result = mutator(data); write(data); return result; },
    setPlans(plans) { const d = read(); d.plans = Array.isArray(plans) ? plans.slice(0, 300) : []; write(d); return d.plans; },
    setIdentity(identity) { const d = read(); d.identity = { ...d.identity, ...identity }; write(d); return d.identity; },
    setState(state) { const d = read(); d.state = { ...d.state, ...state }; write(d); return d.state; },
    setRelationships(relationships) { const d = read(); d.relationships = { ...d.relationships, ...relationships }; write(d); return d.relationships; },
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
    clear() { localStorage.removeItem(KEY); }
  };
}
