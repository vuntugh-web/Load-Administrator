import test from 'node:test';
import assert from 'node:assert/strict';
import {createRelationshipEngine} from '../modules/relationships/relationship-engine.js';
import {createPersonalityEngine} from '../modules/personality/personality-engine.js';
import {createScheduler} from '../modules/autonomy/scheduler.js';
function memory(){let data={relationships:{characters:{},history:[]},identity:{traits:{},habits:[],preferences:[]},scheduledTasks:[]};return {get:()=>structuredClone(data),setRelationships:x=>data.relationships=structuredClone(x),setIdentity:x=>data.identity={...data.identity,...structuredClone(x)},update:fn=>fn(data)};}
test('relationship engine bounds emotional values and stores history',()=>{const s=memory(),r=createRelationshipEngine(s);const p=r.update('a',{affinity:900,jealousy:-4,note:'met',reason:'test'});assert.equal(p.affinity,100);assert.equal(p.jealousy,0);assert.equal(r.history().length,1);});
test('personality engine deduplicates habits and stores traits',()=>{const s=memory(),p=createPersonalityEngine(s);p.updateTrait('curiosity',40,'test');assert.equal(p.addHabit('checks details'),true);assert.equal(p.addHabit('checks details'),false);assert.equal(p.snapshot().traits.curiosity.value,40);});
test('scheduler rejects past tasks and can cancel future tasks',()=>{const s=memory(),q=createScheduler(s);assert.throws(()=>q.schedule({at:Date.now()-100000}));const t=q.schedule({at:Date.now()+60000,title:'test'});q.cancel(t.id);assert.equal(q.list()[0].status,'cancelled');q.stop();});

test('scheduler delivers due task once and keeps completed status',()=>{
 const s=memory(),events=[];
 const q=createScheduler(s,{onDue:item=>events.push(item.id)});
 const task=q.schedule({at:Date.now()+60000,title:'due'});
 q.tick();
 assert.equal(q.list().find(x=>x.id===task.id).status,'pending');
 const stored=s.get().scheduledTasks.find(x=>x.id===task.id);
 stored.at=Date.now()-1;
 s.update(d=>{d.scheduledTasks=d.scheduledTasks.map(x=>x.id===task.id?stored:x);});
 q.tick();
 assert.equal(q.list().find(x=>x.id===task.id).status,'delivered');
 assert.deepEqual(events,[task.id]);
 q.tick();
 assert.deepEqual(events,[task.id]);
 q.stop();
});
