export const names = ['Dien Bien','Lai Chau','Lao Cai','Tuyen Quang','Cao Bang','Son La','Phu Tho','Thai Nguyen','Lang Son','Quang Ninh','Thanh Hoa','Ha Noi','Bac Ninh','Hai Phong','Hung Yen','Nghe An','Ninh Binh','Ha Tinh','Quang Tri','Hue','Lao','Da Nang','Quang Ngai','Gia Lai','Dak Lak','Khanh Hoa','Lam Dong','Dong Nai','Tay Ninh','Campuchia','TP. HCM','Dong Thap','An Giang','Can Tho','Vinh Long','Ca Mau'];
export const coords = [[202.4,213.4],[335.8,221.2],[572.7,235.9],[814.2,236.7],[1009.5,200.6],[216.1,267.4],[441,325],[692,306.5],[917.6,272.6],[1080.7,230],[201.7,317.6],[371,439.1],[809.4,368],[953.7,369.6],[1027.5,310.4],[625.5,371.3],[491.3,476.8],[669.6,455.1],[783.3,470.3],[1044.6,397.8],[195.6,514],[867.8,513.2],[981.9,467.8],[294.2,559.6],[503.3,581.7],[637.1,550.8],[734.9,557.1],[926.9,553.9],[1000.5,566.9],[242.4,640.4],[379.8,621.9],[491.2,685.7],[667.2,642],[700.4,702.8],[793.5,649.9],[989.9000000000001,738.6]];
export const labelOffsets = [[0,-16],[0,-16],[0,-16],[0,-20],[0,-16],[-36,4],[4,-36],[0,-40],[44,12],[8,-32],[-44,-24],[-12,-40],[-8,-36],[-56,-20],[-44,-4],[-20,-32],[28,-60],[16,-16],[-40,-52],[24,-16],[-28,-4],[-16,-40],[52,8],[-24,-16],[32,-32],[-36,-48],[-32,-16],[-64,0],[36,-16],[-8,24],[-20,-28],[0,24],[44,0],[0,24],[4,40],[0,24]];
export const colors = {gray:'#a3a7a6',white:'#eeeae1',red:'#c94545',blue:'#3988bc',orange:'#d68a36',yellow:'#d8ba37',green:'#76a85a',purple:'#b579b5',black:'#4c5967'};
export type RouteColor = keyof typeof colors;
export type Route = [number,number,number,RouteColor];
export const routes: Route[] = [
[0,1,3,'gray'],[0,5,1,'gray'],[0,5,1,'gray'],[1,2,6,'white'],[1,5,4,'gray'],[1,6,4,'gray'],[2,3,6,'gray'],[2,6,4,'blue'],[2,7,4,'black'],[3,4,5,'black'],[3,7,3,'gray'],[3,8,2,'gray'],[4,8,3,'gray'],[4,9,2,'gray'],[4,9,2,'gray'],[4,14,3,'blue'],[5,6,6,'yellow'],[5,10,1,'gray'],[5,10,1,'gray'],[6,7,6,'orange'],[6,11,3,'purple'],[6,15,5,'red'],[6,16,4,'green'],[7,8,6,'purple'],[7,12,3,'red'],[7,15,2,'gray'],[7,15,2,'gray'],[8,12,4,'gray'],[8,13,2,'gray'],[9,14,2,'yellow'],[9,14,2,'red'],[10,11,6,'blue'],[10,20,5,'green'],[10,20,5,'purple'],[11,16,3,'red'],[11,16,3,'yellow'],[11,20,5,'orange'],[11,20,5,'white'],[11,23,3,'orange'],[12,13,3,'orange'],[12,13,3,'black'],[12,15,4,'blue'],[12,18,2,'green'],[12,18,2,'gray'],[13,14,2,'white'],[13,14,2,'green'],[13,18,5,'green'],[13,21,4,'yellow'],[13,22,2,'gray'],[13,19,2,'gray'],[14,19,2,'orange'],[14,19,2,'black'],[15,16,4,'purple'],[15,17,1,'gray'],[15,17,1,'gray'],[16,17,4,'black'],[16,17,4,'orange'],[16,24,2,'gray'],[16,25,4,'red'],[16,30,5,'white'],[17,18,2,'blue'],[17,18,2,'purple'],[17,25,2,'gray'],[17,25,2,'gray'],[18,21,2,'gray'],[18,26,2,'gray'],[19,22,2,'gray'],[19,22,2,'gray'],[20,29,3,'yellow'],[20,29,3,'purple'],[21,22,3,'black'],[21,26,3,'white'],[21,27,1,'gray'],[22,27,2,'gray'],[22,27,2,'gray'],[22,28,2,'gray'],[23,29,2,'gray'],[24,25,3,'blue'],[24,30,3,'gray'],[24,31,2,'gray'],[25,26,2,'gray'],[25,31,5,'yellow'],[25,32,2,'gray'],[25,32,2,'gray'],[26,32,2,'gray'],[26,34,3,'green'],[27,28,2,'gray'],[27,34,4,'yellow'],[27,34,4,'orange'],[27,35,5,'blue'],[28,35,4,'purple'],[29,30,3,'gray'],[29,31,6,'black'],[30,31,3,'gray'],[31,32,4,'red'],[31,33,6,'green'],[32,33,1,'gray'],[32,33,1,'gray'],[33,34,2,'gray'],[34,35,6,'red']];
export const scores = [0,1,2,4,7,10,15];
export const siblings = (i:number) => routes.map((r,j)=>r[0]===routes[i][0]&&r[1]===routes[i][1]?j:-1).filter(j=>j>=0);
// Planar wide-board layout: straight corridors, symmetric double tracks and fixed wagon dimensions.
export const WAGON_HEIGHT = 7;
export function geometry(i:number){
 const [a,b,n]=routes[i], [x,y]=coords[a],[X,Y]=coords[b];
 const L=Math.hypot(X-x,Y-y),ux=(X-x)/L,uy=(Y-y)/L;
 const pair=siblings(i),off=pair.length===2?(pair[0]===i?-6:6):0;
 const sx=x+ux*10-uy*off,sy=y+uy*10+ux*off,ex=X-ux*10-uy*off,ey=Y-uy*10+ux*off;
 // Spread the fixed-length wagons towards both stations without excessive gaps.
 const step=n===1?0:Math.min(35,(L-24-23)/(n-1)), angle=Math.atan2(uy,ux)*180/Math.PI;
 const cars=Array.from({length:n},(_,k)=>{const d=step*(k-(n-1)/2);return {x:(x+X)/2+ux*d-uy*off,y:(y+Y)/2+uy*d+ux*off,angle,w:23}});
 return {d:`M${sx} ${sy} L${ex} ${ey}`,cars};
}
