export type Ticket = { id:number; from:number; to:number; points:number };
// New York – Dong Nai (6) omitted until a valid destination is supplied.
export const tickets:Ticket[] = [[9,35,12],[1,30,13],[1,11,7],[12,34,7],[12,24,9],[32,14,11],[16,31,4],[16,13,11],[7,31,10],[7,33,8],[6,29,8],[17,33,5],[29,12,16],[29,35,20],[29,14,21],[4,27,9],[4,34,13],[10,21,17],[10,30,11],[20,27,17],[3,21,8],[3,25,9],[5,29,9],[5,14,22],[8,35,10],[0,4,20],[0,24,13],[2,33,12],[2,26,11]].map(([from,to,points],id)=>({id,from,to,points}));
