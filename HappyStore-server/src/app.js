import express from 'express';
import cors from 'cors';
import productRoutes from './routes/product.routes.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.use('/api/products', productRoutes);

app.use((req, res) => {
  res.status(404).json({
    message: `Không tìm thấy ${req.method} ${req.originalUrl}`,
  });
});

export default app;
