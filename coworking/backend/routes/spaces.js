// ============================================
// ROUTE: QUẢN LÝ KHÔNG GIAN LÀM VIỆC
// ============================================
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { readDB, writeDB } = require('../db');

function toPositiveInt(value, fallback = 1) {
  const number = parseInt(value, 10);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function normalizeRoomInventory(room, oldRoom = null) {
  const totalRooms = toPositiveInt(room.totalRooms, oldRoom?.totalRooms || room.availableRooms || 1);
  const oldTotal = toPositiveInt(oldRoom?.totalRooms, totalRooms);
  const oldAvailable = Math.max(0, parseInt(oldRoom?.availableRooms ?? oldTotal, 10) || 0);
  const availableRooms = oldRoom
    ? Math.max(0, oldAvailable + (totalRooms - oldTotal))
    : Math.max(0, parseInt(room.availableRooms ?? totalRooms, 10) || totalRooms);

  return {
    ...room,
    capacity: toPositiveInt(room.capacity, oldRoom?.capacity || 1),
    pricePerHour: toPositiveInt(room.pricePerHour, oldRoom?.pricePerHour || 0),
    pricePerDay: toPositiveInt(room.pricePerDay, oldRoom?.pricePerDay || 0),
    totalRooms,
    availableRooms: Math.min(availableRooms, totalRooms)
  };
}

function normalizeRooms(rooms = [], oldRooms = []) {
  return rooms.map(room => {
    const oldRoom = oldRooms.find(r => r.id === room.id);
    return normalizeRoomInventory(room, oldRoom);
  });
}

// GET /api/spaces - Lấy tất cả không gian (có filter)
router.get('/', (req, res) => {
  try {
    const db = readDB();
    let spaces = db.spaces;

    // Filter theo location hoặc name (tìm chính xác)
    if (req.query.location) {
      const kw = req.query.location.toLowerCase();
      spaces = spaces.filter(s =>
        s.name.toLowerCase().includes(kw) ||
        s.location.toLowerCase().includes(kw) ||
        (s.amenities || []).some(a => a.toLowerCase().includes(kw))
      );
    }

    // Filter theo giá tối đa
    if (req.query.maxPrice) {
      spaces = spaces.filter(s => s.pricePerHour <= parseInt(req.query.maxPrice));
    }

    // Filter theo sức chứa tối thiểu
    if (req.query.minCapacity) {
      spaces = spaces.filter(s => s.capacity >= parseInt(req.query.minCapacity));
    }

    res.json({ success: true, data: spaces, total: spaces.length });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server: ' + err.message });
  }
});

// ================================================================
// GET /api/spaces/suggest?q=keyword
// [FUZZY SEARCH] Gợi ý không gian gần giống từ khóa
// Dùng thuật toán Levenshtein Distance để sửa lỗi chính tả
// ================================================================
router.get('/suggest', (req, res) => {
  try {
    const db      = readDB();
    const keyword = (req.query.q || '').toLowerCase().trim();
    if (!keyword) return res.json({ success: true, data: [] });

    // Hàm tính khoảng cách Levenshtein
    function levenshtein(a, b) {
      const matrix = Array.from({ length: b.length + 1 }, (_, i) =>
        Array.from({ length: a.length + 1 }, (_, j) =>
          i === 0 ? j : j === 0 ? i : 0
        )
      );
      for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
          matrix[i][j] = b[i-1] === a[j-1]
            ? matrix[i-1][j-1]
            : 1 + Math.min(matrix[i-1][j-1], matrix[i][j-1], matrix[i-1][j]);
        }
      }
      return matrix[b.length][a.length];
    }

    const results = db.spaces
      .map(space => {
        const words   = space.name.toLowerCase().split(/\s+/);
        const minDist = Math.min(...words.map(w => levenshtein(keyword, w)));
        return { space, distance: minDist };
      })
      .filter(item => item.distance <= 2)        // Ngưỡng chấp nhận: ≤ 2 bước
      .sort((a, b) => a.distance - b.distance)   // Giống nhất lên đầu
      .slice(0, 4)
      .map(item => item.space);

    res.json({ success: true, data: results });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server: ' + err.message });
  }
});

// GET /api/spaces/:id - Lấy thông tin một không gian
router.get('/:id', (req, res) => {
  try {
    const db = readDB();
    const space = db.spaces.find(s => s.id === req.params.id);
    if (!space) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy không gian này' });
    }
    res.json({ success: true, data: space });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// POST /api/spaces - Thêm không gian mới (Admin)
router.post('/', (req, res) => {
  try {
    const db = readDB();
    const { name, location, pricePerHour, pricePerDay, capacity, image, description, amenities, roomCount } = req.body;

    // Validate dữ liệu
    if (!name || !location || !pricePerHour || !capacity) {
      return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ thông tin bắt buộc' });
    }

    const priceHour = parseInt(pricePerHour);
    const priceDay = pricePerDay ? parseInt(pricePerDay) : priceHour * 8;
    const newSpace = {
      id: 'sp' + uuidv4().slice(0, 6),
      name, location,
      pricePerHour: priceHour,
      pricePerDay: priceDay,
      capacity: parseInt(capacity),
      rating: 0, reviews: 0,
      image: image || 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80',
      images: image ? [image] : ['https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80'],
      amenities: amenities || [],
      description: description || '',
      rooms: [
        {
          id: 'room' + uuidv4().slice(0, 6),
          name: 'Bàn cá nhân',
          type: 'desk',
          capacity: 1,
          totalRooms: toPositiveInt(roomCount, 1),
          availableRooms: toPositiveInt(roomCount, 1),
          pricePerHour: priceHour,
          pricePerDay: priceDay,
          image: image || 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80',
          images: [image || 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80'],
          experience: '',
          guestReviews: []
        }
      ],
      available: true,
      createdAt: new Date().toISOString()
    };

    db.spaces.push(newSpace);
    writeDB(db);
    res.status(201).json({ success: true, data: newSpace, message: 'Thêm không gian thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// PUT /api/spaces/:id - Cập nhật không gian (Admin)
router.put('/:id', (req, res) => {
  try {
    const db = readDB();
    const index = db.spaces.findIndex(s => s.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy không gian này' });
    }
    const currentSpace = db.spaces[index];
    const nextSpace = { ...currentSpace, ...req.body, id: req.params.id };

    if (Array.isArray(req.body.rooms)) {
      nextSpace.rooms = normalizeRooms(req.body.rooms, currentSpace.rooms || []);
    }

    if (req.body.pricePerHour) nextSpace.pricePerHour = parseInt(req.body.pricePerHour);
    if (req.body.pricePerDay) nextSpace.pricePerDay = parseInt(req.body.pricePerDay);
    if (req.body.capacity) nextSpace.capacity = parseInt(req.body.capacity);

    db.spaces[index] = nextSpace;
    writeDB(db);
    res.json({ success: true, data: db.spaces[index], message: 'Cập nhật thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// DELETE /api/spaces/:id - Xóa không gian (Admin)
router.delete('/:id', (req, res) => {
  try {
    const db = readDB();
    const index = db.spaces.findIndex(s => s.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy không gian này' });
    }
    db.spaces.splice(index, 1);
    writeDB(db);
    res.json({ success: true, message: 'Xóa không gian thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

module.exports = router;
