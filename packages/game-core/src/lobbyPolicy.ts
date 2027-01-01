/** Cross-game lobby policy. Game-specific deck/setup rules and authorization remain separate. */
export type LobbyMember = {id:string;connected:boolean;ready:boolean;bot?:boolean};
export function lobbyReadiness(members:readonly LobbyMember[],hostId:string|undefined,minSeats:number,maxSeats:number){
 const enough=members.length>=minSeats,withinCapacity=members.length<=maxSeats;
 const hasHost=!!hostId&&members.some(m=>m.id===hostId&&!m.bot&&m.connected);
 const ready=hasHost&&members.every(m=>!!m.bot||(m.connected&&(m.id===hostId||m.ready)));
 return {enough,withinCapacity,ready,canStart:enough&&withinCapacity&&ready};
}
export function lobbyPolicyFor(members:readonly LobbyMember[],hostId:string|undefined,selfId:string|undefined,minSeats:number,maxSeats:number){
 const self=members.find(m=>m.id===selfId);
 const isHost=!!self&&!self.bot&&self.id===hostId;
 return {...lobbyReadiness(members,hostId,minSeats,maxSeats),self,isHost};
}
