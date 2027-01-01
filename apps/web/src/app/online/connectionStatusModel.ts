/** Transport errors belong to the status, while game/room errors remain with their owners. */
export function isConnectionNotice(error:string){
 return ["Cannot connect to server","Cannot connect to game server","Cannot connect to game server. Check server URL and status.",
 "Reconnect failed; retrying","Room connection lost; reconnecting","Reconnecting to saved room…",
 "Session opened elsewhere","Session opened on another device","This room was opened in another tab."].includes(error);
}
export const isReplaced=(error:string)=>["Session opened elsewhere","Session opened on another device","This room was opened in another tab."].includes(error);
