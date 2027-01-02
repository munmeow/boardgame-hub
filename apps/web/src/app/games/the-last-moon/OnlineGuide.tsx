import {useRef,useState} from 'react';
import {GuideTrigger,guideDialogId} from '../../ui/GuideTrigger';
import {roleNames,type MoonLocale,type Role} from './RoleCard';
import {instructions,guideSections,sectionLabels,roleIntro} from './guideContent';

type Section=keyof typeof sectionLabels;
const sections=Object.keys(sectionLabels) as Section[];
const roles=["werewolf","minion","mason","seer","robber","troublemaker","drunk","insomniac","hunter","tanner","villager"] satisfies Role[];

export function MoonOnlineGuide({toolbar=false}:{toolbar?:boolean}={}){
 const dialog=useRef<HTMLDialogElement>(null);
 const body=useRef<HTMLDivElement>(null);
 const [locale,setLocale]=useState<MoonLocale>('vi');
 const [section,setSection]=useState<Section>('quick');
 const vi=locale==='vi',i=vi?0:1,id=guideDialogId('the-last-moon-online-guide',toolbar);
 function select(next:Section){
  setSection(next);
  body.current?.scrollTo(0,0);
 }
 return <>
  <GuideTrigger toolbar={toolbar} dialogId={id} onOpen={()=>{select('quick');dialog.current?.showModal()}}/>
  <dialog ref={dialog} id={id} className="bgh-rules bgh-library-guide tlm-guide" lang={locale}
   aria-labelledby={id+'-title'} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
   <header className="bgh-rules-header">
    <div><p className="bgh-eyebrow">THE LAST MOON</p><h2 id={id+'-title'}>{vi?'Cách chơi':'How to play'}</h2></div>
    <div className="bgh-guide-controls">
     <div className="bgh-guide-language" role="group" aria-label={vi?'Ngôn ngữ':'Language'}>
      <button type="button" lang="en" aria-pressed={!vi} onClick={()=>setLocale('en')}>EN</button>
      <button type="button" lang="vi" aria-pressed={vi} onClick={()=>setLocale('vi')}>VI</button>
     </div>
     <button type="button" className="bgh-rules-close" onClick={()=>dialog.current?.close()}>{vi?'Đóng':'Close'}</button>
    </div>
   </header>
   <div className="bgh-rules-body" ref={body}>
    <div className="tlm-guide-modes bgh-guide-language" role="group" aria-label={vi?'Mục hướng dẫn':'Guide sections'}>
     {sections.map(key=><button type="button" key={key} aria-pressed={section===key} aria-controls={id+'-content'} onClick={()=>select(key)}>{sectionLabels[key][i]}</button>)}
    </div>
    <section id={id+'-content'} aria-label={sectionLabels[section][i]}>
     {section==='roles'?<>
      <p className="tlm-role-intro">{roleIntro[i]}</p>
      <div className="bgh-rules-grid">{roles.map((role,index)=>
       <article className="bgh-rule" key={role}>
        <div className="bgh-rule-heading">
         <img className="tlm-guide-art" src={'/games/the-last-moon/cards/'+role+'.svg'} alt=""/>
         <div className="bgh-rule-copy"><h3>{index<8?(index+1)+' · ':''}{roleNames[role][i]}</h3><p>{instructions[role][i]}</p></div>
        </div>
       </article>)}</div>
     </>:<div className="bgh-rules-grid">{guideSections[section].map((row,index)=>
      <article className="bgh-rule" key={index}>
       <div className="bgh-rule-heading"><span className="bgh-rule-number">{index+1}</span>
        <div className="bgh-rule-copy"><h3>{row[i]}</h3><p>{vi?row[2]:row[3]}</p></div>
       </div>
      </article>)}</div>}
    </section>
   </div>
  </dialog>
 </>;
}
