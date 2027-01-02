/** Single page-title owner. Attention contains generic turn text, never player or secret role data. */
export function createPageTitleController(write:(title:string)=>void){
 let base="Boardgame Hub",last:string|undefined;
 const attention=new Map<symbol,string>();
 function update(){
  const label=attention.values().next().value;
  const title=label?"● "+label+" · "+base:base;
  if(title!==last){last=title;write(title);}
 }
 return {
  setBase(title:string){base=title;update();},
  setAttention(owner:symbol,label:string|null){if(label)attention.set(owner,label);else attention.delete(owner);update();},
 };
}
export const pageTitle=createPageTitleController(title=>{if(typeof document!=="undefined")document.title=title;});
export function shouldFlagTurn({online,eligible,turnKey,enabled,hidden}:{online:boolean;eligible:boolean;turnKey:string|null;enabled:boolean;hidden:boolean}){
 return online&&eligible&&!!turnKey&&enabled&&hidden;
}
