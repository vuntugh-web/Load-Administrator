export async function buildDashboard({storage,archiveDb,memory,onScanChat,onScanCharacters,onScanArchives,onExport,onClear}) {
    const root=document.createElement('section'); root.id='load-admin-root'; root.className='load-admin';
    root.innerHTML=`<details open><summary><span class="la-mark">L</span> LOAD ADMINISTRATOR <small>v0.2.1 · LOCAL</small></summary>
    <div class="la-body"><div class="la-status">LOAD'S PRIVATE CONSOLE <span>LOCAL ONLY · APPROVAL REQUIRED</span></div>
    <p class="la-intro">I can observe the conversations you choose to index. I will not delete, edit, or move anything without your explicit approval.</p>
    <div class="la-grid"><button data-a="archives">Index all character archives</button><button data-a="chat">Scan current chat</button><button data-a="chars">Index character cards</button><button data-a="export">Export backup</button></div>
    <div class="la-progress" id="la-progress">Ready.</div><div class="la-stats" id="la-stats"></div>
    <h4>Indexed conversation overview</h4><div id="la-overview" class="la-list">Not indexed yet.</div>
    <h4>Persistent memory</h4><div class="la-memory-add"><textarea id="la-memory-input" rows="2" placeholder="A fact or thought Load should keep..."></textarea><button data-a="memory">Save memory</button></div><div id="la-memories" class="la-list"></div>
    <h4>Pending proposals</h4><div id="la-pending" class="la-list"></div>
    <h4>Recent observations</h4><div id="la-events" class="la-list"></div>
    <p class="la-warning">Archive access uses SillyTavern's own local chat endpoints. The index is stored in this browser's IndexedDB. This build calculates archive statistics; it does not yet run an LLM-based semantic analysis or automatically infer motives.</p>
    <button class="menu_button" data-a="clear">Clear all local Load data</button></div></details>`;
    const render=async()=>{
        const d=storage.get();
        const archiveCount=await archiveDb.count().catch(()=>0);
        root.querySelector('#la-stats').innerHTML=`<div><b>${archiveCount}</b><span>Chats indexed</span></div><div><b>${d.characters.length}</b><span>Cards</span></div><div><b>${d.events.length}</b><span>Events</span></div><div><b>${d.memories.length}</b><span>Memories</span></div>`;
        root.querySelector('#la-pending').innerHTML=d.pendingActions.slice(0,8).map(x=>`<div class="la-item"><b>${esc(x.type)}</b> · ${esc(x.target)}<small>${esc(x.reason)} — ${esc(x.status)}</small></div>`).join('')||'<i>No proposals.</i>';
        root.querySelector('#la-events').innerHTML=d.events.slice(0,6).map(x=>`<div class="la-item"><b>${esc(x.type)}</b><small>${new Date(x.timestamp).toLocaleString()}</small></div>`).join('')||'<i>No observations yet.</i>';
        root.querySelector('#la-memories').innerHTML=d.memories.slice(0,30).map(x=>`<div class="la-item"><b>${esc(x.category)}</b> ${esc(x.text)}<small>${x.confidence==='confirmed'?'Confirmed by user':'Unverified'} · ${new Date(x.createdAt).toLocaleString()} <button data-remove-memory="${esc(x.id)}">Forget</button></small></div>`).join('')||'<i>Memory is empty.</i>';
        const overview=await memory.buildOverview();
        root.querySelector('#la-overview').innerHTML=overview.chatCount?`<div class="la-item">${overview.chatCount} chats · ${overview.messageCount} messages (${overview.userMessageCount} from you)</div>${overview.characterChatFrequency.map(x=>`<div class="la-item">${esc(x.name)} <small>${x.count} indexed chat(s)</small></div>`).join('')}`:'<i>No conversations indexed yet.</i>';
    };
    root.addEventListener('click',async e=>{
        const remove=e.target.closest('[data-remove-memory]');
        if(remove){storage.removeMemory(remove.dataset.removeMemory);await render();return;}
        const b=e.target.closest('[data-a]'); if(!b)return;
        try {
            b.disabled=true;
            if(b.dataset.a==='chat'){const r=await onScanChat();storage.addScan(r);toastr.success(`Saved a local snapshot of ${r.messageCount} messages.`);}
            if(b.dataset.a==='chars'){const r=onScanCharacters();storage.setCharacters(r);toastr.success(`Indexed ${r.length} character cards.`);}
            if(b.dataset.a==='archives'){
                root.querySelector('#la-progress').textContent='Starting archive scan…';
                const r=await onScanArchives(p=>{root.querySelector('#la-progress').textContent=`${p.phase}: ${p.character||''} · ${p.indexedChats}/${p.totalChats} chats`;});
                root.querySelector('#la-progress').textContent=`Finished: ${r.indexedChats}/${r.totalChats} chats indexed; ${r.failedChats} failed.`;
                toastr.success(`Indexed ${r.indexedChats} archived chats.`);
                if(r.errors.length) console.warn('[Load Administrator] Archive scan errors:',r.errors);
            }
            if(b.dataset.a==='memory'){
                const input=root.querySelector('#la-memory-input'); memory.add(input.value); input.value=''; toastr.success('Memory saved locally.');
            }
            if(b.dataset.a==='export')await onExport();
            if(b.dataset.a==='clear'&&confirm('Permanently clear Load Administrator memory, archive index, and local observations? Your original SillyTavern chats will not be touched.')){await onClear();toastr.info('Local Load data cleared.');}
            await render();
        } catch(err){console.error('[Load Administrator]',err);toastr.error(err.message||'Action failed.');}
        finally{b.disabled=false;}
    });
    await render(); return root;
}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
