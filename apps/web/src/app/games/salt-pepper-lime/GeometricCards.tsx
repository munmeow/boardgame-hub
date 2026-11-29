import type { Card, Flavor } from '@boardgame-hub/salt-pepper-lime';

const palette = {
  salt: { bg: '#d9edf6', ink: '#275875' },
  pepper: { bg: '#3e334b', ink: '#e9d8f3' },
  lime: { bg: '#bcd879', ink: '#324b21' },
};
function FlavorIcon({ flavor, ink, bg }: { flavor: Flavor; ink?: string; bg?: string }) {
  const color = ink ?? palette[flavor].ink;
  const ground = bg ?? palette[flavor].bg;
  if (flavor === 'salt') return <g><path d="M-10 -9H10L14 12Q0 17 -14 12Z" fill="none" stroke={color} strokeWidth="3"/><rect x="-11" y="-16" width="22" height="7" rx="3" fill={color}/><circle cx="-4" cy="3" r="2" fill={color}/><circle cx="5" cy="8" r="2" fill={color}/></g>;
  if (flavor === 'pepper') return <g><circle cx="-8" cy="-3" r="9" fill={color}/><circle cx="8" cy="-3" r="9" fill={color}/><circle cy="9" r="9" fill={color}/><path d="M-12 -6L-6 -2M4 -6L10 -2M-4 6L2 10" stroke={ground} strokeWidth="2" strokeLinecap="round"/></g>;
  return <g><circle r="16" stroke={color} strokeWidth="3" fill="none"/>{[0,60,120,180,240,300].map(a=><path key={a} d="M0 0V-13" transform={`rotate(${a})`} stroke={color} strokeWidth="2"/>)}</g>;
}
function Frame({ bg, ink }: { bg: string; ink: string }) {
  return <><rect x="1" y="1" width="118" height="178" rx="9" fill={bg}/><path d="M1 145L119 30V9Q119 1 110 1H9Q1 1 1 9Z" fill={ink} opacity=".07"/></>;
}
function Title({ children, ink, y = 156 }: { children: string; ink: string; y?: number }) {
  return <text x="60" y={y} textAnchor="middle" fontSize="10" fontWeight="700" letterSpacing="1.3" fill={ink}>{children}</text>;
}
export function CardFace({ card }: { card: Card }) {
  if (card.kind === 'standard') {
    const { bg, ink } = palette[card.flavor];
    return <svg className="spl-card-svg spl-geometric" viewBox="0 0 120 180" role="img" aria-label={`${card.number} ${card.flavor}`}>
      <Frame bg={bg} ink={ink}/>
      {[0,180].map(a=><g key={a} transform={`rotate(${a} 60 90)`}><text x="15" y="29" textAnchor="middle" fontSize="20" fontWeight="700" fill={ink}>{card.number}</text><g transform="translate(15 40) scale(.32)"><FlavorIcon flavor={card.flavor}/></g></g>)}
      <text x="60" y="100" textAnchor="middle" fontSize="66" fontWeight="800" fill={ink}>{card.number}</text>
      <g transform="translate(60 127)"><FlavorIcon flavor={card.flavor}/></g>
      <Title ink={ink}>{card.flavor.toUpperCase()}</Title>
    </svg>;
  }
  const number = card.kind === 'any-number';
  const bg = number ? '#e8d8b0' : '#e2dce9';
  const ink = number ? '#705324' : '#59416d';
  return <svg className="spl-card-svg spl-geometric" viewBox="0 0 120 180" role="img" aria-label={number?'Any Number':'Any Flavor'}>
    <Frame bg={bg} ink={ink}/><rect x="7" y="7" width="106" height="166" rx="5" stroke={ink} strokeOpacity=".25" fill="none"/>
    {number?<><text x="60" y="103" textAnchor="middle" fontSize="39" fontWeight="800" fill={ink}>1–10</text><Title ink={ink} y={147}>ANY NUMBER</Title></>:<>
      <g transform="translate(60 52)"><FlavorIcon flavor="salt"/></g>
      <g transform="translate(38 93)"><FlavorIcon flavor="pepper" ink="#59416d" bg="#b7a1cd"/></g>
      <g transform="translate(82 93)"><FlavorIcon flavor="lime" ink="#668b25"/></g>
      <Title ink={ink} y={138}>ANY FLAVOR</Title>
      <text x="60" y="150" textAnchor="middle" fontSize="5.5" letterSpacing=".45" fill="#776487">SALT · PEPPER · LIME</text>
    </>}
  </svg>;
}
export function CardBack({ empty = false }: { empty?: boolean }) {
  return <svg className="spl-card-svg spl-geometric" viewBox="0 0 120 180" aria-hidden="true"><rect x="1" y="1" width="118" height="178" rx="9" fill={empty?'#18251f':'#142a2c'} stroke="#bca46b" strokeDasharray={empty?'5 5':undefined}/>{!empty&&<><rect x="7" y="7" width="106" height="166" rx="5" fill="none" stroke="#bca46b"/><path d="M60 18L106 90L60 162L14 90Z" fill="none" stroke="#bca46b" strokeWidth="1.5"/><circle cx="60" cy="90" r="30" fill="#203b3c" stroke="#bca46b"/>{['SALT','PEPPER','LIME'].map((s,i)=><text key={s} x="60" y={79+15*i} fill="#e3d4a8" fontWeight="700" fontSize="11" textAnchor="middle">{s}</text>)}</>}</svg>;
}
export function TrophyCard() {
  return <svg className="spl-card-svg spl-geometric" viewBox="0 0 120 180" role="img" aria-label="Trophy, 10 points"><Frame bg="#eed07a" ink="#765015"/><rect x="7" y="7" width="106" height="166" rx="5" stroke="#765015" strokeOpacity=".25" fill="none"/><g transform="translate(60 58)" fill="none" stroke="#765015" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M-12 -13H12V-5C12 3 7 8 0 8S-12 3 -12 -5Z" fill="#765015"/><path d="M-12 -10H-20V-5C-20 2 -15 5 -9 5M12 -10H20V-5C20 2 15 5 9 5M0 8V17M-10 19H10"/></g><text x="60" y="119" textAnchor="middle" fontSize="40" fontWeight="800" fill="#765015">+10</text><Title ink="#765015" y={147}>TROPHY</Title></svg>;
}
export function WorldEndCard() {
  return <svg className="spl-card-svg spl-geometric" viewBox="0 0 120 180" role="img" aria-label="World's End"><rect x="1" y="1" width="118" height="178" rx="9" fill="#35232c"/><circle cx="60" cy="77" r="31" fill="none" stroke="#e17676" strokeWidth="3"/><path d="M66 35L41 80H60L53 117L83 67H63Z" fill="#e17676"/><text x="60" y="142" textAnchor="middle" fontWeight="700" fontSize="13" fill="#e17676">WORLD’S</text><text x="60" y="157" textAnchor="middle" fontWeight="700" fontSize="13" fill="#e17676">END</text></svg>;
}
