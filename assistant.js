'use strict';
// Only a trusted channel adapter may supply the sender and conversation IDs.
function createAssistant({owner, publish, makeId}) {
  let draft = null;
  const text = (message) => ({kind:'text', message});
  function stage(title, body) {
    title=title.trim(); body=body.trim();
    if(!title || !body || title.length>120 || body.length>12000) return text('Use a title up to 120 characters and a body up to 12,000 characters.');
    draft=Object.freeze({id:makeId(), title, body});
    return {kind:'preview', message:'Review this exact test post. Approve this version, or use /edit to replace it.', ...draft};
  }
  return function receive(event) {
    if(event?.senderId !== owner.senderId || event?.chatId !== owner.chatId || event?.private !== true) return null;
    if(typeof event.text!=='string') return text('Send a text message for this test.');
    const input=event.text.trim();
    if(!input||input==='/help') return text('Try “Draft a blog post: A short walk” followed by a new line and your post body. I’ll ask you to review it before I create a local test link.');
    const canceled=input.match(/^\/cancel(?: ([0-9a-f]{16}))?$/);
    if(canceled) {
      if(!draft || (canceled[1]&&canceled[1]!==draft.id)) return text('That preview is no longer current.');
      draft=null;return text('Draft canceled. Nothing was published.');
    }
    const approved=input.match(/^\/approve ([0-9a-f]{16})$/);
    if(approved) {
      if(!draft||approved[1]!==draft.id) return text('That preview is no longer current. Approve the latest preview instead.');
      try {
        const url=publish(draft);
        draft=null;
        return {kind:'link', message:'Test post saved. This link only works in this browser at the same address.',url};
      } catch {return text('Could not save the test post. Nothing was posted online. You can retry the current approval.');}
    }
    const match=input.match(/^(?:draft a blog post:|\/draft |\/edit )\s*([^\n]+)\n([\s\S]+)$/i);
    if(match) {
      if(input.toLowerCase().startsWith('/edit ')&&!draft) return text('There is no draft to edit. Start a new draft first.');
      return stage(match[1], match[2]);
    }
    return text('This test assistant can draft and preview a blog post, edit it, cancel it, or create a local test link after approval. It cannot send messages, run commands, or publish online. Type /help for an example.');
  };
}
if(typeof module!=='undefined') module.exports={createAssistant};
