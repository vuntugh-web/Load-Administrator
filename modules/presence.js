const KEY='load-administrator-presence-v1';
const HEARTBEAT_MS=45000;
function readState(){try{return JSON.parse(localStorage.getItem(KEY)||'{}');}catch{return {};}}
function writeState(value){try{localStorage.setItem(KEY,JSON.stringify(value));}catch(error){console.warn('[Load] Не удалось сохранить данные времени:',error);}}
function timezone(){try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'локальный часовой пояс';}catch{return 'локальный часовой пояс';}}
export function formatDuration(ms){
 if(ms===null||ms===undefined||!Number.isFinite(Number(ms)))return 'неизвестно';
 const total=Math.floor(Math.max(0,Number(ms))/1000),days=Math.floor(total/86400),hours=Math.floor((total%86400)/3600),minutes=Math.floor((total%3600)/60);
 if(days)return days+' дн. '+hours+' ч.';
 if(hours)return hours+' ч. '+minutes+' мин.';
 if(minutes)return minutes+' мин.';
 return total+' сек.';
}
export function createPresenceTracker(storage){
 const now=Date.now(),previous=readState(),previousLastSeen=Number(previous.lastSeenAt)||null;
 const previousAbsenceMs=previousLastSeen?Math.max(0,now-previousLastSeen):null;
 const state={...previous,sessionCount:(Number(previous.sessionCount)||0)+1,previousLastSeenAt:previousLastSeen,previousAbsenceMs,visitStartedAt:now,lastSeenAt:now,lastForegroundAt:now,hiddenSinceAt:null,timezone:timezone(),utcOffsetMinutes:new Date().getTimezoneOffset()};
 writeState(state);
 storage?.addEvent?.({type:'TAVERN_VISIT_STARTED',timestamp:now,summary:previousAbsenceMs===null?'Первый запуск трекера присутствия':'Возвращение после '+formatDuration(previousAbsenceMs)});
 const save=()=>{const s=readState();s.lastSeenAt=Date.now();s.timezone=timezone();s.utcOffsetMinutes=new Date().getTimezoneOffset();writeState(s);};
 const onVisibility=()=>{const stamp=Date.now(),s=readState();if(document.visibilityState==='hidden'){s.hiddenSinceAt=stamp;s.lastSeenAt=stamp;}else{if(s.hiddenSinceAt)s.lastForegroundGapMs=Math.max(0,stamp-s.hiddenSinceAt);s.hiddenSinceAt=null;s.lastForegroundAt=stamp;s.lastSeenAt=stamp;}s.timezone=timezone();s.utcOffsetMinutes=new Date().getTimezoneOffset();writeState(s);};
 document.addEventListener('visibilitychange',onVisibility);
 window.addEventListener('pagehide',save);
 const heartbeat=setInterval(()=>{if(document.visibilityState==='visible')save();},HEARTBEAT_MS);
 function snapshot(){const s=readState(),stamp=Date.now();return {localDateTime:new Date(stamp).toLocaleString('ru-RU'),isoTime:new Date(stamp).toISOString(),timezone:timezone(),utcOffsetMinutes:new Date().getTimezoneOffset(),visitStartedAt:s.visitStartedAt||now,sessionDurationMs:Math.max(0,stamp-(s.visitStartedAt||now)),previousLastSeenAt:s.previousLastSeenAt||null,previousAbsenceMs:s.previousAbsenceMs??null,lastSeenAt:s.lastSeenAt||stamp,sessionCount:s.sessionCount||1,hiddenSinceAt:s.hiddenSinceAt||null,lastForegroundGapMs:s.lastForegroundGapMs??null};}
 function destroy(){clearInterval(heartbeat);document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('pagehide',save);save();}
 function resetHistory(){const s=readState();s.previousLastSeenAt=null;s.previousAbsenceMs=null;s.lastSeenAt=Date.now();s.visitStartedAt=Date.now();s.sessionCount=1;s.hiddenSinceAt=null;writeState(s);return snapshot();}
 return {snapshot,destroy,resetHistory};
}
