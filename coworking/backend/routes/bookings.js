// ============================================
// ROUTE: QUẢN LÝ ĐẶT PHÒNG
// ============================================
const express = require('express');
const router = express.Router();
const { readDB, writeDB } = require('../db');

function toPositiveInt(value, fallback = 1) {
  const number = parseInt(value, 10);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function isValidPhone(phone) {
  return /^\d{10}$/.test(String(phone || '').trim());
}

function getRoomInventory(room) {
  const totalRooms = toPositiveInt(room?.totalRooms, 1);
  const availableRooms = Math.max(0, parseInt(room?.availableRooms ?? totalRooms, 10) || 0);
  return { totalRooms, availableRooms: Math.min(availableRooms, totalRooms) };
}

function timeSlotsOverlap(a, b) {
  if (a === b) return true;
  if (a === 'fullday' || b === 'fullday') return true;

  const parseRange = (slot) => {
    const [start, end] = String(slot).split('-');
    if (!start || !end) return null;
    return {
      start: parseInt(start.split(':')[0], 10),
      end: parseInt(end.split(':')[0], 10)
    };
  };

  const rangeA = parseRange(a);
  const rangeB = parseRange(b);
  if (!rangeA || !rangeB) return false;

  return rangeA.start < rangeB.end && rangeB.start < rangeA.end;
}

function findRoom(db, spaceId, roomId) {
  const space = db.spaces.find(s => s.id === spaceId);
  if (!space) return { space: null, room: null };
  const room = (space.rooms || []).find(r => r.id === roomId) || null;
  return { space, room };
}

function restoreRoom(db, booking) {
  if (!booking || booking.status !== 'confirmed') return;
  const { room } = findRoom(db, booking.spaceId, booking.roomId);
  if (!room) return;

  const { totalRooms, availableRooms } = getRoomInventory(room);
  room.totalRooms = totalRooms;
  room.availableRooms = Math.min(totalRooms, availableRooms + 1);
}

function getBookingEndDate(booking) {
  const [year, month, day] = String(booking.date).split('-').map(Number);
  let endHour = 17;
  let endMinute = 0;

  if (booking.timeSlot && booking.timeSlot !== 'fullday') {
    const parts = String(booking.timeSlot).replace(/\s/g, '').split('-');
    const end = parts[1] || '';
    const [hour, minute] = end.split(':').map(Number);
    if (Number.isFinite(hour)) endHour = hour;
    if (Number.isFinite(minute)) endMinute = minute;
  }

  return new Date(year, month - 1, day, endHour, endMinute, 0, 0);
}

function recalculateRoomRating(room) {
  const reviews = Array.isArray(room.reviews) ? room.reviews : [];
  const ratingCount = reviews.length;
  const ratingAvg = ratingCount
    ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / ratingCount
    : 0;

  room.rating = Number(ratingAvg.toFixed(1));
  room.ratingCount = ratingCount;
}

// GET /api/bookings - Lấy tất cả booking (Admin)
// Query params: ?email=... để lọc theo user, ?spaceId=... để lọc theo không gian
router.get('/', (req, res) => {
  try {
    const db = readDB();
    let bookings = db.bookings;

    // Lọc theo email người dùng
    if (req.query.email) {
      bookings = bookings.filter(b => b.email === req.query.email);
    }

    // [CALENDAR VIEW] Lọc theo không gian — dùng cho tính slot còn trống
    if (req.query.spaceId) {
      bookings = bookings.filter(b => b.spaceId === req.query.spaceId);
    }

    // Chỉ lấy booking chưa hủy (nếu có yêu cầu)
    if (req.query.activeOnly === 'true') {
      bookings = bookings.filter(b => b.status !== 'cancelled');
    }

    // Sắp xếp theo ngày mới nhất
    bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ success: true, data: bookings, total: bookings.length });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// GET /api/bookings/:id - Lấy chi tiết một booking
router.get('/:id', (req, res) => {
  try {
    const db = readDB();
    const booking = db.bookings.find(b => b.id === req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Không tìm thấy booking' });
    res.json({ success: true, data: booking });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// POST /api/bookings - Tạo booking mới
router.post('/', (req, res) => {
  try {
    const db = readDB();
    const { spaceId, roomId, userName, email, phone, date, timeSlot, numPeople, bookingType, note } = req.body;

    // Validate dữ liệu bắt buộc
    if (!spaceId || !userName || !email || !phone || !date || !timeSlot) {
      return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ thông tin' });
    }

    if (!isValidPhone(phone)) {
      return res.status(400).json({ success: false, message: 'Số điện thoại phải gồm đúng 10 chữ số' });
    }

    // Validate định dạng email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Email không hợp lệ' });
    }

    // Tìm thông tin không gian
    const space = db.spaces.find(s => s.id === spaceId);
    if (!space) return res.status(404).json({ success: false, message: 'Không gian không tồn tại' });

    // Kiểm tra slot còn phòng trống không
    const selectedRoom = (space.rooms || []).find(r => r.id === roomId) || null;
    const targetRoomId = selectedRoom?.id || roomId || 'default';
    const isFullDay = timeSlot === 'fullday' || bookingType === 'daily';
    const inventory = getRoomInventory(selectedRoom);

    const bookedSameSlot = db.bookings.filter(b => {
      if (b.spaceId !== spaceId || b.date !== date || b.status === 'cancelled') return false;
      const bookingRoomId = b.roomId || (space.rooms || [])[0]?.id || 'default';
      if (bookingRoomId !== targetRoomId) return false;
      return timeSlotsOverlap(b.timeSlot, isFullDay ? 'fullday' : timeSlot);
    }).length;
    if (selectedRoom && bookedSameSlot >= inventory.totalRooms) {
      return res.status(409).json({ success: false, message: 'Khung giờ này đã hết phòng. Vui lòng chọn giờ khác!' });
    }

    // Tính tổng tiền
    let totalPrice = 0;
    const pricePerHour = selectedRoom?.pricePerHour || space.pricePerHour || 0;
    const pricePerDay = selectedRoom?.pricePerDay || space.pricePerDay || pricePerHour * 8;

    if (isFullDay) {
      totalPrice = pricePerDay;
    } else {
      // Hourly - tính theo số giờ trong timeSlot
      const [start, end] = timeSlot.split('-');
      const startH = parseInt(start.split(':')[0]);
      const endH = parseInt(end.split(':')[0]);
      const hours = endH - startH;
      totalPrice = pricePerHour * hours;
    }

    // Tạo booking mới
    const newBooking = {
      id: 'BK' + Date.now().toString().slice(-8),
      spaceId,
      roomId: targetRoomId,
      roomName: selectedRoom?.name || req.body.roomName || 'Bàn cá nhân',
      spaceName: space.name,
      spaceLocation: space.location,
      spaceImage: space.image,
      userName, email, phone,
      date,
      timeSlot,
      numPeople: parseInt(numPeople) || 1,
      bookingType: isFullDay ? 'daily' : 'hourly',
      note: note || '',
      totalPrice,
      status: 'confirmed',
      createdAt: new Date().toISOString()
    };

    db.bookings.push(newBooking);
    if (selectedRoom) {
      selectedRoom.totalRooms = inventory.totalRooms;
      selectedRoom.availableRooms = Math.max(0, inventory.availableRooms - 1);
    }
    writeDB(db);

    res.status(201).json({
      success: true,
      data: newBooking,
      message: 'Đặt phòng thành công!'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server: ' + err.message });
  }
});

// PUT /api/bookings/:id/cancel - Hủy booking
router.put('/:id/cancel', (req, res) => {
  try {
    const db = readDB();
    const index = db.bookings.findIndex(b => b.id === req.params.id);
    if (index === -1) return res.status(404).json({ success: false, message: 'Không tìm thấy booking' });
    restoreRoom(db, db.bookings[index]);
    db.bookings[index].status = 'cancelled';
    db.bookings[index].cancelledAt = new Date().toISOString();
    writeDB(db);
    res.json({ success: true, message: 'Hủy booking thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// PUT /api/bookings/:id/review - Đánh giá sau khi booking kết thúc
router.put('/:id/review', (req, res) => {
  try {
    const db = readDB();
    const booking = db.bookings.find(b => b.id === req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Không tìm thấy booking' });
    if (booking.status !== 'confirmed') {
      return res.status(400).json({ success: false, message: 'Chỉ booking đã xác nhận mới được đánh giá' });
    }
    if (new Date() < getBookingEndDate(booking)) {
      return res.status(400).json({ success: false, message: 'Chỉ có thể đánh giá sau khi kết thúc thời gian đặt phòng' });
    }
    if (booking.review) {
      return res.status(409).json({ success: false, message: 'Booking này đã được đánh giá' });
    }

    const rating = parseInt(req.body.rating, 10);
    const comment = String(req.body.comment || '').trim();
    const email = String(req.body.email || '').trim();

    if (email && email !== booking.email) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền đánh giá booking này' });
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Số sao phải từ 1 đến 5' });
    }

    const review = {
      bookingId: booking.id,
      rating,
      comment,
      userName: booking.userName,
      email: booking.email,
      createdAt: new Date().toISOString()
    };

    booking.review = review;

    const { room } = findRoom(db, booking.spaceId, booking.roomId);
    if (room) {
      room.reviews = Array.isArray(room.reviews) ? room.reviews : [];
      room.reviews.push(review);
      recalculateRoomRating(room);
    }

    writeDB(db);
    res.json({ success: true, data: review, message: 'Cảm ơn bạn đã đánh giá!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server: ' + err.message });
  }
});

// DELETE /api/bookings/:id - Xóa booking (Admin)
router.delete('/:id', (req, res) => {
  try {
    const db = readDB();
    const index = db.bookings.findIndex(b => b.id === req.params.id);
    if (index === -1) return res.status(404).json({ success: false, message: 'Không tìm thấy booking' });
    restoreRoom(db, db.bookings[index]);
    db.bookings.splice(index, 1);
    writeDB(db);
    res.json({ success: true, message: 'Xóa booking thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

module.exports = router;
