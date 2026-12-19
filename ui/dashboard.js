export async function buildDashboard({storage,archiveDb,memory,onScanChat,onScanCharacters,onScanArchives,onExport,onClear}) {
    const root=document.createElement('section'); root.id='load-admin-root'; root.className='load-admin';
    root.innerHTML=`<details open><summary><span class="la-mark">L</span> LOAD ADMINISTRATOR <small>v0.2.1 · ЛОКАЛЬНО</small></summary>
    <div class="la-body"><div class="la-status">ЛИЧНАЯ КОНСОЛЬ LOAD <span>ТОЛЬКО ЛОКАЛЬНО · ДЕЙСТВИЯ ПО ПОДТВЕРЖДЕНИЮ</span></div>
    <p class="la-intro">Я могу анализировать переписки, которые ты решишь добавить в индекс. Я не буду удалять, редактировать или перемещать данные без твоего явного разрешения.</p>
    <div class="la-grid"><button data-a="archives">Индексировать все архивы персонажей</button><button data-a="chat">Просканировать текущий чат</button><button data-a="chars">Индексировать карточки персонажей</button><button data-a="export">Экспортировать резервную копию</button></div>
    <div class="la-progress" id="la-progress">Готово к работе.</div><div class="la-stats" id="la-stats"></div>
    <h4>Обзор проиндексированных переписок</h4><div id="la-overview" class="la-list">Пока нет данных.</div>
    <h4>Постоянная память</h4><div class="la-memory-add"><textarea id="la-memory-input" rows="2" placeholder="Факт или мысль, которую Load должен сохранить..."></textarea><button data-a="memory">Сохранить в память</button></div><div id="la-memories" class="la-list"></div>
    <h4>Ожидающие подтверждения предложения</h4><div id="la-pending" class="la-list"></div>
    <h4>Последние наблюдения</h4><div id="la-events" class="la-list"></div>
    <p class="la-warning">Для доступа к архивам используются локальные API SillyTavern. Индекс хранится в IndexedDB этого браузера. Текущая версия собирает статистику архивов, но пока не выполняет семантический анализ с помощью языковой модели и не определяет мотивы автоматически.</p>
    <button class="menu_button" data-a="clear">Очистить все локальные данные Load</button></div></details>`;
    const render=async()=>{
        const d=storage.get();
        const archiveCount=await archiveDb.count().catch(()=>0);
        root.querySelector('#la-stats').innerHTML=`<div><b>${archiveCount}</b><span>Чатов в индексе</span></div><div><b>${d.characters.length}</b><span>Карточек</span></div><div><b>${d.events.length}</b><span>Событий</span></div><div><b>${d.memories.length}</b><span>Записей в памяти</span></div>`;
        root.querySelector('#la-pending').innerHTML=d.pendingActions.slice(0,8).map(x=>`<div class="la-item"><b>${esc(x.type)}</b> · ${esc(x.target)}<small>${esc(x.reason)} — ${esc(x.status)}</small></div>`).join('')||'<i>Нет ожидающих предложений.</i>';
        root.querySelector('#la-events').innerHTML=d.events.slice(0,6).map(x=>`<div class="la-item"><b>${esc(x.type)}</b><small>${new Date(x.timestamp).toLocaleString('ru-RU')}</small></div>`).join('')||'<i>Наблюдений пока нет.</i>';
        root.querySelector('#la-memories').innerHTML=d.memories.slice(0,30).map(x=>`<div class="la-item"><b>${esc(x.category)}</b> ${esc(x.text)}<small>${x.confidence==='confirmed'?'Подтверждено пользователем':'Не проверено'} · ${new Date(x.createdAt).toLocaleString('ru-RU')} <button data-remove-memory="${esc(x.id)}">Забыть</button></small></div>`).join('')||'<i>Память пуста.</i>';
        const overview=await memory.buildOverview();
        root.querySelector('#la-overview').innerHTML=overview.chatCount?`<div class="la-item">${overview.chatCount} чатов · ${overview.messageCount} сообщений (из них твоих: ${overview.userMessageCount})</div>${overview.characterChatFrequency.map(x=>`<div class="la-item">${esc(x.name)} <small>${x.count} чатов в индексе</small></div>`).join('')}`:'<i>Пока нет проиндексированных переписок.</i>';
    };
    root.addEventListener('click',async e=>{
        const remove=e.target.closest('[data-remove-memory]');
        if(remove){storage.removeMemory(remove.dataset.removeMemory);await render();return;}
        const b=e.target.closest('[data-a]'); if(!b)return;
        try {
            b.disabled=true;
            if(b.dataset.a==='chat'){const r=await onScanChat();storage.addScan(r);toastr.success(`Локальный снимок сохранён. Сообщений: ${r.messageCount}.`);}
            if(b.dataset.a==='chars'){const r=onScanCharacters();storage.setCharacters(r);toastr.success(`Проиндексировано карточек персонажей: ${r.length}.`);}
            if(b.dataset.a==='archives'){
                root.querySelector('#la-progress').textContent='Начинаю сканирование архивов…';
                const r=await onScanArchives(p=>{root.querySelector('#la-progress').textContent=`${({listing:'Получаю список архивов',indexing:'Индексирую переписки'}[p.phase]||p.phase)}: ${p.character||''} · ${p.indexedChats}/${p.totalChats} чатов`;});
                root.querySelector('#la-progress').textContent=`Завершено: проиндексировано ${r.indexedChats} из ${r.totalChats} чатов; ошибок: ${r.failedChats}.`;
                toastr.success(`Проиндексировано архивных чатов: ${r.indexedChats}.`);
                if(r.errors.length) console.warn('[Load Administrator] Ошибки сканирования архивов:',r.errors);
            }
            if(b.dataset.a==='memory'){
                const input=root.querySelector('#la-memory-input'); memory.add(input.value); input.value=''; toastr.success('Запись сохранена локально.');
            }
            if(b.dataset.a==='export')await onExport();
            if(b.dataset.a==='clear'&&confirm('Безвозвратно очистить память Load, индекс архивов и локальные наблюдения? Исходные чаты SillyTavern не будут затронуты.')){await onClear();toastr.info('Локальные данные Load очищены.');}
            await render();
        } catch(err){console.error('[Load Administrator]',err);toastr.error(err.message||'Не удалось выполнить действие.');}
        finally{b.disabled=false;}
    });
    await render(); return root;
}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}