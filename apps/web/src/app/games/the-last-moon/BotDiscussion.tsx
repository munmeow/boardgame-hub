import {useEffect,useRef,useState} from 'react';
import type {MoonView} from './Lobby';
import type {MoonLocale} from './RoleCard';

type Prompt='opinion'|'question'|'confidence';
type Line={speaker:string;kind:'opening'|'ask'|'opinion'|'question'|'confidence';target?:string;prompt?:Prompt;recipient?:string;variant?:number};
type Profile={id:string;name:string;candidate:string;variant:number};
const pick=<T,>(items:readonly T[]):T|undefined=>items.length?items[crypto.getRandomValues(new Uint32Array(1))[0]%items.length]:undefined;

/** Each profile is derived exclusively from that seat's projection. It is never
 * given the full match state, other private views, or the resolution. */
function profile(view:MoonView):Profile{
 const self=view.players.find(p=>p.id===view.viewer);
 const others=view.players.filter(p=>p.id!==view.viewer);
 const observed=new Set(view.observations.map(o=>view.players[o.position]?.id).filter(Boolean));
 const subjects=others.filter(p=>observed.has(p.id));
 const candidate=pick(subjects.length?subjects:others);
 return {id:view.viewer,name:self?.name??'Bot',candidate:candidate?.name??'',variant:crypto.getRandomValues(new Uint32Array(1))[0]%3};
}
function lineText(line:Line,locale:MoonLocale){
 const vi=locale==='vi',target=line.target??'';
 const options={
  opening:vi?['Tôi muốn nghe ý kiến mọi người trước khi quyết định.','Chúng ta nên so sánh các lời kể, đừng vội kết luận.','Tôi muốn xem mọi người lý giải lựa chọn của mình thế nào.']:['I want to hear everyone before deciding.','We should compare accounts before jumping to conclusions.','I want to hear how everyone explains their choices.'],
  opinion:vi?['Tôi đang cân nhắc '+target+'; chưa đưa ra quyết định cuối.','Tôi muốn nghe thêm từ '+target+' trước khi quyết định.','Tôi chưa loại trừ bất kỳ ai, kể cả '+target+'.']:['I am considering '+target+', but I have not decided.','I want to hear more from '+target+' before deciding.','I have not ruled anyone out, including '+target+'.'],
  question:vi?[target+', bạn đang nghi ngờ ai nhất?','Tôi muốn '+target+' giải thích quan điểm của mình.','Có ai đồng ý hoặc không đồng ý với '+target+' không?']: [target+', who are you most suspicious of?','I would like '+target+' to explain their position.','Does anyone agree or disagree with '+target+'?'],
  confidence:vi?['Tôi chưa chắc chắn. Tôi muốn nghe thêm ý kiến.','Quan điểm của tôi vẫn có thể thay đổi.','Tôi sẽ cân nhắc thêm trước khi xác nhận.']:['I am not certain. I want to hear more.','My opinion could still change.','I will consider the discussion before confirming.']
 };
 if(line.kind==='ask'){
  const q=line.prompt==='opinion'?(vi?'Bạn đang cân nhắc ai?':'Who are you considering?'):line.prompt==='question'?(vi?'Bạn muốn hỏi ai điều gì?':'What would you ask the group?'):(vi?'Bạn chắc chắn đến mức nào?':'How confident are you?');
  return (line.recipient==='all'?(vi?'Tất cả Bot':'All bots'):line.recipient??'')+': '+q;
 }
 return options[line.kind][line.variant??0]??options[line.kind][0];
}

export function BotDiscussion({views,locale,onContinue}:{views:MoonView[];locale:MoonLocale;onContinue:()=>void}){
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const [profiles]=useState(()=>views.map(profile));
 const [lines,setLines]=useState<Line[]>(()=>profiles.map(p=>({speaker:p.name,kind:'opening',variant:p.variant})));
 const [recipient,setRecipient]=useState('all'),[prompt,setPrompt]=useState<Prompt>('opinion');
 const scroll=useRef<HTMLDivElement>(null);
 useEffect(()=>{const list=scroll.current;if(list)list.scrollTop=list.scrollHeight;},[lines.length]);
 const ask=()=>{
  const bots=recipient==='all'?profiles:profiles.filter(p=>p.id===recipient);
  if(!bots.length)return;
  const reply:Line[]=bots.map(p=>({speaker:p.name,kind:prompt,target:p.candidate,variant:p.variant}));
  setLines(old=>[...old,{speaker:'player',kind:'ask' as const,prompt,recipient:recipient==='all'?'all':bots[0].name},...reply].slice(-50));
 };
 return <section className="tlm-bot-discussion">
 <header><h2>{t('Thảo luận chung','Group discussion')}</h2><p>{t('Không giới hạn thời gian. Bot có thể trao đổi nhận xét; người chơi thảo luận trực tiếp.','No time limit. Bots can share opinions; human players discuss in person.')}</p></header>
 {profiles.length>0&&<>
 <div className="tlm-discussion-log" ref={scroll} role="log" aria-live="polite" aria-label={t('Trao đổi của Bot','Bot discussion')}>{lines.map((line,i)=><div key={i} className="tlm-discussion-line" data-bot={line.kind!=='ask'}><strong>{line.kind==='ask'?t('Người chơi','Players'):line.speaker}{line.kind!=='ask'&&<small>Bot</small>}</strong><p>{lineText(line,locale)}</p></div>)}</div>
 <div className="tlm-discussion-controls"><label>{t('Hỏi','Ask')}<select value={recipient} onChange={e=>setRecipient(e.target.value)}><option value="all">{t('Tất cả Bot','All bots')}</option>{profiles.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>{t('Câu hỏi','Question')}<select value={prompt} onChange={e=>setPrompt(e.target.value as Prompt)}><option value="opinion">{t('Ý kiến về người chơi','Player opinion')}</option><option value="question">{t('Đặt câu hỏi cho nhóm','Question for the group')}</option><option value="confidence">{t('Mức độ chắc chắn','Confidence')}</option></select></label><button type="button" onClick={ask}>{t('Gửi','Ask')}</button></div>
 </>}
 <button className="tlm-discussion-done" type="button" onClick={onContinue}>{t('Bắt đầu xác nhận riêng','Begin private confirmations')}</button>
 </section>;
}
