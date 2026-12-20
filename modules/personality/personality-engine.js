const clamp=(n,min,max)=>Math.max(min,Math.min(max,Number(n)||0));
const bounded=(v,max=500)=>String(v??'').trim().slice(0,max);
export function createPersonalityEngine(storage){
 const get=()=>storage.get().identity||{traits:{},habits:[],preferences:[]};
 function updateTrait(name,value,reason=''){
  const id=bounded(name,60);if(!id)throw new Error('Не указана черта характера.');
  const data=get(),traits={...(data.traits||{})};
  traits[id]={value:clamp(value,-100,100),updatedAt:Date.now(),reason:bounded(reason,240)};
  storage.setIdentity({traits});return traits[id];
 }
 function addHabit(text){const data=get(),habits=[...(data.habits||[])];const value=bounded(text,240);if(!value)return false;if(habits.some(x=>x.text===value))return false;habits.unshift({text:value,createdAt:Date.now()});storage.setIdentity({habits:habits.slice(0,100)});return true;}
 function addPreference(text){const data=get(),preferences=[...(data.preferences||[])];const value=bounded(text,240);if(!value||preferences.some(x=>x.text===value))return false;preferences.unshift({text:value,createdAt:Date.now()});storage.setIdentity({preferences:preferences.slice(0,100)});return true;}
 function snapshot(){const d=get();return {version:d.personalityVersion||1,traits:d.traits||{},habits:(d.habits||[]).slice(0,30),preferences:(d.preferences||[]).slice(0,30)};}
 return {snapshot,updateTrait,addHabit,addPreference};
}
