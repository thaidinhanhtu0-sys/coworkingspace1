// ============================================
// UTILITY FUNCTIONS
// ============================================

// Format tiền VND
function formatVND(amount) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

// Format ngày
function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
}

// Hiển thị toast notification
function showToast(title, message, type = 'success') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || '📢'}</span>
    <div class="toast-msg"><strong>${title}</strong>${message ? '<br><span style="opacity:0.8;font-size:0.82rem">' + message + '</span>' : ''}</div>
  `;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(50px)'; toast.style.transition = '0.3s'; setTimeout(() => toast.remove(), 300); }, 3500);
}

// Render sao đánh giá
function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  let s = '';
  for (let i = 0; i < 5; i++) {
    if (i < full) s += '<span style="color:#f59e0b">★</span>';
    else if (i === full && half) s += '<span style="color:#f59e0b">½</span>';
    else s += '<span style="color:#d1d5db">★</span>';
  }
  return s;
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function normalizeSpace(space = {}) {
  const pricePerHour = Number(space.pricePerHour ?? space.priceHour ?? 0);
  const pricePerDay = Number(space.pricePerDay ?? space.priceDay ?? pricePerHour * 8);
  const image = space.image && /^https?:\/\//i.test(space.image)
    ? space.image
    : 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80';
  const rooms = Array.isArray(space.rooms) && space.rooms.length
    ? space.rooms.map(room => {
        const totalRooms = Number(room.totalRooms ?? room.availableRooms ?? 1);
        const availableRooms = Number(room.availableRooms ?? totalRooms);
        const reviews = Array.isArray(room.reviews) ? room.reviews : [];
        const ratingCount = Number(room.ratingCount ?? reviews.length);
        const rating = ratingCount && reviews.length
          ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
          : Number(room.rating ?? 0);

        return {
          ...room,
          capacity: Number(room.capacity ?? 1),
          pricePerHour: Number(room.pricePerHour ?? pricePerHour),
          pricePerDay: Number(room.pricePerDay ?? pricePerDay),
          image: room.image || image,
          images: Array.isArray(room.images) && room.images.length
            ? room.images.slice(0, 4)
            : [room.image || image],
          experience: room.experience || '',
          guestReviews: Array.isArray(room.guestReviews) ? room.guestReviews : [],
          reviews,
          rating: Number(rating.toFixed ? rating.toFixed(1) : rating),
          ratingCount,
          totalRooms,
          availableRooms: Math.max(0, Math.min(availableRooms, totalRooms))
        };
      })
    : [{
        id: 'default',
        name: 'Bàn cá nhân',
        type: 'desk',
        capacity: 1,
        image,
        images: [image],
        experience: '',
        guestReviews: [],
        reviews: [],
        rating: 0,
        ratingCount: 0,
        totalRooms: 1,
        availableRooms: 1,
        pricePerHour,
        pricePerDay
      }];

  const roomRatingTotal = rooms.reduce((sum, room) => {
    const ratingCount = Number(room.ratingCount || 0);
    return sum + (Number(room.rating || 0) * ratingCount);
  }, 0);
  const roomReviewTotal = rooms.reduce((sum, room) => sum + Number(room.ratingCount || 0), 0);
  const spaceRating = roomReviewTotal ? Number((roomRatingTotal / roomReviewTotal).toFixed(1)) : 0;

  return {
    ...space,
    pricePerHour,
    pricePerDay,
    image,
    images: Array.isArray(space.images) && space.images.length ? space.images : [image],
    amenities: Array.isArray(space.amenities) ? space.amenities : [],
    rating: spaceRating,
    reviews: roomReviewTotal,
    capacity: Number(space.capacity ?? 1),
    rooms
  };
}

// Lấy ngày hôm nay (YYYY-MM-DD)
function todayStr() {
  return new Date().toISOString().split('T')[0];
}

// Session storage helpers cho user login
const auth = {
  getUser() { try { return JSON.parse(sessionStorage.getItem('cw_user')); } catch { return null; } },
  setUser(u) { sessionStorage.setItem('cw_user', JSON.stringify(u)); },
  logout() { sessionStorage.removeItem('cw_user'); },
  isLoggedIn() { return !!this.getUser(); },
  isAdmin() { const u = this.getUser(); return u && u.role === 'admin'; }
};
