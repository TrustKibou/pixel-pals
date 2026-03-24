import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import type { ServerToClientEvents, ClientToServerEvents } from '@pixel-pals/shared';
import { useOfficeStore } from '../stores/officeStore.js';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export function useOfficeSocket(): void {
  const socketRef = useRef<TypedSocket | null>(null);
  const setSnapshot = useOfficeStore((s) => s.setSnapshot);
  const applyUpdate = useOfficeStore((s) => s.applyUpdate);

  useEffect(() => {
    const socket: TypedSocket = io('/', {
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('office:snapshot', (state) => {
      setSnapshot(state);
    });

    socket.on('office:update', (changed) => {
      applyUpdate(changed);
    });

    return () => {
      socket.disconnect();
    };
  }, [setSnapshot, applyUpdate]);
}
