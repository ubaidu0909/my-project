import express from 'express';
import cors from 'cors';
import { JSONFilePreset } from 'lowdb/node';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Log all requests
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Initial data structure
const defaultData = {
  shops: [],
  inventory: [],
  transfers: [],
  sales: [],
  invoices: [],
  customers: [],
  compliance_logs: [],
  profile: { name: 'John Doe', email: 'admin@armsvault.local', role: 'System Admin', avatar: 'JD' }
};

// Initialize lowdb
const db = await JSONFilePreset(path.join(__dirname, 'db.json'), defaultData);

// Endpoints
app.get('/api/:collection', (req, res) => {
  const { collection } = req.params;
  res.json(db.data[collection] || []);
});

app.get('/api/profile', (req, res) => {
  res.json(db.data.profile);
});

app.post('/api/:collection', async (req, res) => {
  const { collection } = req.params;
  const newItem = { id: Math.random().toString(36).substr(2, 9), createdAt: new Date().toISOString(), ...req.body };
  
  if (!db.data[collection]) db.data[collection] = [];
  db.data[collection].push(newItem);
  await db.write();
  res.json(newItem);
});

app.put('/api/profile', async (req, res) => {
  db.data.profile = req.body;
  await db.write();
  res.json(db.data.profile);
});

app.put('/api/:collection/:id', async (req, res) => {
  const { collection, id } = req.params;
  const index = db.data[collection].findIndex(item => item.id === id);
  if (index !== -1) {
    db.data[collection][index] = { ...db.data[collection][index], ...req.body, updatedAt: new Date().toISOString() };
    await db.write();
    res.json(db.data[collection][index]);
  } else {
    res.status(404).send('Not found');
  }
});

app.delete('/api/:collection/:id', async (req, res) => {
  const { collection, id } = req.params;
  db.data[collection] = db.data[collection].filter(item => item.id !== id);
  await db.write();
  res.send({ success: true });
});

app.delete('/api/:collection/where/:field/:value', async (req, res) => {
  const { collection, field, value } = req.params;
  db.data[collection] = db.data[collection].filter(item => item[field] !== value);
  await db.write();
  res.send({ success: true });
});

app.post('/api/sys/reset', async (req, res) => {
  db.data = { ...defaultData };
  await db.write();
  res.send({ success: true });
});

app.listen(PORT, () => {
  console.log(`🚀 Database server running at http://localhost:${PORT}`);
  console.log(`📁 Data is being saved to: ${path.join(__dirname, 'db.json')}`);
});
