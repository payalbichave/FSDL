const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');
require('dotenv').config();

// ── Route imports ────────────────────────────────────────────
const authRoutes = require('./routes/auth');
const notesRoutes = require('./routes/notes');
const tasksRoutes = require('./routes/tasks');
const dashboardRoutes = require('./routes/dashboard');
const collaborationRoutes = require('./routes/collaboration');
const aiRoutes = require('./routes/ai');
const resourceRoutes = require('./routes/resources');
const skillRoutes = require('./routes/skills');
const studyRoutes = require('./routes/study');
const eventRoutes = require('./routes/events');

const app = express();
const server = http.createServer(app);

// ── Socket.io Setup ──────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Track online users
const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log(`[Socket] Connected: ${socket.id}`);

  socket.on('user:online', (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit('users:online', Array.from(onlineUsers.keys()));
  });

  socket.on('join:group', (groupId) => {
    socket.join(`group:${groupId}`);
  });

  socket.on('leave:group', (groupId) => {
    socket.leave(`group:${groupId}`);
  });

  socket.on('group:message', (data) => {
    io.to(`group:${data.groupId}`).emit('group:newMessage', data);
  });

  socket.on('group:typing', (data) => {
    socket.to(`group:${data.groupId}`).emit('group:typing', data);
  });

  socket.on('notification', (data) => {
    const targetSocket = onlineUsers.get(data.targetUserId);
    if (targetSocket) {
      io.to(targetSocket).emit('notification', data);
    }
  });

  socket.on('disconnect', () => {
    for (const [userId, sockId] of onlineUsers) {
      if (sockId === socket.id) { onlineUsers.delete(userId); break; }
    }
    io.emit('users:online', Array.from(onlineUsers.keys()));
  });
});

// Make io accessible in routes
app.set('io', io);

// ── Security Middleware ──────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// ── CORS ─────────────────────────────────────────────────────
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000').split(',');
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) cb(null, true);
    else cb(new Error('CORS not allowed'));
  },
  credentials: true,
}));

// ── Rate Limiting ────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 500,                   // 500 requests per window
  message: { message: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,                    // 20 auth attempts per 15 min
  message: { message: 'Too many login attempts, try again in 15 minutes.' },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,                    // 10 AI requests per minute
  message: { message: 'AI rate limit reached. Wait a moment.' },
});

app.use(globalLimiter);

// ── Logging ──────────────────────────────────────────────────
app.use(morgan('dev'));

// ── Body Parsing ─────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ───────────────────────────────────────────────────
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/collaboration', collaborationRoutes);
app.use('/api/ai', aiLimiter, aiRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/study', studyRoutes);
app.use('/api/events', eventRoutes);

// ── Health Check ─────────────────────────────────────────────
app.get('/', (req, res) => res.json({ message: 'Campus Connect API running' }));

app.get('/api/health', (req, res) => {
  const dbState = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'ok',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: dbState[mongoose.connection.readyState] || 'unknown',
    memory: {
      used: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
      total: `${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB`,
    },
    onlineUsers: onlineUsers.size,
  });
});

// ── Global Error Handler ─────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);
  const status = err.status || 500;
  res.status(status).json({
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found` });
});

// ── Start Server ─────────────────────────────────────────────
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    server.listen(process.env.PORT || 5000, () =>
      console.log(`Server running on port ${process.env.PORT || 5000}`)
    );
  })
  .catch((err) => console.error('MongoDB connection error:', err));

module.exports = { app, server, io };
