export const names = ['Dien Bien','Lai Chau','Lao Cai','Tuyen Quang','Cao Bang','Son La','Phu Tho','Thai Nguyen','Lang Son','Quang Ninh','Thanh Hoa','Ha Noi','Bac Ninh','Hai Phong','Hung Yen','Nghe An','Ninh Binh','Ha Tinh','Quang Tri','Hue','Lao','Da Nang','Quang Ngai','Gia Lai','Dak Lak','Khanh Hoa','Lam Dong','Dong Nai','Tay Ninh','Campuchia','TP. HCM','Dong Thap','An Giang','Can Tho','Vinh Long','Ca Mau'];
export const coords = [[149.9,179.9],[299.8,127.2],[574.7,142.4],[846.2,212.7],[1059,108.6],[154.6,260.4],[427.5,279],[704,286.5],[969.6,239.1],[1149.2,188],[79.2,280.6],[325,407.1],[832.4,381],[986.2,360.6],[1059,266.4],[639,381.8],[469.8,471.3],[669.6,455.1],[785.8,490.8],[1106.6,375.3],[113.6,514],[895.8,540.2],[1033.9,468.8],[248.2,551.6],[478.8,595.2],[638.6,568.8],[750.4,606.6],[972.9,573.9],[1093.5,569.4],[180.9,656.4],[327.3,650.4],[459.2,718.2],[657.2,686],[732.9,714.8],[850,729.4],[1121.4,762.6]];
export const labelOffsets = [[0,-16],[0,-16],[0,-16],[0,-16],[0,-16],[4,24],[0,-16],[-12,-16],[0,-16],[20,-16],[-16,-16],[0,-16],[4,-16],[-20,-16],[-16,-16],[-20,-36],[0,24],[0,24],[-8,24],[0,-16],[0,-16],[0,-16],[52,-4],[0,-16],[0,-16],[0,-16],[-28,-32],[0,24],[20,-16],[-16,-16],[0,-16],[8,-16],[-12,-16],[8,-16],[12,-16],[0,-16]];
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
 const sx=x+ux*16-uy*off,sy=y+uy*16+ux*off,ex=X-ux*16-uy*off,ey=Y-uy*16+ux*off;
 const step=Math.min(27,(L-32)/n), angle=Math.atan2(uy,ux)*180/Math.PI;
 const cars=Array.from({length:n},(_,k)=>{const d=step*(k-(n-1)/2);return {x:(x+X)/2+ux*d-uy*off,y:(y+Y)/2+uy*d+ux*off,angle,w:23}});
 return {d:`M${sx} ${sy} L${ex} ${ey}`,cars};
}
