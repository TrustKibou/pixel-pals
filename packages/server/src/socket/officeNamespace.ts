import type { Server as SocketServer } from 'socket.io';
import type { ServerToClientEvents, ClientToServerEvents } from '@pixel-pals/shared';
import { simulation } from '../services/simulationEngine.js';

export function setupOfficeSocket(
  io: SocketServer<ClientToServerEvents, ServerToClientEvents>
): void {
  io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);

    // Send full state snapshot on connect
    socket.emit('office:snapshot', simulation.getState());

    socket.on('office:requestSnapshot', () => {
      socket.emit('office:snapshot', simulation.getState());
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });
}
