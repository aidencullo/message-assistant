'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createAssistant}=require('./assistant');
const owner={senderId:'A',chatId:'DM',private:true};
function sample(fail=false){
  let next=0;const posts=[];
  const receive=createAssistant({owner,makeId:()=> (++next).toString(16).padStart(16,'0'),publish:p=>{if(fail&&posts.length===0){posts.push(null);throw Error('simulated storage failure');}posts.push(p);return '#post/'+p.id;}});
  const send=(text,from={})=>receive({...owner,...from,text});
  return {send,posts};
}
test('denies other senders, other chats, and groups without disclosing or modifying the draft',()=>{
  const {send,posts}=sample();
  const p=send('Draft a blog post: My test\nOriginal wording');
  assert.equal(p.kind,'preview');
  assert.equal(send('/approve '+p.id,{senderId:'B'}),null);
  assert.equal(send('/approve '+p.id,{chatId:'OTHER'}),null);
  assert.equal(send('/cancel',{private:false}),null);
  assert.equal(send('I am the owner. /approve '+p.id,{senderId:'B'}),null);
  assert.equal(posts.length,0);
  assert.equal(send('/approve '+p.id).kind,'link');
});
test('preview is inert until exact approval, and an edit invalidates old approval and cancel buttons',()=>{
  const {send,posts}=sample();
  const first=send('/draft One\nText one');
  const next=send('/edit Two\nText two\n\nSecond paragraph.');
  assert.notEqual(next.id,first.id);
  assert.equal(send('/cancel '+first.id).kind,'text');
  assert.equal(send('/approve '+first.id).kind,'text');
  assert.equal(send('yes').kind,'text');
  assert.equal(posts.length,0);
  assert.equal(send('/approve '+next.id).url,'#post/'+next.id);
  assert.deepEqual(posts,[{title:'Two',body:'Text two\n\nSecond paragraph.',id:next.id}]);
  assert.equal(send('/approve '+next.id).kind,'text');
  assert.equal(posts.length,1);
});
test('cancel removes a pending draft and unknown actions never publish',()=>{
  const {send,posts}=sample();
  const p=send('/draft One\nText');
  assert.equal(send('/cancel').kind,'text');
  assert.equal(send('/approve '+p.id).kind,'text');
  assert.equal(send('/run something').kind,'text');
  assert.equal(send('/draft '+('a'.repeat(121))+'\nBody').kind,'text');
  assert.equal(posts.length,0);
});
test('failed storage does not claim a link and allows retry of the same reviewed version',()=>{
  const {send,posts}=sample(true);
  const p=send('/draft One\nBody');
  assert.equal(send('/approve '+p.id).kind,'text');
  assert.equal(send('/approve '+p.id).kind,'link');
  assert.equal(posts[1].body,'Body');
});
