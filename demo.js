'use strict';
const q=(id)=>document.getElementById(id);
const localOwner={senderId:'demo-owner',chatId:'owner-dm'};
const key='message-assistant.test-post.';
const sample='Draft a blog post: A short walk\nI took the long way home and stopped at the corner bookstore. I wrote down the title of a book I want to read.\n\nIt was nice to have ten minutes with nowhere else to be.';
const randomId=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(n=>n.toString(16).padStart(2,'0')).join('');
const receive=createAssistant({owner:localOwner, makeId:randomId,publish:(item)=>{localStorage.setItem(key+item.id,JSON.stringify(item));return '#post/'+item.id;}});
function add(parent,tag,content,cls=''){const el=document.createElement(tag);el.className=cls;if(content!==undefined) el.textContent=content;parent.append(el);return el;}
function bubble(who,content,mine=false){const box=add(q(q('sender').value==='owner'?'log':'guest-log'),'div',undefined,'bubble'+(mine?' owner':''));add(box,'span',who,'who');add(box,'p',content);return box;}
function action(box,label,callback,secondary=false){const btn=add(box,'button',label,secondary?'secondary':'');btn.type='button';btn.onclick=callback;return btn;}
function activeSender(){return q('sender').value==='owner'?localOwner:{senderId:'demo-guest',chatId:'guest-dm'};}
function send(input){if(!input.trim())return;const sender=activeSender();const mine=sender.senderId===localOwner.senderId;bubble(mine?'You (owner)':'Guest',input,true);const reply=receive({...sender,private:true,text:input});if(!reply){bubble('Local simulator','Blocked: guest messages did not reach the assistant.');return;}const box=bubble('Assistant',reply.message);if(reply.kind==='preview'){const preview=add(box,'article',undefined,'preview');add(preview,'h3',reply.title);add(preview,'p',reply.body);const actions=add(box,'div',undefined,'actions');action(actions,'Approve this test post',()=>send('/approve '+reply.id));action(actions,'Edit draft',()=>{q('message').value='/edit '+reply.title+'\n'+reply.body;q('message').focus();},true);action(actions,'Cancel',()=>send('/cancel '+reply.id),true);}if(reply.kind==='link'){const link=add(add(box,'div',undefined,'actions'),'a','Open local test post','button');link.href=reply.url;}box.scrollIntoView({block:'nearest'});}
q('send').onclick=()=>{const input=q('message').value;q('message').value='';send(input);};
q('message').onkeydown=(event)=>{if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();q('send').click();}};
q('sender').onchange=()=>{const isOwner=q('sender').value==='owner';q('log').hidden=!isOwner;q('guest-log').hidden=isOwner;q('message').value='';};
q('example').onclick=()=>{q('message').value=sample;q('message').focus();};
function route(){const match=location.hash.match(/^#post\/([0-9a-f]{16})$/);q('post').hidden=!match;q('chat').hidden=!!match;if(!match)return;let item=null;try{item=JSON.parse(localStorage.getItem(key+match[1]));}catch{} q('post-title').textContent=item?.title||'Test post not found';q('post-body').textContent=item?.body||'Open the link at the same address in the browser that created it.';window.scrollTo(0,0);}
bubble('Assistant','Send me a draft for a blog post. I’ll show you the exact title and body before making a test link.');window.addEventListener('hashchange',route);route();
