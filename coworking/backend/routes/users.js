// ============================================
// ROUTE: QUẢN LÝ NGƯỜI DÙNG (ADMIN ONLY)
// ============================================
const express = require('express');
const router = express.Router();
const { readDB, writeDB } = require('../db');

// GET /api/users - Lấy tất cả users (Admin only)
router.get('/', (req, res) => {
  try {
    const db = readDB();
    const users = db.users.map(user => {
      const { password, ...userSafe } = user;
      return userSafe;
    });
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// PUT /api/users/:id - Cập nhật user (Admin only)
router.put('/:id', (req, res) => {
  try {
    const db = readDB();
    const { id } = req.params;
    const { name, email, phone, role } = req.body;

    const userIndex = db.users.findIndex(u => u.id === id);
    if (userIndex === -1) {
      return res.status(404).json({ success: false, message: 'Người dùng không tồn tại' });
    }

    // Cập nhật thông tin
    if (name) db.users[userIndex].name = name;
    if (email) db.users[userIndex].email = email;
    if (phone !== undefined) db.users[userIndex].phone = phone;
    if (role) db.users[userIndex].role = role;

    writeDB(db);

    const { password, ...userSafe } = db.users[userIndex];
    res.json({ success: true, data: userSafe, message: 'Cập nhật thành công' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// DELETE /api/users/:id - Xóa user (Admin only)
router.delete('/:id', requireAdmin, (req, res) => {
  try {
    const db = readDB();
    const { id } = req.params;

    const userIndex = db.users.findIndex(u => u.id === id);
    if (userIndex === -1) {
      return res.status(404).json({ success: false, message: 'Người dùng không tồn tại' });
    }

    // Không cho xóa admin cuối cùng
    const adminCount = db.users.filter(u => u.role === 'admin').length;
    if (db.users[userIndex].role === 'admin' && adminCount <= 1) {
      return res.status(400).json({ success: false, message: 'Không thể xóa admin cuối cùng' });
    }

    db.users.splice(userIndex, 1);
    writeDB(db);

    res.json({ success: true, message: 'Xóa người dùng thành công' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

module.exports = router;