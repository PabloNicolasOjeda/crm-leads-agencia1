// ============================================================
// Servidor del CRM de Leads — API + Webhook para Meta/Make
// ============================================================
try { require('dotenv').config(); } catch (e) { /* dotenv es opcional, no rompe si falta */ }

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const WEBHOOK_TOKEN = process.env.WEBHOOK_TOKEN || 'cambiar-este-token';
const DB_FILE = path.join(__dirname, 'leads.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- "Base de datos" simple en un archivo JSON ----------
function readLeads() {
  if (!fs.existsSync(DB_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (err) {
    return [];
  }
}

function writeLeads(leads) {
  fs.writeFileSync(DB_FILE, JSON.stringify(leads, null, 2));
}

function newId() {
  return 'lead_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');
}

// ---------- API para el panel (front-end) ----------

// Listar todos los leads
app.get('/api/leads', (req, res) => {
  res.json(readLeads());
});

// Crear un lead manualmente desde el panel
app.post('/api/leads', (req, res) => {
  const leads = readLeads();
  const lead = {
    id: newId(),
    createdAt: Date.now(),
    name: req.body.name || '',
    phone: req.body.phone || '',
    vehicle: req.body.vehicle || '',
    budget: Number(req.body.budget) || 0,
    stage: req.body.stage || 'nuevo',
    usado: req.body.usado || '',
    pago: req.body.pago || '',
    origen: req.body.origen || 'manual',
    notes: req.body.notes || '',
  };
  leads.push(lead);
  writeLeads(leads);
  res.status(201).json(lead);
});

// Editar un lead (cambiar etapa, datos, etc.)
app.patch('/api/leads/:id', (req, res) => {
  const leads = readLeads();
  const idx = leads.findIndex(l => l.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Lead no encontrado' });
  leads[idx] = { ...leads[idx], ...req.body };
  writeLeads(leads);
  res.json(leads[idx]);
});

// Eliminar un lead
app.delete('/api/leads/:id', (req, res) => {
  let leads = readLeads();
  leads = leads.filter(l => l.id !== req.params.id);
  writeLeads(leads);
  res.status(204).end();
});

// ---------- Webhook real para Make.com / Meta ----------
// Make.com (o Zapier) hace un POST acá cada vez que entra un lead nuevo
// desde el formulario instantáneo de Facebook/Instagram.
//
// URL a usar en Make:  https://TU-DOMINIO/webhook/meta-lead?token=TU_TOKEN
//
// Body esperado (Make mapea los campos del formulario de Meta a este JSON):
// {
//   "name": "Juan Pérez",
//   "phone": "+54 9 11 1234-5678",
//   "vehicle": "Hilux SRX",
//   "usado": "Toyota Corolla 2019",
//   "pago": "Contado y crédito"
// }
app.post('/webhook/meta-lead', (req, res) => {
  if (req.query.token !== WEBHOOK_TOKEN) {
    return res.status(401).json({ error: 'Token inválido' });
  }

  const leads = readLeads();
  const lead = {
    id: newId(),
    createdAt: Date.now(),
    name: req.body.name || req.body.full_name || '',
    phone: req.body.phone || req.body.phone_number || '',
    vehicle: req.body.vehicle || '',
    budget: Number(req.body.budget) || 0,
    stage: 'nuevo',
    usado: req.body.usado || '',
    pago: req.body.pago || '',
    origen: 'meta',
    notes: 'Ingresó automáticamente vía Meta → Make → Webhook.',
  };
  leads.push(lead);
  writeLeads(leads);

  console.log('✅ Nuevo lead recibido desde Meta:', lead.name);
  res.status(201).json({ ok: true, lead });
});

// Endpoint simple para probar que el servidor está vivo
app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`Servidor del CRM corriendo en el puerto ${PORT}`);
  console.log(`Webhook de Meta: POST /webhook/meta-lead?token=${WEBHOOK_TOKEN}`);
});
