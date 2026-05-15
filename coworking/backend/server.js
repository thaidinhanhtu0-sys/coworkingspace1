// ============================================
// SERVER CHÍNH - COWORKING SPACE BOOKING
// ============================================
const express = require('express');
const cors = require('cors');
const path = require('path');

const spacesRouter = require('./routes/spaces');
const bookingsRouter = require('./routes/bookings');
const authRouter = require('./routes/auth');
const usersRouter = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 3000;

// ---- Middleware ----
app.use(cors()); // Cho phép frontend gọi API
app.use(express.json({ limit: '10mb' })); // Đọc dữ liệu JSON từ request body
app.use(express.static(path.join(__dirname, '../frontend'))); // Phục vụ file frontend

// ---- API Routes ----
app.use('/api/spaces', spacesRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);

// ---- Serve frontend pages ----
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ---- Khởi động server ----
app.listen(PORT, () => {
  console.log(`\n🚀 Server đang chạy tại: http://localhost:${PORT}`);
  console.log(`📦 API Spaces:   http://localhost:${PORT}/api/spaces`);
  console.log(`📋 API Bookings: http://localhost:${PORT}/api/bookings`);
  console.log(`🔑 API Auth:     http://localhost:${PORT}/api/auth`);
  console.log(`👥 API Users:    http://localhost:${PORT}/api/users\n`);
});
