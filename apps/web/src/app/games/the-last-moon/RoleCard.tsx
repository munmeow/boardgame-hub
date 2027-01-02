import './the-last-moon.css';
export const roleNames = {
 werewolf:['Ma sói','Werewolf'],minion:['Kẻ phản bội','Minion'],mason:['Hội kín','Mason'],seer:['Tiên tri','Seer'],robber:['Kẻ trộm','Robber'],troublemaker:['Kẻ gây rối','Troublemaker'],drunk:['Kẻ say rượu','Drunk'],insomniac:['Kẻ mất ngủ','Insomniac'],hunter:['Thợ săn','Hunter'],tanner:['Thợ thuộc da','Tanner'],villager:['Dân làng','Villager']
} as const;
export type Role = keyof typeof roleNames;
export type MoonLocale = 'vi'|'en';
export function RoleCard({role,locale='vi',selected=false,onSelect,label}:{role?:Role;locale?:MoonLocale;selected?:boolean;onSelect?:()=>void;label?:string}){
 const name=role?roleNames[role][locale==='vi'?0:1]:locale==='vi'?'Bài úp':'Hidden card';
 const team=!role?'hidden':role==='werewolf'||role==='minion'?'wolf':role==='tanner'?'independent':'village';
 const contents=<><img src={`/games/the-last-moon/cards/${role??'back'}.svg`} alt="" width={100} height={100} draggable={false}/><span>{name}</span></>;
 return onSelect?<button type="button" className="tlm-card" data-team={team} aria-label={label??name} aria-pressed={selected} onClick={onSelect}>{contents}</button>:<div className="tlm-card" data-team={team}>{contents}</div>;
}
