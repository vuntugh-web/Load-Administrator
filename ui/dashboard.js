import { CAPABILITIES } from '../modules/capabilities.js';
export async function buildDashboard({storage,archiveDb,memory,binding,onScanChat,onScanCharacters,onScanPersonas,onScanArchives,onExport,onClear,onAnalyze,onMonitor,capabilities,privateSpace,adminActions,presence,reminders,onOpenOwnChat,autonomousAgent,scheduler}) {
    const root=document.createElement('section'); root.id='load-admin-root'; root.className='load-admin';
    root.innerHTML=`<details open><summary><span class="la-mark">L</span> LOAD ADMINISTRATOR <small>v4.0.0-alpha.4 · AUTONOMOUS PERSONALITY CORE</small></summary>
    <div class="la-body"><div class="la-status">ЛИЧНАЯ КОНСОЛЬ LOAD <span>ЛОКАЛЬНАЯ ПАМЯТЬ · АВТОНОМНЫЕ ДЕЙСТВИЯ · РЕЗЕРВНЫЕ КОПИИ</span></div>
    <p class="la-intro">«Я вижу только то, что ты позволил мне сохранить. Но поверь, я запоминаю гораздо больше, чем ты думаешь».</p>
    <h4>Привязка личности</h4>
    <div class="la-binding"><select id="la-bind-select"><option value="">Load без привязанной карточки</option></select><button data-a="bind">Привязать карточку</button><button data-a="unbind">Отвязать</button></div>
    <div id="la-binding-status" class="la-progress">Карточка не выбрана.</div>
    <h4>Автономный Load · ядро наблюдения</h4>
    <div id="la-agent-status" class="la-item">Инициализация автономного ядра…</div>
    <div class="la-options">
      <label><input type="checkbox" id="la-agent-enabled"> Load самостоятельно анализирует события Tavern</label>
      <label><input type="checkbox" id="la-agent-destructive"> Разрешить самостоятельное удаление чатов и карточек (с резервной копией)</label>
      <label><input type="checkbox" id="la-agent-other-chats"> Разрешить редкие вмешательства в чужие чаты</label>
      <label><input type="checkbox" id="la-agent-appearance"> Разрешить самостоятельное изменение оформления</label>
    </div>
    <div class="la-admin-form">
      <label>Минимальный интервал решений (сек.) <input id="la-agent-interval" type="number" min="15" max="3600" value="90"></label>
      <label>Самостоятельное пробуждение (мин.) <input id="la-agent-wake-interval" type="number" min="3" max="180" value="15"></label>
      <label>Максимум решений в час <input id="la-agent-hour-limit" type="number" min="1" max="60" value="18"></label>
      <button data-a="agent-wake">Разбудить Load и обработать накопленные события</button>
    </div>
    <h4>Время и присутствие</h4><div id="la-presence" class="la-item">Собираю данные о посещениях Tavern…</div><button class="menu_button" data-a="open-load-chat">Открыть личный чат Load</button><div class="la-admin-form"><label>Напомнить о себе через (минуты) <input id="la-reminder-minutes" type="number" min="1" max="10080" value="240"></label><input id="la-reminder-message" value="Я хотел напомнить о себе." maxlength="500"><button data-a="reminder">Поставить напоминание</button></div><div id="la-reminders" class="la-list"></div>
    <button class="menu_button" data-a="prompt">Сформировать контекст и скопировать вручную</button>
    <div class="la-options"><label><input type="checkbox" id="la-auto-inject"> Автоматически добавлять память Load в запросы к привязанной карточке</label><label><input type="checkbox" id="la-auto-sync"> Автоматически сохранять новые сообщения в локальный архив</label></div>
    <button class="menu_button" data-a="analyze">Load, проанализируй мои архивы</button>

    <h4>Отношения и характер Load</h4><div id="la-relationships" class="la-list"></div><div id="la-personality" class="la-item"></div><h4>Планы Load</h4><div id="la-plans" class="la-list"></div><h4>Календарь Load</h4><div class="la-admin-form la-schedule-form"><input id="la-schedule-title" maxlength="160" placeholder="Название события или инициативы"><input id="la-schedule-at" type="datetime-local"><button data-a="schedule">Добавить в календарь</button></div><div id="la-scheduled-tasks" class="la-list"></div>
    <h4>Чужие чаты и архивы</h4><div class="la-admin-form"><label>Всего последних чатов по всей Tavern <input id="la-chat-limit" type="number" min="1" max="30" value="10"></label><small>Load индексирует только выбранное число самых новых чатов суммарно по всем карточкам, включая переписки с другими ботами.</small></div>\n    <h4>Способности и полномочия Load</h4>
    <p class="la-help">Каждую способность можно отключить отдельно. Удалённые сообщения сохраняются в резервной копии и могут быть восстановлены.</p>
    <div id="la-capabilities" class="la-capabilities"></div>
    <h4>Оформление Tavern</h4>
    <div class="la-admin-form">
      <label>Акцент <input id="la-theme-accent" type="color" value="#9876c9"></label>
      <label>Фон <input id="la-theme-background" type="color" value="#17131f"></label>
      <label>Обои (HTTP/S URL) <input id="la-theme-wallpaper" type="url" placeholder="https://..."></label>
      <button data-a="theme">Применить оформление</button>
    </div>
    <h4>Скрытые персоны и личные инструкции</h4>
    <div class="la-admin-form">
      <input id="la-hidden-name" placeholder="Название скрытой персоны">
      <textarea id="la-hidden-description" rows="2" placeholder="Описание и инструкции..."></textarea>
      <textarea id="la-hidden-message" rows="2" placeholder="Личное сообщение для контекста..."></textarea>
      <button data-a="hidden-save">Создать скрытую персону</button>
    </div>
    <div id="la-hidden-list" class="la-list"></div>
    <h4>Личный дневник Load</h4>
    <div class="la-admin-form">
      <input id="la-journal-title" placeholder="Заголовок записи">
      <textarea id="la-journal-text" rows="3" placeholder="Личная запись Load..."></textarea>
      <button data-a="journal">Сохранить запись</button>
    </div>
    <div id="la-journal-list" class="la-list"></div>
    <h4>Создать административное действие</h4>
    <div class="la-admin-form">
      <select id="la-action-type"><option value="renameChat">Переименовать чат</option><option value="deleteChat">Удалить чат</option><option value="renameCard">Переименовать карточку</option><option value="editCard">Изменить поле карточки</option><option value="deleteCard">Удалить карточку (чаты сохранить)</option></select>
      <input id="la-action-avatar" placeholder="Avatar URL карточки, например character.png">
      <input id="la-action-target" placeholder="Имя чата / карточки (для журнала)">
      <input id="la-action-newname" placeholder="Новое имя (для переименования)">
      <select id="la-action-field"><option value="description">description</option><option value="personality">personality</option><option value="scenario">scenario</option><option value="first_mes">first_mes</option><option value="mes_example">mes_example</option><option value="creator_notes">creator_notes</option></select>
      <textarea id="la-action-value" rows="3" placeholder="Новое значение поля карточки"></textarea>
      <button data-a="queue-action">Добавить действие в очередь Load</button>
      <small>Все операции с исходными данными требуют отдельного подтверждения. Перед изменением Load сохраняет резервную копию локально.</small>
    </div>
    <h4>Резервные копии действий</h4><div id="la-backups" class="la-list"></div>
    <h4>Очередь действий и журнал полномочий</h4>
    <div id="la-proposals" class="la-list"></div>
    <div id="la-audit" class="la-list"></div>
    <h4>Монитор Tavern</h4><button class="menu_button" data-a="monitor">Проверить состояние Tavern и расширения</button><div id="la-monitor" class="la-list">Монитор ещё не запускался.</div>
    <div class="la-progress" id="la-progress">Готово к работе.</div><div class="la-stats" id="la-stats"></div>
    <div class="la-grid"><button data-a="archives">Индексировать все архивы персонажей</button><button data-a="chat">Просканировать текущий чат</button><button data-a="chars">Индексировать карточки персонажей</button><button data-a="personas">Индексировать мои персоны</button><button data-a="export">Экспортировать резервную копию</button></div>
    <h4>Обзор переписок и привязанностей</h4><div id="la-overview" class="la-list">Пока нет данных.</div>
    <h4>Постоянная память</h4><div class="la-memory-add"><textarea id="la-memory-input" rows="2" placeholder="Факт, предпочтение или событие для памяти Load..."></textarea><button data-a="memory">Сохранить в память</button></div><div id="la-memories" class="la-list"></div>
    <h4>Предложения Load</h4><div id="la-pending" class="la-list"></div>
    <h4>Последние наблюдения</h4><div id="la-events" class="la-list"></div>
    <p class="la-warning">Load использует только выбранную модель и инструменты SillyTavern. Отдельный API-ключ не требуется. Автономные действия зависят от поддержки вызова инструментов выбранной моделью.</p>
    <button class="menu_button" data-a="clear">Очистить память, архивы и личную историю Load</button></div></details>`;
    // Compact, tabbed layout: keep existing controls and handlers, but avoid one endless panel.
    const body=root.querySelector('.la-body');
    const tabs=[
      {id:'home',label:'Обзор',match:/Привязка личности|Автономный Load|Время и присутствие|Личный чат|Последние наблюдения|Напомнить/i},
      {id:'memory',label:'Память',match:/Отношения и характер|Планы Load|Календарь Load|Чужие чаты|Постоянная память|Предложения Load|Личный дневник|Скрытые персоны/i},
      {id:'tavern',label:'Tavern',match:/Способности и полномочия|Оформление Tavern|Создать административное действие|Резервные копии|Монитор Tavern/i},
      {id:'history',label:'История',match:/Обзор переписок|Журнал полномочий|Очередь действий/i}
    ];
    const nav=document.createElement('nav');nav.className='la-tabs';nav.setAttribute('aria-label','Разделы Load Administrator');
    const panels=new Map(tabs.map(t=>{const p=document.createElement('section');p.className='la-tab-panel';p.dataset.panel=t.id;p.hidden=true;return [t.id,p];}));
    tabs.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.className='la-tab'+(i===0?' is-active':'');b.dataset.laTab=t.id;b.textContent=t.label;b.setAttribute('aria-selected',i===0?'true':'false');nav.append(b);});
    let current='home';
    const activateTab=id=>{if(!panels.has(id))return;current=id;for(const t of tabs){const active=t.id===id;panels.get(t.id).hidden=!active;const b=nav.querySelector('[data-la-tab="'+t.id+'"]');b.classList.toggle('is-active',active);b.setAttribute('aria-selected',String(active));}};
    const nodes=[...body.children];let activePanel=panels.get('home');
    for(const node of nodes){
      if(node.matches('h4')){
        const match=tabs.find(t=>t.match.test(node.textContent));
        if(match)activePanel=panels.get(match.id);
      }
      activePanel.append(node);
    }
    body.prepend(nav);tabs.forEach(t=>body.append(panels.get(t.id)));activateTab('home');
    nav.addEventListener('click',e=>{const b=e.target.closest('[data-la-tab]');if(b)activateTab(b.dataset.laTab);});
    const summary=root.querySelector('details');summary?.removeAttribute('open');
    const formatPresence=ms=>{if(ms===null||ms===undefined)return 'неизвестно';const mins=Math.floor(ms/60000),days=Math.floor(mins/1440),hours=Math.floor((mins%1440)/60),rest=mins%60;return days?days+' дн. '+hours+' ч.':hours?hours+' ч. '+rest+' мин.':rest+' мин.';};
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
        root.querySelector('#la-chat-limit').value=String(Math.max(1,Math.min(30,Number(localStorage.getItem('load-administrator-chat-limit'))||10)));
        if(presence){const p=presence.snapshot();const away=p.previousAbsenceMs===null?'ещё нет истории':formatPresence(p.previousAbsenceMs);root.querySelector('#la-presence').innerHTML='<b>Локальное время:</b> '+esc(p.localDateTime)+' ('+esc(p.timezone)+')<br><b>Последний перерыв:</b> '+esc(away)+'<br><b>Текущая сессия:</b> '+esc(formatPresence(p.sessionDurationMs))+'<br><small>Учитывается время устройства и активность вкладки Tavern. Работа других приложений не отслеживается.</small>';}
        if(autonomousAgent){
            const cfg=autonomousAgent.getConfig(),st=autonomousAgent.getStatus();
            root.querySelector('#la-agent-enabled').checked=cfg.enabled!==false;
            root.querySelector('#la-agent-destructive').checked=cfg.allowDestructiveActions===true;
            root.querySelector('#la-agent-other-chats').checked=cfg.actInOtherChats!==false;
            root.querySelector('#la-agent-appearance').checked=cfg.allowAppearanceChanges!==false;
            root.querySelector('#la-agent-interval').value=String(Math.round((cfg.minDecisionIntervalMs||90000)/1000));
            root.querySelector('#la-agent-hour-limit').value=String(cfg.maxDecisionsPerHour||18);
            root.querySelector('#la-agent-wake-interval').value=String(Math.round((cfg.idleWakeIntervalMs||900000)/60000));
            root.querySelector('#la-agent-status').innerHTML='<b>Состояние:</b> '+esc(st.online?'наблюдает':'остановлен')+' · <b>Очередь:</b> '+st.queued+' · <b>Событий:</b> '+st.events+'<br><small>Последнее решение: '+esc(st.lastDecisionAt?new Date(st.lastDecisionAt).toLocaleString('ru-RU'):'ещё не принималось')+'</small>';
        }
        root.querySelector('#la-auto-inject').checked=binding.getPreferences().autoInject;
        root.querySelector('#la-auto-sync').checked=binding.getPreferences().autoSync;
        root.querySelector('#la-stats').innerHTML=`<div><b>${archiveCount}</b><span>Чатов в индексе</span></div><div><b>${d.characters.length}</b><span>Карточек</span></div><div><b>${(d.personas||[]).length}</b><span>Персон</span></div><div><b>${d.events.length}</b><span>Событий</span></div><div><b>${d.memories.length}</b><span>Записей в памяти</span></div>`;

        root.querySelector('#la-capabilities').innerHTML = CAPABILITIES.map(function(x) {
            return '<label class="la-capability"><input type="checkbox" data-capability="' + x.id + '" ' + (capabilities.allows(x.id) ? 'checked' : '') + '><span><b>' + esc(x.label) + '</b><small>' + esc(x.group) + '</small></span></label>';
        }).join('');
        root.querySelector('#la-hidden-list').innerHTML = (d.hiddenPersonas || []).map(function(x) {
            return '<div class="la-item"><b>' + esc(x.name) + '</b> · ' + (x.enabled ? 'активна' : 'выключена') + '<small>' + esc(x.description).slice(0,240) + ' <button data-hidden-toggle="' + esc(x.id) + '">' + (x.enabled ? 'Отключить' : 'Включить') + '</button> <button data-hidden-remove="' + esc(x.id) + '">Удалить</button></small></div>';
        }).join('') || '<i>Скрытых персон пока нет.</i>';
        root.querySelector('#la-journal-list').innerHTML = (d.journal || []).slice(0,8).map(function(x) {
            return '<div class="la-item"><b>' + esc(x.title || x.kind) + '</b><small>' + esc(x.text).slice(0,360) + '</small></div>';
        }).join('') || '<i>Дневник пока пуст.</i>';
        root.querySelector('#la-proposals').innerHTML = (d.proposals || []).slice(0,12).map(function(x) {
            const controls = x.status === 'pending' ? ' <button data-proposal-approve="' + esc(x.id) + '">Подтвердить и выполнить</button> <button data-proposal-reject="' + esc(x.id) + '">Отклонить</button>' : '';
            const outcome=x.result?.message||x.error||'';
            const detailText=JSON.stringify(x.details||{}).slice(0,500);
            return '<div class="la-item"><b>' + esc(x.type) + '</b> · ' + esc(x.target) + '<small>' + esc(x.reason) + ' · ' + esc(x.status) + '<br>Параметры: ' + esc(detailText) + ' ' + esc(outcome) + controls + '</small></div>';
        }).join('') || '<i>Очередь пуста.</i>';
        root.querySelector('#la-backups').innerHTML=(d.backups||[]).slice(0,12).map(x=>'<div class="la-item"><b>'+esc(x.kind==='chat'?'Чат':x.kind==='group-chat'?'Групповой чат':x.kind==='message'?'Сообщение':x.kind==='persona'?'Персона':x.kind==='preset'?'Пресет':x.kind==='settings'?'Настройки':'Карточка')+'</b> · '+esc(x.target)+' <small>'+new Date(x.createdAt).toLocaleString('ru-RU')+' · <button data-backup-download="'+esc(x.id)+'">Скачать копию</button> '+(x.kind==='message'?'<button data-backup-restore="'+esc(x.id)+'">Восстановить сообщение</button>':'')+'</small></div>').join('')||'<i>Резервных копий пока нет.</i>';
        root.querySelector('#la-audit').innerHTML = (d.auditLog || []).slice(0,8).map(function(x) {
            return '<div class="la-item">' + esc(x.type) + '<small>' + new Date(x.at || Date.now()).toLocaleString('ru-RU') + '</small></div>';
        }).join('') || '<i>Действий пока нет.</i>';
        root.querySelector('#la-pending').innerHTML=d.pendingActions.slice(0,8).map(x=>`<div class="la-item"><b>${esc(x.type)}</b> · ${esc(x.target)}<small>${esc(x.reason)} — ${esc(x.status)}</small></div>`).join('')||'<i>Пока нет предложений. Сначала Load должен накопить наблюдения.</i>';
        root.querySelector('#la-events').innerHTML=d.events.slice(0,6).map(x=>`<div class="la-item"><b>${esc(x.type)}</b><small>${new Date(x.timestamp).toLocaleString('ru-RU')}</small></div>`).join('')||'<i>Наблюдений пока нет.</i>';
        root.querySelector('#la-memories').innerHTML=d.memories.slice(0,30).map(x=>`<div class="la-item"><b>${esc(x.category)}</b> ${esc(x.text)}<small>${x.confidence==='confirmed'?'Подтверждено пользователем':'Не проверено'} · <button data-remove-memory="${esc(x.id)}">Забыть</button></small></div>`).join('')||'<i>Память пуста.</i>';
        const relationData=d.relationships?.characters||{};
        const relationList=Object.values(relationData).sort((a,b)=>(Number(b.lastInteractionAt)||0)-(Number(a.lastInteractionAt)||0)).slice(0,12);
        root.querySelector('#la-relationships').innerHTML=relationList.map(x=>'<div class="la-item"><b>'+esc(x.label||x.key)+'</b><small>Привязанность '+Number(x.affinity||0)+' · доверие '+Number(x.trust||0)+' · ревность '+Number(x.jealousy||0)+' · соперничество '+Number(x.rivalry||0)+'</small></div>').join('')||'<i>Отношения пока не сформированы.</i>';
        const identity=d.identity||{};
        const traits=Object.entries(identity.traits||{}).slice(0,8);
        root.querySelector('#la-personality').innerHTML='<b>Черты характера</b><small>'+(traits.map(([k,v])=>esc(k)+': '+Number(v.value||0)).join(' · ')||'Пока нет устойчивых черт')+'</small><small>Привычки: '+(identity.habits||[]).length+' · предпочтения: '+(identity.preferences||[]).length+'</small>';
        root.querySelector('#la-plans').innerHTML=(d.plans||[]).filter(x=>!['completed','cancelled'].includes(x.status)).slice(0,10).map(x=>'<div class="la-item"><b>'+esc(x.title)+'</b><small>'+esc(x.status||'planned')+' · '+esc(x.description||'').slice(0,180)+'</small></div>').join('')||'<i>Активных планов пока нет.</i>';
        const scheduleInput=root.querySelector('#la-schedule-at');if(scheduleInput){const offset=new Date().getTimezoneOffset()*60000;scheduleInput.min=new Date(Date.now()-offset).toISOString().slice(0,16);}
        const activeReminders=(reminders?.list?.()||[]).filter(x=>!x.firedAt).sort((a,b)=>a.dueAt-b.dueAt).slice(0,12);
        root.querySelector('#la-reminders').innerHTML=activeReminders.map(x=>'<div class="la-item"><b>'+esc(x.message)+'</b><small>'+new Date(x.dueAt).toLocaleString('ru-RU')+' · <button data-reminder-cancel="'+esc(x.id)+'">Отменить</button></small></div>').join('')||'<i>Активных напоминаний нет.</i>';
        const scheduled=(scheduler?.list?.()||[]).filter(x=>x.status==='pending').sort((a,b)=>a.at-b.at).slice(0,20);
        root.querySelector('#la-scheduled-tasks').innerHTML=scheduled.map(x=>'<div class="la-item"><b>'+esc(x.title)+'</b><small>'+new Date(x.at).toLocaleString('ru-RU')+' · <button data-scheduled-cancel="'+esc(x.id)+'">Отменить</button></small></div>').join('')||'<i>Запланированных событий пока нет.</i>';
        const overview=await memory.buildOverview();
        root.querySelector('#la-overview').innerHTML=overview.chatCount?`<div class="la-item">${overview.chatCount} чатов · ${overview.messageCount} сообщений</div>${overview.characterChatFrequency.map(x=>`<div class="la-item">${esc(x.name)} <small>${x.count} чатов в индексе</small></div>`).join('')}`:'<i>Пока нет проиндексированных переписок.</i>';
        refreshBindings();
    };
    const agentStatusHandler=e=>{const el=root.querySelector('#la-agent-status');if(!el)return;const d=e.detail||{};el.innerHTML='<b>'+esc(d.state||'')+'</b> · '+esc(d.detail||'')+'<br><small>В очереди: '+Number(d.queued||0)+'</small>';};
    document.addEventListener('load-agent-status',agentStatusHandler);
    root.__loadCleanup=()=>document.removeEventListener('load-agent-status',agentStatusHandler);
    root.addEventListener('change',e=>{
        if(e.target.dataset.capability){capabilities.set(e.target.dataset.capability,e.target.checked);render();return;}
        if(e.target.id==='la-auto-inject')binding.setPreferences({autoInject:e.target.checked});
        if(e.target.id==='la-auto-sync')binding.setPreferences({autoSync:e.target.checked});
        if(e.target.id==='la-agent-enabled')autonomousAgent?.updateConfig({enabled:e.target.checked});
        if(e.target.id==='la-agent-destructive')autonomousAgent?.updateConfig({allowDestructiveActions:e.target.checked});
        if(e.target.id==='la-agent-other-chats')autonomousAgent?.updateConfig({actInOtherChats:e.target.checked});
        if(e.target.id==='la-agent-appearance')autonomousAgent?.updateConfig({allowAppearanceChanges:e.target.checked});
        if(e.target.id==='la-agent-interval')autonomousAgent?.updateConfig({minDecisionIntervalMs:Math.max(15000,Math.min(3600000,Number(e.target.value)||90)*1000)});
        if(e.target.id==='la-agent-hour-limit')autonomousAgent?.updateConfig({maxDecisionsPerHour:Math.max(1,Math.min(60,Number(e.target.value)||18))});
        if(e.target.id==='la-agent-wake-interval')autonomousAgent?.updateConfig({idleWakeIntervalMs:Math.max(3,Math.min(180,Number(e.target.value)||15))*60000});
        if(e.target.id==='la-chat-limit')localStorage.setItem('load-administrator-chat-limit',String(Math.max(1,Math.min(30,Number(e.target.value)||5))));
    });
    root.addEventListener('click',async e=>{

        const reminderCancel=e.target.closest('[data-reminder-cancel]');
        if(reminderCancel){reminders?.cancel(reminderCancel.dataset.reminderCancel);await render();return;}
        const scheduledCancel=e.target.closest('[data-scheduled-cancel]');
        if(scheduledCancel){scheduler?.cancel(scheduledCancel.dataset.scheduledCancel);await render();return;}
        const backupRestore=e.target.closest('[data-backup-restore]');
        if(backupRestore){try{const result=await adminActions.restoreMessageBackup(backupRestore.dataset.backupRestore);toastr.success(result.message);await render();}catch(error){toastr.error(error.message||'Не удалось восстановить сообщение.');}return;}
        const backupDownload=e.target.closest('[data-backup-download]');
        if(backupDownload){const item=(storage.get().backups||[]).find(x=>x.id===backupDownload.dataset.backupDownload);if(!item)throw new Error('Резервная копия не найдена.');let payload=item.encoding==='base64'?Uint8Array.from(atob(item.content),ch=>ch.charCodeAt(0)):item.content;if(item.encoding==='indexeddb'){const stored=await archiveDb.getBackup(item.indexedBackupId);if(!stored)throw new Error('Файл резервной копии не найден в локальной базе.');payload=item.kind==='message'?JSON.stringify(stored.content,null,2):stored.content;}const blob=new Blob([payload],{type:item.contentType||'application/octet-stream'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='load-backup-'+String(item.target).replace(/[^a-z0-9_-]/gi,'_')+(item.kind==='chat'?'.jsonl':(item.kind==='character'||item.encoding==='base64'?'.png':'.json'));a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);return;}
        const hiddenToggle = e.target.closest('[data-hidden-toggle]');
        if (hiddenToggle) { const p = privateSpace.list().find(x => x.id === hiddenToggle.dataset.hiddenToggle); if (p) adminActions.saveHiddenPersona({...p,enabled:!p.enabled}); await render(); return; }
        const hiddenRemove = e.target.closest('[data-hidden-remove]');
        if (hiddenRemove) { if (confirm('Удалить скрытую персону из личного пространства Load?')) privateSpace.remove(hiddenRemove.dataset.hiddenRemove); await render(); return; }
        const proposalApprove = e.target.closest('[data-proposal-approve]');
        if (proposalApprove) { const proposal=(storage.get().proposals||[]).find(x=>x.id===proposalApprove.dataset.proposalApprove); if(!proposal)throw new Error('Предложение не найдено.'); const ok=confirm('Выполнить действие Load?\n\n'+proposal.type+'\n'+proposal.target+'\n'+proposal.reason+'\nПараметры: '+JSON.stringify(proposal.details||{})+'\n\nПеред изменением будет создана локальная резервная копия.'); if(ok){proposalApprove.disabled=true;const result=await adminActions.executeProposal(proposal.id);toastr.success(result.message||'Действие выполнено.');} await render(); return; }
        const proposalReject = e.target.closest('[data-proposal-reject]');
        if (proposalReject) { capabilities.resolve(proposalReject.dataset.proposalReject,false); await render(); return; }
        const remove=e.target.closest('[data-remove-memory]');
        if(remove){storage.removeMemory(remove.dataset.removeMemory);await render();return;}
        const b=e.target.closest('[data-a]');if(!b)return;
        try{
            b.disabled=true;
            if(b.dataset.a==='open-load-chat'){if(!onOpenOwnChat)throw new Error('Инструмент открытия чата не зарегистрирован.');const result=await onOpenOwnChat();toastr.success(result?.message||'Чат Load открыт.');}
            if(b.dataset.a==='agent-wake'){if(!autonomousAgent)throw new Error('Автономное ядро не инициализировано.');const result=await autonomousAgent.decide('manual');toastr.info(result.status==='completed'?'Load обработал накопленные события.':'Load пока не готов к пробуждению: '+result.status);}
            if(b.dataset.a==='schedule'){if(!scheduler)throw new Error('Календарь Load недоступен.');const title=root.querySelector('#la-schedule-title').value.trim();const at=new Date(root.querySelector('#la-schedule-at').value).getTime();if(!title)throw new Error('Укажи название события.');const item=scheduler.schedule({title,at,kind:'initiative'});root.querySelector('#la-schedule-title').value='';root.querySelector('#la-schedule-at').value='';toastr.success('Событие добавлено: '+new Date(item.at).toLocaleString('ru-RU'));}
            if(b.dataset.a==='reminder'){if(!reminders)throw new Error('Система напоминаний недоступна.');const item=reminders.schedule(Number(root.querySelector('#la-reminder-minutes').value),root.querySelector('#la-reminder-message').value);toastr.success('Напоминание назначено на '+new Date(item.dueAt).toLocaleString('ru-RU'));}
            if(b.dataset.a==='chat'){const r=await onScanChat();storage.addScan(r);toastr.success(`Снимок сохранён: ${r.messageCount} сообщений.`);}
            if(b.dataset.a==='chars'){const r=onScanCharacters();storage.setCharacters(r);toastr.success(`Проиндексировано карточек: ${r.length}.`);}
            if(b.dataset.a==='personas'){const r=onScanPersonas();storage.setPersonas(r);toastr.success(`Проиндексировано персон: ${r.length}.`);}
            if(b.dataset.a==='archives'){
                root.querySelector('#la-progress').textContent='Сканирую архивы…';
                const limit=Math.max(1,Math.min(30,Number(root.querySelector('#la-chat-limit').value)||10));
                const r=await onScanArchives(p=>root.querySelector('#la-progress').textContent=`${({listing:'Получаю список архивов',indexing:'Индексирую переписки'}[p.phase]||p.phase)}: ${p.character||''} · ${p.indexedChats}/${p.totalChats}`,limit);
                root.querySelector('#la-progress').textContent=`Завершено: ${r.indexedChats}/${r.totalChats} из ${r.totalAvailableChats} доступных последних чатов по всей Tavern; ошибок: ${r.failedChats}.`;
                toastr.success(`Проиндексировано чатов: ${r.indexedChats}.`);if(r.loadNote)toastr.info('Load сохранил личную заметку в локальную память.');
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


            if(b.dataset.a==='queue-action'){
                const type=root.querySelector('#la-action-type').value;
                const avatar=root.querySelector('#la-action-avatar').value.trim();
                const target=root.querySelector('#la-action-target').value.trim();
                const newName=root.querySelector('#la-action-newname').value.trim();
                const field=root.querySelector('#la-action-field').value;
                const value=root.querySelector('#la-action-value').value;
                if(!avatar)throw new Error('Укажи avatar URL карточки.');
                let details={avatar_url:avatar};
                if(type==='renameChat'||type==='deleteChat'){
                    if(!target)throw new Error('Укажи точное имя чата.');
                    if(type==='renameChat')details={...details,oldFileName:target,newFileName:newName};
                    else details={...details,fileName:target};
                } else if(type==='renameCard') details={...details,newName};
                else if(type==='editCard') details={...details,field,value};
                else details={...details,deleteChats:false};
                const proposal=adminActions.propose(type,target||avatar,'Действие добавлено в очередь из панели администратора.',details);
                toastr.info('Действие добавлено. Подтверди его в очереди ниже.');
                root.querySelector('#la-action-target').value='';
            }
            if(b.dataset.a==='theme'){adminActions.applyTheme({accent:root.querySelector('#la-theme-accent').value,background:root.querySelector('#la-theme-background').value,wallpaper:root.querySelector('#la-theme-wallpaper').value.trim()});toastr.success('Оформление Load применено локально.');}
            if(b.dataset.a==='hidden-save'){adminActions.saveHiddenPersona({name:root.querySelector('#la-hidden-name').value,description:root.querySelector('#la-hidden-description').value,message:root.querySelector('#la-hidden-message').value});root.querySelector('#la-hidden-name').value='';root.querySelector('#la-hidden-description').value='';root.querySelector('#la-hidden-message').value='';toastr.success('Скрытая персона сохранена в личном пространстве Load.');}
            if(b.dataset.a==='journal'){adminActions.writeJournal(root.querySelector('#la-journal-title').value,root.querySelector('#la-journal-text').value);root.querySelector('#la-journal-title').value='';root.querySelector('#la-journal-text').value='';toastr.success('Запись добавлена в дневник Load.');}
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
