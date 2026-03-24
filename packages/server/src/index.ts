import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import type { ServerToClientEvents, ClientToServerEvents } from '@pixel-pals/shared';
import { runMigrations } from './db/migrate.js';
import { seedDatabase } from './db/seed.js';
import employeesRouter from './routes/employees.js';
import { setupOfficeSocket } from './socket/officeNamespace.js';
import { simulation } from './services/simulationEngine.js';

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001;

// Initialize database
runMigrations();
seedDatabase();

// Express app
const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/employees', employeesRouter);

app.get('/api/office/state', (_req, res) => {
  res.json(simulation.getState());
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', tick: simulation.getState().tick });
});

// HTTP + Socket.IO server
const httpServer = createServer(app);
const io = new SocketServer<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: { origin: '*' },
});

setupOfficeSocket(io);

// Wire simulation to socket server and start
simulation.setSocketServer(io);
simulation.start();

// Reload employee data when CRUD operations happen
// (called from routes after DB updates)
app.set('simulation', simulation);

httpServer.listen(PORT, () => {
  console.log(`Pixel Pals server running on http://localhost:${PORT}`);
});
