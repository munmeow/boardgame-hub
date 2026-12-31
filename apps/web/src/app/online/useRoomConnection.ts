import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { createRoomConnection, idleRoomConnection, type Protocol, type RoomTransport } from "./roomConnection";

export function useRoomConnection<R extends { code: string; revision: number; match: number }>(
  protocol: Protocol, enabled: boolean, serverUrl?: string,
) {
  const [state, setState] = useState(idleRoomConnection<R>);
  const controller = useRef<ReturnType<typeof createRoomConnection<R>>>(null);

  useEffect(() => {
    if (!enabled) return;

    const base = (serverUrl || import.meta.env.VITE_GAME_SERVER_URL || "http://localhost:3001").replace(/\/$/, "");
    // Allow a sleeping backend time to start; retry the transport, never a game action.
    const socket = io(base + "/" + protocol, {
      autoConnect: false, timeout: 30000, reconnection: true,
      reconnectionDelay: 1000, reconnectionDelayMax: 5000,
    });
    const transport: RoomTransport<R> = {
      broadcast(listener) {
        socket.on(protocol + ":state", listener);
        return () => { socket.off(protocol + ":state", listener); };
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
        socket.on(protocol + ":replaced", listener);
        return () => { socket.off(protocol + ":replaced", listener); };
      },
      onConnectError(listener) {
        socket.on("connect_error", listener);
        return () => { socket.off("connect_error", listener); };
      },
      send(event, data, reply) { socket.timeout(8000).emit(protocol + ":" + event, data, reply); },
      start() { socket.connect(); },
      stop() { socket.disconnect(); },
      reconnect() { socket.disconnect().connect(); },
    };
    let storage: Storage | undefined;
    try { storage = window.sessionStorage; } catch { /* Storage can be disabled. */ }
    const connection = createRoomConnection({ protocol, transport, storage, render: setState });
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
  }, [protocol, enabled, serverUrl]);

  return { ...(enabled ? state : idleRoomConnection<R>()), retry: () => controller.current?.retry(), request: (event: string, data?: Record<string, unknown>) => controller.current?.request(event, data) };
}
