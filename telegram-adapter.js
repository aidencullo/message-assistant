'use strict';
// Inject the assistant and request-independent configuration. No network calls here.
function createTelegramAdapter({ownerUserId,ownerChatId,webhookSecret,receive}) {
  if(!/^\d+$/.test(String(ownerUserId))||!/^\d+$/.test(String(ownerChatId))||!(/^[A-Za-z0-9_-]{32,256}$/).test(webhookSecret)||typeof receive!=='function') throw new Error('Configure the owner and webhook secret before accepting updates.');
  const ownerUser=String(ownerUserId), ownerChat=String(ownerChatId);
  function sameSecret(value){
    if(typeof value!=='string'||value.length!==webhookSecret.length)return false;
    let different=0;
    for(let i=0;i<value.length;i++)different|=value.charCodeAt(i)^webhookSecret.charCodeAt(i);
    return different===0;
  }
  return async function handle({secret, update}) {
    if(!sameSecret(secret))return {status:403,actions:[]};
    const cb=update?.callback_query;
    const msg=cb?cb.message:update?.message;
    const from=cb?cb.from:msg?.from;
    if(!msg||msg.chat?.type!=='private'||from?.is_bot!==false||String(from.id)!==ownerUser||String(msg.chat.id)!==ownerChat) return {status:200,actions:[]};
    const text=cb?cb.data:msg.text;
    if(cb&&!(typeof text==='string'&&/^\/(approve|cancel) [0-9a-f]{16}$/.test(text)))return {status:200,actions:[]};
    const result=await receive({senderId:ownerUser,chatId:ownerChat,private:true,text});
    const actions=[];
    if(cb&&typeof cb.id==='string') actions.push({method:'answerCallbackQuery',params:{callback_query_id:cb.id}});
    if(!result)return {status:200,actions};
    if(result.kind==='preview') {
      const preview=`${result.title}\n\n${result.body}`;
      const payloads=chunk(preview,3600);
      actions.push(message('Review the exact test post below. Nothing will be posted online.'));
      for(const [i,part] of payloads.entries()) actions.push(message(part,payloads.length===i+1?{inline_keyboard:[[{text:'Approve test post',callback_data:`/approve ${result.id}`}],[{text:'Cancel',callback_data:`/cancel ${result.id}`}]]}:undefined));
    } else if(result.kind==='link') {
      // The local publisher may only return relative links. Never send one in Telegram.
      actions.push(message('Approved and saved by the test publisher. Nothing was posted online.'));
    } else actions.push(message(result.message));
    return {status:200,actions};
  };
  function message(text,keyboard) {
    return {method:'sendMessage',params:{chat_id:ownerChat,text, ...(keyboard?{reply_markup:keyboard}:{})}};
  }
}
function chunk(value,max){const parts=[];for(let i=0;i<value.length;){let end=Math.min(i+max,value.length);const last=value.charCodeAt(end-1);if(end<value.length&&last>=0xd800&&last<=0xdbff)end--;parts.push(value.slice(i,end));i=end;}return parts;}
if(typeof module!=='undefined')module.exports={createTelegramAdapter};
