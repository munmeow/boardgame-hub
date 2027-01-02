import { useEffect, useRef, useState } from "react";
import {normalizeRoom,normalizeRoomReply,roomNamespace,roomEvent,type WireReply,type SnapshotProjection} from "./roomProtocol";
import { io } from "socket.io-client";
import { createRoomConnection, idleRoomConnection, type Protocol, type RoomTransport } from "./roomConnection";

export function useRoomConnection<R extends { code: string; revision: number; match: number }>(
  protocol: Protocol, enabled: boolean, serverUrl?: string,
  options?:{project?:SnapshotProjection<R>;refreshEqualRevision?:boolean},
) {
  const project=options?.project,refreshEqualRevision=options?.refreshEqualRevision;
  const [state, setState] = useState(idleRoomConnection<R>);
  const controller = useRef<ReturnType<typeof createRoomConnection<R>>>(null);

  useEffect(() => {
    if (!enabled) return;

    const base = (serverUrl || import.meta.env.VITE_GAME_SERVER_URL || "http://localhost:3001").replace(/\/$/, "");
    // Allow a sleeping backend time to start; retry the transport, never a game action.
    const socket = io(base + roomNamespace(protocol), {
      autoConnect: false, timeout: 30000, reconnection: true,
      reconnectionDelay: 1000, reconnectionDelayMax: 5000,
    });
    let reconnectTimer:number|undefined;
    const cancelReconnect=()=>{window.clearTimeout(reconnectTimer);reconnectTimer=undefined;};
    const transport: RoomTransport<R> = {
      broadcast(listener) {
        const event=roomEvent(protocol,"state"),receive=(raw:unknown)=>{const next=normalizeRoom<R>(raw,project);if(next)listener(next);};
        socket.on(event,receive);
        return () => {socket.off(event,receive);};
      },
      onConnect(listener) {
        socket.on("connect", listener);
        return () => { socket.off("connect", listener); };
      },
      onDisconnect(listener) {
        socket.on("disconnect", listener);
        return () => { socket.off("disconnect", listener); };
      },
      onReplaced(listener) {
        const event=roomEvent(protocol,"replaced"),receive=(d?:{code?:string})=>listener(d?.code);
        socket.on(event,receive);
        return () => {socket.off(event,receive);};
      },
      onKicked(listener){
        const event=roomEvent(protocol,"kicked"),receive=(d?:{code?:string;message?:string})=>listener(d?.code,d?.message);
        socket.on(event,receive);return ()=>{socket.off(event,receive);};
      },
      onConnectError(listener) {
        socket.on("connect_error", listener);
        return () => { socket.off("connect_error", listener); };
      },
      send(event,data,reply) {
        socket.timeout(8000).emit(roomEvent(protocol,event),data,(error:Error|null,result?:WireReply)=>{
          if(error||!result){reply(error??new Error("Missing acknowledgement"));return;}
          reply(null,normalizeRoomReply<R>(result,project));
        });
      },
      start() { socket.connect(); },
      stop() { cancelReconnect();socket.disconnect(); },
      reconnect(delayMs=0) {cancelReconnect();if(delayMs>0){socket.disconnect();reconnectTimer=window.setTimeout(()=>socket.connect(),delayMs);}else socket.disconnect().connect();},
    };
    let storage: Storage | undefined;
    try { storage = window.sessionStorage; } catch { /* Storage can be disabled. */ }
    const connection = createRoomConnection({ protocol, transport, storage, render: setState,refreshEqualRevision });
    controller.current = connection;
    const timer = window.setInterval(connection.refresh, 5000);
    const refreshVisible = () => { if (protocol === 'the-last-moon' && !document.hidden) connection.refresh(); };
    if(protocol === 'the-last-moon')document.addEventListener('visibilitychange',refreshVisible);
    connection.start();
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange',refreshVisible);
      controller.current = null;
      connection.dispose();
    };
  }, [protocol, enabled, serverUrl,project,refreshEqualRevision]);

  return { ...(enabled ? state : idleRoomConnection<R>()), retry: () => controller.current?.retry(), forgetSavedSession:()=>controller.current?.forgetSavedSession(), request: (event: string, data?: Record<string, unknown>) => controller.current?.request(event, data) };
}
