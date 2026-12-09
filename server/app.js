import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomBytes, timingSafeEqual } from 'crypto';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') || true }));
app.use(express.json({ limit: '1mb' }));

let connection;
async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured');
  if (!connection) connection = mongoose.connect(process.env.MONGODB_URI);
  await connection;
}

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true }
}, { timestamps: true });
const User = mongoose.models.User || mongoose.model('User', userSchema);

const entrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind: { type: String, enum: ['bathroom','symptoms','food','checkin','medication','flare','feed'], required: true },
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
  occurredAt: { type: Date, default: Date.now }
}, { timestamps: true });
entrySchema.index({ userId: 1, kind: 1, occurredAt: -1 });
const Entry = mongoose.models.Entry || mongoose.model('Entry', entrySchema);

const asyncRoute = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
const tokenFor = user => jwt.sign({ id: user._id, name: user.name }, process.env.JWT_SECRET, { expiresIn: '30d' });
const auth = asyncRoute(async (req,res,next) => {
  const token = (req.headers.authorization || '').replace(/^Bearer /i, '');

  if (!token) {
    return res.status(401).json({ message: 'Enter your secret code.' });
  }

  await connectDB();

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({
      message: 'Session expired. Please enter your secret code again.'
    });
  }

  req.user = await User.findById(payload.id).select('_id name email');

  if (!req.user) {
    return res.status(401).json({ message: 'Account not found.' });
  }

  next();
});

app.get('/api/health', (_req,res) =>
  res.json({ ok: true, service: 'Gutcheck API' })
);

// Login using the shared secret code
app.post('/api/auth/code', asyncRoute(async (req,res) => {
  await connectDB();

  const savedCode = process.env.GUTCHECK_ACCESS_CODE;
  const enteredCode = String(req.body.code || '');

  if (!savedCode) {
    return res.status(500).json({
      message: 'Secret code is not configured on the server.'
    });
  }

  const savedBuffer = Buffer.from(savedCode);
  const enteredBuffer = Buffer.from(enteredCode);

  if (
    savedBuffer.length !== enteredBuffer.length ||
    !timingSafeEqual(savedBuffer, enteredBuffer)
  ) {
    return res.status(401).json({
      message: 'Incorrect secret code. Please try again.'
    });
  }

  // Create the shared Gutcheck account if it does not exist
  let user = await User.findOne({
    email: 'shared@gutcheck.local'
  });

  if (!user) {
    user = await User.create({
      name: 'Gutcheck',
      email: 'shared@gutcheck.local',
      password: await bcrypt.hash(randomBytes(32).toString('hex'), 12)
    });
  }

  res.json({
    token: tokenFor(user),
    user: {
      id: user._id,
      name: user.name,
      email: user.email
    }
  });
}));

// Check the logged-in user
app.get('/api/auth/me', auth, asyncRoute(async (req,res) =>
  res.json({ user: req.user })
));

app.get('/api/entries', auth, asyncRoute(async (req,res) => {
  await connectDB();
  const filter = { userId: req.user._id };
  if (req.query.kind) filter.kind = req.query.kind;
  const entries = await Entry.find(filter).sort({ occurredAt: -1 }).limit(Math.min(Number(req.query.limit) || 300, 500));
  res.json(entries);
}));
app.post('/api/entries', auth, asyncRoute(async (req,res) => {
  await connectDB();
  const allowed = ['bathroom','symptoms','food','checkin','medication','flare','feed'];
  if (!allowed.includes(req.body.kind)) return res.status(400).json({ message: 'Unknown entry type.' });
  const entry = await Entry.create({ userId: req.user._id, kind: req.body.kind, data: req.body.data || {}, occurredAt: req.body.occurredAt || new Date() });
  res.status(201).json(entry);
}));
app.delete('/api/entries/:id', auth, asyncRoute(async (req,res) => {
  await connectDB();
  const result = await Entry.deleteOne({ _id: req.params.id, userId: req.user._id });
  if (!result.deletedCount) return res.status(404).json({ message: 'Entry not found.' });
  res.json({ ok: true });
}));
app.delete('/api/entries', auth, asyncRoute(async (req,res) => {
  await connectDB();
  await Entry.deleteMany({ userId: req.user._id });
  res.json({ ok: true });
}));

app.use((err,_req,res,_next) => {
  console.error(err);
  res.status(500).json({ message: err.message || 'Something went wrong.' });
});
export default app;
