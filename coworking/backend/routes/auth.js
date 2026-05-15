// ============================================
// ROUTE: XÁC THỰC NGƯỜI DÙNG
// ============================================
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { readDB, writeDB } = require('../db');

function isValidPhone(phone) {
  return /^\d{10}$/.test(String(phone || '').trim());
}

// POST /api/auth/register - Đăng ký
router.post('/register', (req, res) => {
  try {
    const db = readDB();
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ thông tin' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Mật khẩu phải có ít nhất 6 ký tự' });
    }
    if (phone && !isValidPhone(phone)) {
      return res.status(400).json({ success: false, message: 'Số điện thoại phải gồm đúng 10 chữ số' });
    }
    const exists = db.users.find(u => u.email === email);
    if (exists) {
      return res.status(409).json({ success: false, message: 'Email này đã được đăng ký' });
    }

    const newUser = {
      id: 'u' + uuidv4().slice(0, 6),
      name, email, password, phone: phone || '',
      role: 'user',
      createdAt: new Date().toISOString()
    };
    db.users.push(newUser);
    writeDB(db);

    const { password: _, ...userSafe } = newUser;
    res.status(201).json({ success: true, data: userSafe, message: 'Đăng ký thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// POST /api/auth/login - Đăng nhập
router.post('/login', (req, res) => {
  try {
    const db = readDB();
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập email và mật khẩu' });
    }

    const user = db.users.find(u => u.email === email && u.password === password);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng' });
    }

    const { password: _, ...userSafe } = user;
    res.json({ success: true, data: userSafe, message: 'Đăng nhập thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

module.exports = router;
