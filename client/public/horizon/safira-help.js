import { answersFor, topics } from './safira-help-data.js';

const widget=document.createElement('div');
widget.className='safira-help';
widget.innerHTML=`
<button class="safira-help-launch" type="button" aria-label="Open Safira Help" aria-haspopup="dialog"><img src="/horizon/safira-help.webp" alt="" width="50" height="50"><span>Safira Help</span></button>
<dialog class="safira-help-dialog" aria-labelledby="safira-help-title">
  <div class="safira-help-shell">
    <header><img src="/horizon/safira-help.webp" alt="" width="47" height="47"><h2 id="safira-help-title">Safira Help</h2><button type="button" class="safira-help-close" aria-label="Close Safira Help">×</button></header>
    <div class="safira-help-log" role="log" aria-label="Conversation">
      <p class="safira-help-answer">Ask about deposits, withdrawals, subscriptions, or using Safira.</p>
    </div>
    <div class="safira-help-topics" aria-label="Suggested topics"></div>
    <form class="safira-help-form">
      <input aria-label="Your question" placeholder="Ask a question" maxlength="250" required>
      <button type="submit">Send</button>
    </form>
  </div>
</dialog>`;
document.body.append(widget);
const launcher=widget.querySelector('.safira-help-launch');
const dialog=widget.querySelector('dialog');
const log=widget.querySelector('.safira-help-log');
const form=widget.querySelector('form');
const input=form.querySelector('input');
const shortcuts=widget.querySelector('.safira-help-topics');

function ask(question, selected) {
  const query=question.trim();
  if(!query)return;
  const message=document.createElement('p');
  message.className='safira-help-question';
  message.textContent=query;
  log.append(message);
  const found=selected?[selected]:answersFor(query);
  for(const topic of found.length?found:[topics.at(-1)]) {
    const reply=document.createElement('div');
    reply.className='safira-help-answer';
    const text=document.createElement('p');
    text.textContent=found.length?topic.answer:'I couldn’t match that question. Try a topic below or contact Safira support for account-specific help.';
    const link=document.createElement('a');
    link.href=topic.url;
    link.textContent=topic.label;
    reply.append(text,link);
    log.append(reply);
  }
  while(log.children.length>36) log.firstElementChild.remove();
  log.scrollTop=log.scrollHeight;
}

for(const [id,label] of [['deposit','Deposits'],['withdrawal','Withdrawals'],['referral','Referrals'],['subscription','Subscriptions']]) {
  const topic=topics.find(item=>item.id===id);
  const shortcut=document.createElement('button');
  shortcut.type='button';
  shortcut.textContent=label;
  shortcut.addEventListener('click',()=>ask(topic.question,topic));
  shortcuts.append(shortcut);
}
launcher.addEventListener('click',()=>dialog.showModal());
widget.querySelector('.safira-help-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>launcher.focus());
form.addEventListener('submit',event=>{
  event.preventDefault();
  ask(input.value);
  input.value='';
  input.focus();
});
