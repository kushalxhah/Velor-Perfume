import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import { connectDB, isDBConnected } from './config/db.js';
import { ensureSeededProducts } from './data/seedProducts.js';
import { ensureDefaultAdmin } from './models/AdminAccount.js';
import { attachAuthUser } from './middleware/authMiddleware.js';
import authRouter from './routes/auth.js';
import productsRouter from './routes/products.js';
import ordersRouter from './routes/orders.js';
import quizRouter from './routes/quiz.js';
import newsletterRouter from './routes/newsletter.js';
import adminRouter from './routes/admin.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use('/api', async (_req, _res, next) => {
  await connectDB();
  next();
});
app.use(attachAuthUser);

// Health Check Endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'VELOR Haute Parfumerie API',
    mongodb: isDBConnected() ? 'connected' : 'disconnected',
  });
});

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/quiz', quizRouter);
app.use('/api/newsletter', newsletterRouter);
app.use('/api/admin', adminRouter);

// Serve React Production Build if available
const clientDistPath = path.resolve(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(
    express.static(clientDistPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.includes(`${path.sep}assets${path.sep}images${path.sep}`)) {
          res.setHeader('Cache-Control', 'no-cache, must-revalidate');
        }
      },
    })
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

async function startServer() {
  app.listen(PORT, () => {
    console.log(`[VELOR Server] Listening on http://localhost:${PORT}`);
  });

  const connected = await connectDB();
  if (connected) {
    await ensureDefaultAdmin();
    await ensureSeededProducts();
  }
}

startServer();
