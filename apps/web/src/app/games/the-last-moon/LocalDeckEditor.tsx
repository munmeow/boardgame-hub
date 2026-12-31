import {defaultDeck,inventory,validateDeck,type Role} from '@boardgame-hub/the-last-moon';
import {RoleCard,roleNames,type MoonLocale} from './RoleCard';
type Props={seats:number;value:Role[]|null;onChange:(deck:Role[]|null)=>void;locale:MoonLocale};
export function LocalDeckEditor({seats,value,onChange,locale}:Props){
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const deck=value??defaultDeck(seats),valid=validateDeck(seats,deck),target=defaultDeck(seats).length;
 const count=(role:Role)=>deck.filter(item=>item===role).length;
 const remove=(role:Role)=>{const index=deck.indexOf(role);if(index>=0)onChange(deck.filter((_,i)=>i!==index));};
 return <section className="tlm-deck-editor">
 <div className="tlm-deck-tools"><h3>{t('Bộ bài','Deck')}</h3><strong aria-live="polite">{deck.length}/{target}</strong></div>
 <div className="tlm-setup-presets"><button type="button" aria-pressed={value===null} onClick={()=>onChange(null)}>{t('Mặc định','Default')}</button><button type="button" aria-pressed={value!==null} onClick={()=>onChange([...deck])}>{t('Tùy chỉnh','Custom')}</button>{value!==null&&<button type="button" onClick={()=>onChange(defaultDeck(seats))}>{t('Khôi phục mặc định','Reset deck')}</button>}</div>
 <div className="tlm-deck tlm-local-deck">{(Object.keys(inventory) as Role[]).filter(role=>value!==null||count(role)>0).map(role=><div key={role} className="tlm-deck-item"><RoleCard role={role} locale={locale}/><div className="tlm-count">{value!==null&&<button type="button" aria-label={t('Bớt ','Remove ')+roleNames[role][vi?0:1]} disabled={!count(role)} onClick={()=>remove(role)}>−</button>}<strong>{count(role)}{value===null?'×':''}</strong>{value!==null&&<button type="button" aria-label={t('Thêm ','Add ')+roleNames[role][vi?0:1]} disabled={count(role)>=inventory[role]||deck.length>=target} onClick={()=>onChange([...deck,role])}>+</button>}</div></div>)}</div>
 {!valid&&<p className="tlm-local-error" role="status">{deck.length!==target?t('Cần đủ số thẻ trước khi bắt đầu.','Complete the required deck size before starting.'):t('Bộ bài không hợp lệ theo các điều kiện của game. Hãy điều chỉnh hoặc khôi phục mặc định.','This deck does not meet the game requirements. Adjust it or reset to default.')}</p>}
 </section>;
}
