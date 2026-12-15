// Starts the Express + WebSocket server and attaches middleware and routes
import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import plantRoutes from './routes/plantRoutes.js';
import assetRoutes from './routes/assetRoutes.js';
import performanceRoutes from './routes/performanceRoutes.js';
import { requireAuth } from './controllers/authController.js';
import { startSimulator } from './simulator.js';

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim().replace(/\/$/, ''));

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Login and health check stay public; all resource APIs below require a valid JWT
app.use('/api/auth', authRoutes);
app.use('/api', healthRoutes);
app.use('/api', requireAuth);
app.use('/api/plants', plantRoutes);
app.use('/api', assetRoutes);
app.use('/api/performance', performanceRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });
startSimulator(wss);

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
