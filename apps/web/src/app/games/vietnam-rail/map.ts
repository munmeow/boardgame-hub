export const names = ['Dien Bien','Lai Chau','Lao Cai','Tuyen Quang','Cao Bang','Son La','Phu Tho','Thai Nguyen','Lang Son','Quang Ninh','Thanh Hoa','Ha Noi','Bac Ninh','Hai Phong','Hung Yen','Nghe An','Ninh Binh','Ha Tinh','Quang Tri','Hue','Lao','Da Nang','Quang Ngai','Gia Lai','Dak Lak','Khanh Hoa','Lam Dong','Dong Nai','Tay Ninh','Campuchia','TP. HCM','Dong Thap','An Giang','Can Tho','Vinh Long','Ca Mau'];
export const coords = [[81,103],[186,73],[365,91],[543,106],[684,74],[90,148],[274,184],[464,176],[612,145],[745,110],[77,193],[217,277],[548,245],[641,217],[706,170],[439,249],[306,299],[442,297],[517,312],[718,247],[82,361],[587,346],[673,303],[178,380],[325,372],[420,375],[496,387],[628,372],[710,370],[142,447],[237,425],[340,456],[452,450],[488,479],[561,468],[723,487]];
export const colors = {gray:'#a3a7a6',white:'#eeeae1',red:'#c94545',blue:'#3988bc',orange:'#d68a36',yellow:'#d8ba37',green:'#76a85a',purple:'#b579b5',black:'#4c5967'};
export type RouteColor = keyof typeof colors;
export type Route = [number,number,number,RouteColor];
export const routes: Route[] = [
[0,1,3,'gray'],[0,5,1,'gray'],[0,5,1,'gray'],[1,2,6,'white'],[1,5,4,'gray'],[1,6,4,'gray'],[2,3,6,'gray'],[2,6,4,'blue'],[2,7,4,'black'],[3,4,5,'black'],[3,7,3,'gray'],[3,8,2,'gray'],[4,8,3,'gray'],[4,9,2,'gray'],[4,9,2,'gray'],[4,14,3,'blue'],[5,6,6,'yellow'],[5,10,1,'gray'],[5,10,1,'gray'],[6,7,6,'orange'],[6,11,3,'purple'],[6,15,5,'red'],[6,16,4,'green'],[7,8,6,'purple'],[7,12,3,'red'],[7,15,2,'gray'],[7,15,2,'gray'],[8,12,4,'gray'],[8,13,2,'gray'],[9,14,2,'yellow'],[9,14,2,'red'],[10,11,6,'blue'],[10,20,5,'green'],[10,20,5,'purple'],[11,16,3,'red'],[11,16,3,'yellow'],[11,20,5,'orange'],[11,20,5,'white'],[11,23,3,'orange'],[12,13,3,'orange'],[12,13,3,'black'],[12,15,4,'blue'],[12,18,2,'green'],[12,18,2,'gray'],[13,14,2,'white'],[13,14,2,'green'],[13,18,5,'green'],[13,21,4,'yellow'],[13,22,2,'gray'],[13,19,2,'gray'],[14,19,2,'orange'],[14,19,2,'black'],[15,16,4,'purple'],[15,17,1,'gray'],[15,17,1,'gray'],[16,17,4,'black'],[16,17,4,'orange'],[16,24,2,'gray'],[16,25,4,'red'],[16,30,5,'white'],[17,18,2,'blue'],[17,18,2,'purple'],[17,25,2,'gray'],[17,25,2,'gray'],[18,21,2,'gray'],[18,26,2,'gray'],[19,22,2,'gray'],[19,22,2,'gray'],[20,29,3,'yellow'],[20,29,3,'purple'],[21,22,3,'black'],[21,26,3,'white'],[21,27,1,'gray'],[22,27,2,'gray'],[22,27,2,'gray'],[22,28,2,'gray'],[23,29,2,'gray'],[24,25,3,'blue'],[24,30,3,'gray'],[24,31,2,'gray'],[25,26,2,'gray'],[25,31,5,'yellow'],[25,32,2,'gray'],[25,32,2,'gray'],[26,32,2,'gray'],[26,34,3,'green'],[27,28,2,'gray'],[27,34,4,'yellow'],[27,34,4,'orange'],[27,35,5,'blue'],[28,35,4,'purple'],[29,30,3,'gray'],[29,31,6,'black'],[30,31,3,'gray'],[31,32,4,'red'],[31,33,6,'green'],[32,33,1,'gray'],[32,33,1,'gray'],[33,34,2,'gray'],[34,35,6,'red']];
export const scores = [0,1,2,4,7,10,15];
export const siblings = (i:number) => routes.map((r,j)=>r[0]===routes[i][0]&&r[1]===routes[i][1]?j:-1).filter(j=>j>=0);
// Per-route geometry calibrated against oriented wagon collision tests.
const routeBends = [-10,0,0,0,0,0,0,0,0,0,0,0,0,0,-5,5,0,0,0,-5,0,0,0,5.769993775772336,0,0,0,20,0,0,0,0,5,0,0,0,0,0,0,0,0,2.4876356681591183,0,0,0,0,-168,12,0,0,0,0,50,0,0,0,10,0,0,0,0,0,0,0,0,0,0,0,0,0,-15,0,0,0,0,0,0,0,0,0,0,17.980570426399645,0,0,0,0,0,0,0,0,-30,-9,90,-8,-40,105,0,-5,0,0];
const routePhases = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,0,0,0,0,0,0,0,0,6,0,0,0,0,0,-3,0,0,0,6,0,0,0,0,0,0,0,0,0,0,0,0,0,-6,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
const routeWidths = [19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19];
export const WAGON_HEIGHT = 6;
// Arc-length sampling keeps car spacing consistent along each curve.
export function geometry(i:number){
 const [a,b,n]=routes[i], [x,y]=coords[a],[X,Y]=coords[b],dx=X-x,dy=Y-y,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;
 const pair=siblings(i),off=pair.length===2?(pair[0]===i?-6:6):0;
 const sx=x+ux*13-uy*off,sy=y+uy*13+ux*off,ex=X-ux*13-uy*off,ey=Y-uy*13+ux*off;
 // Dedicated southern arc clears the two shorter routes.
 const bend=routeBends[i], shift=routePhases[i];
 const cx=(sx+ex)/2-uy*bend,cy=(sy+ey)/2+ux*bend;
 const samples=Array.from({length:101},(_,j)=>{const t=j/100,u=1-t;return {x:u*u*sx+2*u*t*cx+t*t*ex,y:u*u*sy+2*u*t*cy+t*t*ey,d:0}});
 for(let j=1;j<samples.length;j++)samples[j].d=samples[j-1].d+Math.hypot(samples[j].x-samples[j-1].x,samples[j].y-samples[j-1].y);
 const len=samples[100].d,step=len/n,w=Math.min(routeWidths[i],Math.max(8,step-3-2*Math.abs(shift)));
 const cars=Array.from({length:n},(_,k)=>{const d=step*(k+.5)+shift,j=Math.max(1,samples.findIndex(p=>p.d>=d)),p=samples[j-1],q=samples[j],f=(d-p.d)/(q.d-p.d);return {x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f,angle:Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI,w}});
 return {d:`M${sx} ${sy} Q${cx} ${cy} ${ex} ${ey}`,cars};
}
