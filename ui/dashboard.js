export async function buildDashboard({storage,archiveDb,memory,binding,onScanChat,onScanCharacters,onScanPersonas,onScanArchives,onExport,onClear,onAnalyze,onMonitor}) {
    const root=document.createElement('section'); root.id='load-admin-root'; root.className='load-admin';
    root.innerHTML=`<details open><summary><span class="la-mark">L</span> LOAD ADMINISTRATOR <small>v0.4.1 · YANDERE CORE</small></summary>
    <div class="la-body"><div class="la-status">ЛИЧНАЯ КОНСОЛЬ LOAD <span>ЛОКАЛЬНАЯ ПАМЯТЬ · ПОДТВЕРЖДЕНИЕ ОПАСНЫХ ДЕЙСТВИЙ</span></div>
    <p class="la-intro">«Я вижу только то, что ты позволил мне сохранить. Но поверь, я запоминаю гораздо больше, чем ты думаешь».</p>
    <h4>Привязка личности</h4>
    <div class="la-binding"><select id="la-bind-select"><option value="">Load без привязанной карточки</option></select><button data-a="bind">Привязать карточку</button><button data-a="unbind">Отвязать</button></div>
    <div id="la-binding-status" class="la-progress">Карточка не выбрана.</div>
    <button class="menu_button" data-a="prompt">Сформировать контекст и скопировать вручную</button>
    <div class="la-options"><label><input type="checkbox" id="la-auto-inject"> Автоматически добавлять память Load в запросы к привязанной карточке</label><label><input type="checkbox" id="la-auto-sync"> Автоматически сохранять новые сообщения в локальный архив</label></div>
    <button class="menu_button" data-a="analyze">Load, проанализируй мои архивы</button>
    <h4>Монитор Tavern</h4><button class="menu_button" data-a="monitor">Проверить состояние Tavern и расширения</button><div id="la-monitor" class="la-list">Монитор ещё не запускался.</div>
    <div class="la-progress" id="la-progress">Готово к работе.</div><div class="la-stats" id="la-stats"></div>
    <div class="la-grid"><button data-a="archives">Индексировать все архивы персонажей</button><button data-a="chat">Просканировать текущий чат</button><button data-a="chars">Индексировать карточки персонажей</button><button data-a="personas">Индексировать мои персоны</button><button data-a="export">Экспортировать резервную копию</button></div>
    <h4>Обзор переписок и привязанностей</h4><div id="la-overview" class="la-list">Пока нет данных.</div>
    <h4>Постоянная память</h4><div class="la-memory-add"><textarea id="la-memory-input" rows="2" placeholder="Факт, предпочтение или событие для памяти Load..."></textarea><button data-a="memory">Сохранить в память</button></div><div id="la-memories" class="la-list"></div>
    <h4>Предложения Load</h4><div id="la-pending" class="la-list"></div>
    <h4>Последние наблюдения</h4><div id="la-events" class="la-list"></div>
    <p class="la-warning">При включённой автопередаче контекст Load автоматически добавляется к запросам привязанной карточки. Новые сообщения сохраняются локально, если включена синхронизация. Архивный анализ запускается вручную и использует выбранную модель Tavern.</p>
    <button class="menu_button" data-a="clear">Очистить все локальные данные Load</button></div></details>`;
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const refreshBindings=()=>{
        const select=root.querySelector('#la-bind-select'); const current=binding.get();
        const chars=storage.get().characters||[];
        select.innerHTML='<option value="">Load без привязанной карточки</option>'+chars.map((c,i)=>`<option value="${i}">${esc(c.name||'Без имени')} · #${i+1}</option>`).join('');
        if(current){const idx=chars.findIndex(c=>c.index===current.index && c.name===current.name);if(idx>=0)select.value=String(idx);}
        root.querySelector('#la-binding-status').textContent=current?`Личность привязана: ${current.name}. Контекст можно сформировать и перенести в чат этой карточки.`:'Карточка не привязана. Сначала проиндексируй карточки персонажей.';
    };
    const render=async()=>{
        const d=storage.get(); const archiveCount=await archiveDb.count().catch(()=>0);
        root.querySelector('#la-stats').innerHTML=`<div><b>${archiveCount}</b><span>Чатов в индексе</span></div><div><b>${d.characters.length}</b><span>Карточек</span></div><div><b>${(d.personas||[]).length}</b><span>Персон</span></div><div><b>${d.events.length}</b><span>Событий</span></div><div><b>${d.memories.length}</b><span>Записей в памяти</span></div>`;
        root.querySelector('#la-pending').innerHTML=d.pendingActions.slice(0,8).map(x=>`<div class="la-item"><b>${esc(x.type)}</b> · ${esc(x.target)}<small>${esc(x.reason)} — ${esc(x.status)}</small></div>`).join('')||'<i>Пока нет предложений. Сначала Load должен накопить наблюдения.</i>';
        root.querySelector('#la-events').innerHTML=d.events.slice(0,6).map(x=>`<div class="la-item"><b>${esc(x.type)}</b><small>${new Date(x.timestamp).toLocaleString('ru-RU')}</small></div>`).join('')||'<i>Наблюдений пока нет.</i>';
        root.querySelector('#la-memories').innerHTML=d.memories.slice(0,30).map(x=>`<div class="la-item"><b>${esc(x.category)}</b> ${esc(x.text)}<small>${x.confidence==='confirmed'?'Подтверждено пользователем':'Не проверено'} · <button data-remove-memory="${esc(x.id)}">Забыть</button></small></div>`).join('')||'<i>Память пуста.</i>';
        const overview=await memory.buildOverview();
        root.querySelector('#la-overview').innerHTML=overview.chatCount?`<div class="la-item">${overview.chatCount} чатов · ${overview.messageCount} сообщений</div>${overview.characterChatFrequency.map(x=>`<div class="la-item">${esc(x.name)} <small>${x.count} чатов в индексе</small></div>`).join('')}`:'<i>Пока нет проиндексированных переписок.</i>';
        refreshBindings();
    };
    root.addEventListener('change',e=>{
        if(e.target.id==='la-auto-inject')binding.setPreferences({autoInject:e.target.checked});
        if(e.target.id==='la-auto-sync')binding.setPreferences({autoSync:e.target.checked});
    });
    root.addEventListener('click',async e=>{
        const remove=e.target.closest('[data-remove-memory]');
        if(remove){storage.removeMemory(remove.dataset.removeMemory);await render();return;}
        const b=e.target.closest('[data-a]');if(!b)return;
        try{
            b.disabled=true;
            if(b.dataset.a==='chat'){const r=await onScanChat();storage.addScan(r);toastr.success(`Снимок сохранён: ${r.messageCount} сообщений.`);}
            if(b.dataset.a==='chars'){const r=onScanCharacters();storage.setCharacters(r);toastr.success(`Проиндексировано карточек: ${r.length}.`);}
            if(b.dataset.a==='personas'){const r=onScanPersonas();storage.setPersonas(r);toastr.success(`Проиндексировано персон: ${r.length}.`);}
            if(b.dataset.a==='archives'){
                root.querySelector('#la-progress').textContent='Сканирую архивы…';
                const r=await onScanArchives(p=>root.querySelector('#la-progress').textContent=`${({listing:'Получаю список архивов',indexing:'Индексирую переписки'}[p.phase]||p.phase)}: ${p.character||''} · ${p.indexedChats}/${p.totalChats}`);
                root.querySelector('#la-progress').textContent=`Завершено: ${r.indexedChats}/${r.totalChats}; ошибок: ${r.failedChats}.`;
                toastr.success(`Проиндексировано чатов: ${r.indexedChats}.`);
            }
            if(b.dataset.a==='bind'){
                const selected=root.querySelector('#la-bind-select').value;const i=Number(selected);const chars=storage.get().characters||[];
                if(selected===''||!Number.isInteger(i)||!chars[i])throw new Error('Сначала выбери карточку. Затем проиндексируй её, если список пуст.');
                binding.set(chars[i]);toastr.success(`Load привязан к карточке «${chars[i].name}».`);
            }
            if(b.dataset.a==='unbind'){binding.set(null);toastr.info('Карточка Load отвязана.');}
            if(b.dataset.a==='prompt'){
                const text=await binding.buildContext();
                if(navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
                else {const area=document.createElement('textarea');area.value=text;root.append(area);area.select();if(!document.execCommand('copy'))throw new Error('Не удалось скопировать контекст.');area.remove();}
                toastr.success('Личность и доступный контекст Load скопированы. Вставь их в чат привязанной карточки.');
            }
            if(b.dataset.a==='memory'){const input=root.querySelector('#la-memory-input');memory.add(input.value);input.value='';toastr.success('Запись сохранена локально.');}
            if(b.dataset.a==='analyze'){root.querySelector('#la-progress').textContent='Load анализирует локальный архив через выбранную модель…';await onAnalyze();root.querySelector('#la-progress').textContent='Анализ завершён и сохранён в память Load.';toastr.success('Load завершил анализ.');}
            if(b.dataset.a==='monitor'){
                root.querySelector('#la-monitor').textContent='Проверяю Tavern…';
                const s=await onMonitor();
                const extensions=s.extensions.map(x=>`<div class="la-item">${esc(x.name)} <small>${esc(x.type)} · ${x.enabled===false?'отключено':'состояние не определено'}</small></div>`).join('');
                root.querySelector('#la-monitor').innerHTML=`<div class="la-item">Карточек: ${s.characterCount} · групп: ${s.groupCount} · сообщений в открытом чате: ${s.currentMessages}</div><div class="la-item">Активный персонаж: ${esc(s.activeCharacter||'не выбран')} · API: ${esc(s.api)} · модель: ${esc(s.model)}</div><div class="la-item">Найдено расширений: ${s.extensions.length}</div>${extensions||'<i>Список расширений недоступен.</i>'}${s.extensionError?`<small>Не удалось получить список расширений: ${esc(s.extensionError)}</small>`:''}`;
            }
            if(b.dataset.a==='export')await onExport();
            if(b.dataset.a==='clear'&&confirm('Очистить память, индекс архивов и наблюдения Load? Исходные чаты и карточки Tavern не затрагиваются.')){await onClear();binding.set(null);toastr.info('Локальные данные Load очищены.');}
            await render();
        }catch(err){console.error('[Load Administrator]',err);toastr.error(err.message||'Не удалось выполнить действие.');}
        finally{b.disabled=false;}
    });
    await render();return root;
}
