import type {ReactNode} from 'react';
import {ConfirmButton} from '../ui/CommonDialogs';
export function LobbyReadyLeave({host,self,disabled,onReady,onLeave,language='en',className='',readyClassName,leaveClassName}:{host:boolean;self?:{ready:boolean};disabled:boolean;onReady:(ready:boolean)=>void;onLeave:()=>void;language?:'en'|'vi';className?:string;readyClassName?:string;leaveClassName?:string}){
 const vi=language==='vi';
 return <div className={'bgh-room-actions'+(className?' '+className:'')}>
  {!host&&<button type="button" className={readyClassName} disabled={disabled||!self} onClick={()=>{if(self)onReady(!self.ready);}}>{self?.ready?(vi?'Hủy sẵn sàng':'Not ready'):(vi?'Sẵn sàng':'Ready')}</button>}
  <ConfirmButton language={language} className={leaveClassName} disabled={disabled} title={vi?'Rời phòng?':'Leave room?'} description={vi?'Bạn sẽ rời ghế hiện tại.':'You will leave your current seat.'} confirmLabel={vi?'Rời phòng':'Leave room'} onConfirm={onLeave}>{vi?'Rời phòng':'Leave room'}</ConfirmButton>
 </div>;
}
export function LobbyStartButton({host,canStart,disabled,onStart,language='en',className,children}:{host:boolean;canStart:boolean;disabled:boolean;onStart:()=>void;language?:'en'|'vi';className?:string;children?:ReactNode}){
 return host?<button type="button" className={className} disabled={disabled||!canStart} onClick={onStart}>{children??(language==='vi'?'Bắt đầu':'Start match')}</button>:null;
}
export function LobbyBotControls<L extends string>({levels,level,onLevel,onAdd,disabled,full,language='en',hint,label}:{levels:readonly L[];level:L;onLevel:(level:L)=>void;onAdd:()=>void;disabled:boolean;full:boolean;language?:'en'|'vi';hint?:string;label?:(level:L)=>string}){
 const vi=language==='vi';
 return <div className="bgh-room-actions"><select disabled={disabled} aria-label={vi?'Độ khó bot':'Bot difficulty'} title={hint} value={level} onChange={e=>{const value=levels.find(l=>l===e.target.value);if(value)onLevel(value);}}>{levels.map(l=><option key={l} value={l}>{label?.(l)??l[0].toUpperCase()+l.slice(1)}</option>)}</select><button type="button" disabled={disabled||full} onClick={onAdd}>{vi?'Thêm bot':'Add bot'}</button></div>;
}
