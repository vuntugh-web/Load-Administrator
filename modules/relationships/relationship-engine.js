const clamp=(n,min,max)=>Math.max(min,Math.min(max,Number(n)||0));
const clean=(v,max=500)=>String(v??'').trim().slice(0,max);
export function createRelationshipEngine(storage){
  const read=()=>storage.get().relationships||{characters:{},history:[]};
  function profile(key,label=''){
    const data=read(),p=data.characters[key]||{key,label:clean(label,120)||key,affinity:0,trust:0,jealousy:0,rivalry:0,stage:'unknown',notes:[],lastInteractionAt:null};
    return structuredClone(p);
  }
  function update(key,patch={}){
    if(!key||typeof key!=='string'||key.length>180)throw new Error('Некорректный идентификатор персонажа.');
    const data=read(),old=data.characters[key]||profile(key,patch.label);
    const next={...old,...patch,key,label:clean(patch.label??old.label,120),affinity:clamp(patch.affinity??old.affinity,-100,100),trust:clamp(patch.trust??old.trust,-100,100),jealousy:clamp(patch.jealousy??old.jealousy,0,100),rivalry:clamp(patch.rivalry??old.rivalry,0,100),notes:[...(old.notes||[])].slice(-19)};
    if(patch.note){next.notes.push({text:clean(patch.note,600),at:Date.now()});}
    next.lastInteractionAt=patch.lastInteractionAt??Date.now();
    data.characters[key]=next;data.history=[{key,label:next.label,at:Date.now(),change:clean(patch.reason||patch.note||'profile update',300)},...(data.history||[])].slice(0,500);
    storage.setRelationships(data);return structuredClone(next);
  }
  function observe({key,label,kind='interaction',weight=1,reason=''}={}){
    const p=profile(key,label),w=clamp(weight,0,5);
    const delta=kind==='positive'?w:kind==='negative'?-w:0;
    return update(key,{affinity:p.affinity+delta,trust:p.trust+delta*.5,jealousy:kind==='rival_present'?p.jealousy+w:kind==='reassured'?Math.max(0,p.jealousy-w):p.jealousy,reason});
  }
  return {profile,update,observe,list:()=>Object.values(read().characters||{}),history:()=>read().history||[],remove:key=>{const d=read();delete d.characters[key];storage.setRelationships(d);}};
}
