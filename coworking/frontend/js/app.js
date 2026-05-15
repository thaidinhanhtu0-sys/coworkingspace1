// ╔══════════════════════════════════════════════════════════════╗
// ║           APP.JS — LOGIC CHÍNH CỦA FRONTEND                ║
// ║                                                              ║
// ║  MỤC LỤC CÁC TÍNH NĂNG:                                    ║
// ║  [1] NAVBAR & ĐĂNG NHẬP/ĐĂNG XUẤT                          ║
// ║  [2] AUTH MODAL — Form đăng nhập / đăng ký                  ║
// ║  [3] DANH SÁCH KHÔNG GIAN — Render thẻ card                 ║
// ║  [4] TÌM KIẾM & LỌC — Tìm theo tên, giá, sức chứa         ║
// ║  [5] THANH TÌM KIẾM — Gợi ý tự động (Autocomplete)         ║
// ║  [6] THANH TÌM KIẾM — Lịch sử tìm kiếm                     ║
// ║  [7] ĐẶT PHÒNG — Modal 3 bước                              ║
// ║  [8] LỊCH ĐẶT PHÒNG — Trang my-bookings                    ║
// ║  [9] CALENDAR VIEW — Xem lịch trống theo tháng (POPUP)     ║
// ╚══════════════════════════════════════════════════════════════╝

// ── Dữ liệu khung giờ có thể đặt ──
const TIME_SLOTS = [
    { id: '08:00-10:00', label: '08:00 - 10:00 (2 giờ)', hours: 2 },
    { id: '08:00-12:00', label: '08:00 - 12:00 (4 giờ)', hours: 4 },
    { id: '10:00-12:00', label: '10:00 - 12:00 (2 giờ)', hours: 2 },
    { id: '13:00-15:00', label: '13:00 - 15:00 (2 giờ)', hours: 2 },
    { id: '13:00-17:00', label: '13:00 - 17:00 (4 giờ)', hours: 4 },
    { id: '15:00-17:00', label: '15:00 - 17:00 (2 giờ)', hours: 2 },
    { id: '18:00-21:00', label: '18:00 - 21:00 (3 giờ)', hours: 3 },
    { id: 'fullday', label: '☀️ Cả ngày (8:00 - 24:00)', hours: 0 },
];

// ── Biến trạng thái toàn cục ──
let currentSpace = null; // Không gian đang được đặt
let bookingStep = 1; // Bước hiện tại trong form đặt phòng
let bookingData = {}; // Dữ liệu đặt phòng đang nhập

// ================================================================
// [1] NAVBAR & ĐĂNG NHẬP / ĐĂNG XUẤT
//     Cập nhật giao diện navbar tùy theo trạng thái đăng nhập
//     Ẩn/hiện nút đăng ký ở navbar + hero khi đã đăng nhập
// ================================================================
function updateNavAuth() {
    const user = auth.getUser();
    const authBtns = document.getElementById('nav-auth-btns');
    const userInfo = document.getElementById('nav-user-info');

    // ── Nút "Đăng ký miễn phí" trên Hero ──
    const heroRegisterBtn = document.getElementById('hero-register-btn');

    if (user) {
        // Đã đăng nhập → ẩn tất cả nút đăng ký
        if (authBtns) authBtns.style.display = 'none';
        if (heroRegisterBtn) heroRegisterBtn.style.display = 'none';

        // Hiện thông tin user trên navbar
        if (userInfo) {
            userInfo.style.display = 'flex';
            userInfo.innerHTML = `
        <div class="nav-avatar">${user.name.charAt(0).toUpperCase()}</div>
        <span style="font-size:0.88rem;font-weight:500">${user.name.split(' ')[0]}</span>
        ${user.role === 'admin'
          ? '<a href="admin.html" class="btn btn-sm" style="background:#111;color:#fff;margin-left:4px">⚙️ Admin</a>'
          : ''}
        <button class="btn btn-ghost btn-sm" onclick="logoutUser()">Đăng xuất</button>
      `;
        }

    } else {
        // Chưa đăng nhập → hiện lại tất cả nút đăng ký
        if (authBtns) authBtns.style.display = 'flex';
        if (heroRegisterBtn) heroRegisterBtn.style.display = 'inline-flex';
        if (userInfo) userInfo.style.display = 'none';
    }
}

function logoutUser() {
    auth.logout();
    updateNavAuth();
    showToast('Đã đăng xuất', 'Hẹn gặp lại bạn!', 'info');
    if (window.location.pathname.includes('my-bookings')) {
        window.location.href = 'index.html';
    }
}

// ================================================================
// [PASSWORD TOGGLE] Ẩn / hiện mật khẩu khi nhập
//   Chuyển đổi type="password" ↔ type="text"
//   Icon mắt thay đổi để phản hồi trực quan
// ================================================================
function togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    btn.textContent = isHidden ? '🙈' : '👁️';
    btn.title = isHidden ? 'Ẩn mật khẩu' : 'Hiện mật khẩu';
    btn.classList.toggle('visible', isHidden);
}

// Hamburger menu (mobile)
document.addEventListener('DOMContentLoaded', () => {
    const ham = document.getElementById('hamburger');
    const navLinks = document.getElementById('nav-links');
    if (ham && navLinks) ham.addEventListener('click', () => navLinks.classList.toggle('open'));

    // Đổ bóng navbar khi cuộn trang
    window.addEventListener('scroll', () => {
        const nav = document.querySelector('.navbar');
        if (nav) nav.classList.toggle('scrolled', window.scrollY > 10);
    });

    updateNavAuth();
});

// ================================================================
// [2] AUTH MODAL — Form đăng nhập / đăng ký
//     Mở modal, chuyển tab, xử lý submit
// ================================================================
function openAuthModal(tab = 'login') {
    document.getElementById('auth-modal').classList.add('open');
    switchAuthTab(tab);
}

function closeAuthModal() {
    document.getElementById('auth-modal').classList.remove('open');
}

function switchAuthTab(tab) {
    document.querySelectorAll('.auth-tab')
        .forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    document.querySelectorAll('.auth-form')
        .forEach(f => f.classList.toggle('active', f.id === `form-${tab}`));
}

// Xử lý submit form đăng nhập
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-pass').value;
    if (!email || !password) { showToast('Lỗi', 'Vui lòng nhập đầy đủ thông tin', 'error'); return; }

    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Đang đăng nhập...';
    try {
        const res = await api.login(email, password);
        if (res.success) {
            auth.setUser(res.data);
            closeAuthModal();
            updateNavAuth();
            showToast('Đăng nhập thành công!', `Chào mừng ${res.data.name}!`);
        } else {
            showToast('Lỗi', res.message, 'error');
        }
    } catch { showToast('Lỗi kết nối', 'Không thể kết nối server', 'error'); }
    btn.disabled = false;
    btn.textContent = 'Đăng nhập';
}

// Xử lý submit form đăng ký
async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const password = document.getElementById('reg-pass').value;
    const confirm = document.getElementById('reg-confirm').value;

    if (!name || !email || !password) { showToast('Lỗi', 'Vui lòng điền đầy đủ thông tin', 'error'); return; }
    if (phone && !/^\d{10}$/.test(phone)) { showToast('Lỗi', 'Số điện thoại phải gồm đúng 10 chữ số', 'error'); return; }
    if (password !== confirm) { showToast('Lỗi', 'Mật khẩu xác nhận không khớp', 'error'); return; }

    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Đang đăng ký...';
    try {
        const res = await api.register({ name, email, phone, password });
        if (res.success) {
            auth.setUser(res.data);
            closeAuthModal();
            updateNavAuth();
            showToast('Đăng ký thành công!', `Chào mừng ${res.data.name} đến với CoWork!`);
        } else {
            showToast('Lỗi', res.message, 'error');
        }
    } catch { showToast('Lỗi kết nối', 'Không thể kết nối server', 'error'); }
    btn.disabled = false;
    btn.textContent = 'Tạo tài khoản';
}

// ================================================================
// [3] DANH SÁCH KHÔNG GIAN — Render thẻ card
//     Gọi API lấy dữ liệu và hiển thị lưới card không gian
// ================================================================
async function loadSpaces(filters = {}) {
    const container = document.getElementById('spaces-grid');
    if (!container) return;
    container.innerHTML = '<div class="page-loader"><div class="loader"></div></div>';
    try {
        const res = await api.getSpaces(filters);
        if (res.success && res.data.length > 0) {
            const spaces = res.data.map(normalizeSpace);
            container.innerHTML = spaces.map(s => renderSpaceCard(s)).join('');
            const countEl = document.getElementById('spaces-count');
            if (countEl) countEl.textContent = `${spaces.length} không gian phù hợp`;
        } else {
            container.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="icon">🔍</div>
          <h3>Không tìm thấy không gian</h3>
          <p>Thử thay đổi bộ lọc tìm kiếm</p>
        </div>`;
        }
    } catch {
        container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="icon">⚠️</div>
        <h3>Lỗi kết nối server</h3>
        <p>Vui lòng đảm bảo backend đang chạy tại cổng 3000</p>
      </div>`;
    }
}

// Tạo HTML cho một thẻ card không gian
function renderSpaceCard(s) {
    s = normalizeSpace(s);
    const safeName = escapeHtml(s.name);
    const safeLocation = escapeHtml(s.location);
    return `
  <div class="space-card" onclick="openBookingModal('${s.id}')">
    <div class="card-image">
      <img src="${s.image}" alt="${safeName}" loading="lazy"
           onerror="this.src='https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80'">
      <span class="card-badge">Còn trống</span>
      <div class="card-rating">⭐ ${s.rating} <span style="opacity:0.6">(${s.reviews})</span></div>
    </div>
    <div class="card-body">
      <h3>${safeName}</h3>
      <div class="card-loc">📍 ${safeLocation}</div>
      <div class="card-tags">
        ${s.amenities.slice(0, 3).map(a => `<span class="chip">${escapeHtml(a)}</span>`).join('')}
        ${s.amenities.length > 3 ? `<span class="chip">+${s.amenities.length - 3}</span>` : ''}
      </div>
      <div style="font-size:0.82rem;color:var(--gray)">👥 Sức chứa: ${s.capacity} người</div>
    </div>
    <div class="card-footer">
      <div>
        <div class="price">${formatVND(s.pricePerHour)}<span>/giờ</span></div>
        <div style="font-size:0.78rem;color:var(--gray)">hoặc ${formatVND(s.pricePerDay)}/ngày</div>
      </div>
      <div style="display:flex;gap:6px">
        <button class="btn btn-ghost btn-sm"
                title="Xem lịch trống"
                onclick="event.stopPropagation();openCalendarModal('${s.id}')">📅 Lịch</button>
        <button class="btn btn-primary btn-sm"
                onclick="event.stopPropagation();openBookingModal('${s.id}')">Đặt ngay</button>
      </div>
    </div>
  </div>`;
}

// ================================================================
// [4] TÌM KIẾM & LỌC
//     Xử lý form tìm kiếm (lọc theo giá, địa điểm, sức chứa)
//     Tích hợp lưu lịch sử khi submit
// ================================================================
function initSearch() {
  // Load sẵn danh sách không gian để dùng cho autocomplete
  cacheAllSpaces();

  const form = document.getElementById('search-form');
  if (!form) return;

  // Khi nhấn nút "Tìm kiếm"
  form.addEventListener('submit', e => {
    e.preventDefault();
    const loc   = document.getElementById('filter-location')?.value?.trim();
    const price = document.getElementById('filter-price')?.value;
    const cap   = document.getElementById('filter-capacity')?.value;

    const filters = {};
    if (loc)   filters.location    = loc;
    if (price) filters.maxPrice    = price;
    if (cap)   filters.minCapacity = cap;

    // [6] Lưu từ khóa vào lịch sử tìm kiếm nếu có nhập chữ
    if (loc) saveSearchHistory(loc);
    closeAutocompleteDropdown();

    loadSpaces(filters);
    document.getElementById('spaces')?.scrollIntoView({ behavior: 'smooth' });
  });

  // Khi nhấn "Xóa lọc" — reset về danh sách đầy đủ
  document.getElementById('clear-filter')?.addEventListener('click', () => {
    form.reset();
    closeAutocompleteDropdown();
    loadSpaces();
  });
}

// ================================================================
// [5] THANH TÌM KIẾM — GỢI Ý TỰ ĐỘNG (AUTOCOMPLETE)
//     Hiện dropdown gợi ý tên không gian khi người dùng gõ chữ
//     Hỗ trợ điều hướng bằng phím mũi tên ↑ ↓ Enter Esc
// ================================================================
let allSpacesCache  = [];   // Bộ nhớ đệm danh sách không gian
let highlightIndex  = -1;   // Vị trí item đang được focus bằng phím

// Tải trước toàn bộ không gian để dùng gợi ý (không gọi API lại)
async function cacheAllSpaces() {
  try {
    const res = await api.getSpaces();
    if (res.success) allSpacesCache = res.data.map(normalizeSpace);
  } catch {}
}

// Gọi khi người dùng gõ vào ô tìm kiếm (oninput)
function onSearchInput(value) {
  renderAutocompleteDropdown(value);
}

// Gọi khi người dùng click vào ô tìm kiếm (onfocus)
function onSearchFocus() {
  const input = document.getElementById('filter-location');
  if (input) renderAutocompleteDropdown(input.value);
}

// Điều hướng dropdown bằng bàn phím
function onSearchKeydown(e) {
  const dropdown = document.getElementById('autocomplete-dropdown');
  if (!dropdown?.classList.contains('open')) return;

  const items = dropdown.querySelectorAll('.autocomplete-item');
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    highlightIndex = Math.min(highlightIndex + 1, items.length - 1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    highlightIndex = Math.max(highlightIndex - 1, -1);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (highlightIndex >= 0 && items[highlightIndex]) {
      items[highlightIndex].click(); return;
    }
    // Không chọn item nào → submit form bình thường
    document.getElementById('search-form')?.dispatchEvent(new Event('submit'));
    return;
  } else if (e.key === 'Escape') {
    closeAutocompleteDropdown(); return;
  }

  // Cập nhật class highlight cho item hiện tại
  items.forEach((item, i) => item.classList.toggle('highlighted', i === highlightIndex));
}

// ================================================================
// [FUZZY SEARCH] THUẬT TOÁN TÌM GẦN ĐÚNG / SỬA LỖI CHÍNH TẢ
//
// Dùng thuật toán "Levenshtein Distance" — đo độ khác nhau
// giữa 2 chuỗi bằng cách đếm số bước cần để biến chuỗi A → B
//
// Ví dụ:
//   "hub"  vs "Hub Quận 1" → khoảng cách = 0 (khớp hoàn toàn)
//   "hob"  vs "Hub"        → khoảng cách = 1 (sửa 1 ký tự)
//   "hoob" vs "Hub"        → khoảng cách = 2 (sửa 2 ký tự)
//
// Ngưỡng chấp nhận: khoảng cách ≤ 2 → coi là "gần giống"
// ================================================================

/**
 * Tính khoảng cách Levenshtein giữa 2 chuỗi
 * @param {string} a - Chuỗi nguồn (từ người dùng gõ)
 * @param {string} b - Chuỗi đích (tên địa điểm)
 * @returns {number} Số bước chỉnh sửa tối thiểu
 */
function levenshteinDistance(a, b) {
  // Tạo bảng ma trận kích thước (a.length+1) x (b.length+1)
  const matrix = Array.from({ length: b.length + 1 }, (_, i) =>
    Array.from({ length: a.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );

  // Điền bảng theo công thức Levenshtein
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b[i - 1] === a[j - 1]) {
        // Ký tự giống nhau → không tốn bước nào
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        // Ký tự khác → chọn min của 3 thao tác: thay / xóa / thêm
        matrix[i][j] = 1 + Math.min(
          matrix[i - 1][j - 1], // thay thế ký tự
          matrix[i][j - 1],     // xóa ký tự
          matrix[i - 1][j]      // thêm ký tự
        );
      }
    }
  }

  // Kết quả nằm ở góc dưới phải của bảng
  return matrix[b.length][a.length];
}

/**
 * Tìm các không gian "gần giống" với từ khóa
 * — Dùng khi tìm kiếm chính xác không ra kết quả
 * @param {string} keyword - Từ khóa người dùng gõ
 * @returns {Array} Danh sách không gian gần giống, kèm điểm độ giống
 */
function fuzzySearchSpaces(keyword) {
  const kw = keyword.trim().toLowerCase();

  return allSpacesCache
    .map(space => {
      const nameLower = space.name.toLowerCase();
      const locLower  = space.location.toLowerCase();

      // ── Tính điểm giống nhau (score càng nhỏ càng giống) ──

      // Cách 1: So sánh từng từ trong tên với từ khóa
      const nameWords = nameLower.split(/\s+/);
      const minWordDist = Math.min(
        ...nameWords.map(word => levenshteinDistance(kw, word))
      );

      // Cách 2: So sánh trực tiếp chuỗi đầy đủ (dùng substring ngắn)
      const subLen   = Math.min(kw.length, nameLower.length);
      const directDist = levenshteinDistance(kw, nameLower.slice(0, subLen));

      // Lấy khoảng cách nhỏ nhất trong 2 cách
      const bestDist = Math.min(minWordDist, directDist);

      return { space, distance: bestDist };
    })
    // Chỉ lấy những cái "gần giống" (khoảng cách ≤ 2)
    .filter(item => item.distance <= 2)
    // Sắp xếp: giống nhất lên đầu
    .sort((a, b) => a.distance - b.distance)
    // Lấy tối đa 4 gợi ý
    .slice(0, 4)
    .map(item => item.space);
}

// Render nội dung dropdown dựa trên từ khóa đang gõ
function renderAutocompleteDropdown(keyword) {
  const dropdown = document.getElementById('autocomplete-dropdown');
  if (!dropdown) return;

  const history = getSearchHistory();
  let html = '';
  highlightIndex = -1;

  if (!keyword || keyword.trim().length === 0) {
    // ── Chưa gõ gì: chỉ hiện lịch sử tìm kiếm ──
    if (history.length === 0) { closeAutocompleteDropdown(); return; }

    html += `
      <div class="dropdown-section-title">
        🕐 Tìm kiếm gần đây
        <span onclick="clearAllSearchHistory(event)"
              style="float:right;cursor:pointer;color:var(--brand);
                     font-size:0.72rem;font-weight:600;
                     text-transform:none;letter-spacing:0">
          Xóa tất cả
        </span>
      </div>`;
    html += history.map(h => `
      <div class="autocomplete-item"
           onclick="selectAutocompleteSuggestion('${h.replace(/'/g, "\\'")}')">
        <div class="item-icon">🕐</div>
        <div class="item-text"><strong>${h}</strong></div>
        <span class="item-remove"
              onclick="removeOneSearchHistory('${h.replace(/'/g, "\\'")}', event)">✕</span>
      </div>`).join('');

  } else {
    // ── Đang gõ: lọc không gian và lịch sử khớp từ khóa ──
    const kw = keyword.trim().toLowerCase();

    // Tìm khớp CHÍNH XÁC (có chứa từ khóa)
    const matchSpaces = allSpacesCache.filter(s =>
      s.name.toLowerCase().includes(kw) ||
      s.location.toLowerCase().includes(kw) ||
      (s.amenities || []).some(a => a.toLowerCase().includes(kw))
    ).slice(0, 5);

    const matchHistory = history.filter(h => h.toLowerCase().includes(kw));

    // Phần lịch sử khớp
    if (matchHistory.length > 0) {
      html += `<div class="dropdown-section-title">🕐 Tìm kiếm gần đây</div>`;
      html += matchHistory.map(h => `
        <div class="autocomplete-item"
             onclick="selectAutocompleteSuggestion('${h.replace(/'/g, "\\'")}')">
          <div class="item-icon">🕐</div>
          <div class="item-text">
            <strong>${highlightKeyword(h, keyword)}</strong>
          </div>
          <span class="item-remove"
                onclick="removeOneSearchHistory('${h.replace(/'/g, "\\'")}', event)">✕</span>
        </div>`).join('');
    }

    // Phần không gian khớp chính xác
    if (matchSpaces.length > 0) {
      html += `<div class="dropdown-section-title">🏢 Không gian phù hợp</div>`;
      html += matchSpaces.map(s => `
        <div class="autocomplete-item"
             onclick="selectSpaceFromDropdown('${s.id}', '${s.name.replace(/'/g, "\\'")}')">
          <div class="item-icon">🏢</div>
          <div class="item-text">
            <strong>${highlightKeyword(s.name, keyword)}</strong>
            <span>📍 ${highlightKeyword(s.location, keyword)}</span>
          </div>
          <span style="font-size:0.78rem;color:var(--brand);font-weight:600;white-space:nowrap">
            ${formatVND(s.pricePerHour)}/giờ
          </span>
        </div>`).join('');
    }

    // ── Không có kết quả chính xác → chạy FUZZY SEARCH ──
    if (matchSpaces.length === 0 && matchHistory.length === 0) {
      const fuzzyResults = fuzzySearchSpaces(keyword);

      if (fuzzyResults.length > 0) {
        // Có gợi ý gần giống → hiện phần "Ý bạn là..."
        html += `
          <div class="dropdown-section-title">
            💡 Ý bạn là...
            <span style="float:right;font-size:0.7rem;color:var(--gray);
                         font-weight:400;text-transform:none;letter-spacing:0">
              Không tìm thấy "${keyword}"
            </span>
          </div>`;
        html += fuzzyResults.map(s => `
          <div class="autocomplete-item fuzzy-item"
               onclick="selectSpaceFromDropdown('${s.id}', '${s.name.replace(/'/g, "\\'")}')">
            <div class="item-icon" style="background:rgba(255,95,31,0.1)">💡</div>
            <div class="item-text">
              <strong>${s.name}</strong>
              <span>📍 ${s.location}</span>
            </div>
            <span style="font-size:0.78rem;color:var(--brand);font-weight:600;white-space:nowrap">
              ${formatVND(s.pricePerHour)}/giờ
            </span>
          </div>`).join('');

      } else {
        // Hoàn toàn không có gợi ý nào → hiện thông báo
        html += `
          <div class="no-results">
            😕 Không tìm thấy "<strong>${keyword}</strong>"
            <div style="margin-top:6px;font-size:0.78rem;color:var(--gray)">
              Thử tìm: <span onclick="selectAutocompleteSuggestion('Quận 1')"
                             class="no-result-tag">Quận 1</span>
                       <span onclick="selectAutocompleteSuggestion('Quận 3')"
                             class="no-result-tag">Quận 3</span>
                       <span onclick="selectAutocompleteSuggestion('Hub')"
                             class="no-result-tag">Hub</span>
            </div>
          </div>`;
      }
    }
  }

  dropdown.innerHTML = html;
  dropdown.classList.add('open');
}

// Tô đậm phần từ khóa khớp trong chuỗi (dùng thẻ <mark>)
function highlightKeyword(text, keyword) {
  if (!keyword) return text;
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(`(${escaped})`, 'gi'), '<mark>$1</mark>');
}

// Người dùng chọn một gợi ý từ lịch sử → điền vào ô và tìm
function selectAutocompleteSuggestion(keyword) {
  const input = document.getElementById('filter-location');
  if (input) input.value = keyword;
  closeAutocompleteDropdown();
  saveSearchHistory(keyword);
  loadSpaces({ location: keyword });
  document.getElementById('spaces')?.scrollIntoView({ behavior: 'smooth' });
}

// Người dùng chọn thẳng một không gian → mở modal đặt phòng
function selectSpaceFromDropdown(spaceId, spaceName) {
  const input = document.getElementById('filter-location');
  if (input) input.value = spaceName;
  closeAutocompleteDropdown();
  saveSearchHistory(spaceName);
  document.getElementById('spaces')?.scrollIntoView({ behavior: 'smooth' });
  setTimeout(() => openBookingModal(spaceId), 400);
}

// Đóng dropdown autocomplete
function closeAutocompleteDropdown() {
  document.getElementById('autocomplete-dropdown')?.classList.remove('open');
  highlightIndex = -1;
}

// Đóng dropdown khi click bên ngoài vùng tìm kiếm
document.addEventListener('click', e => {
  const wrapper = document.getElementById('search-wrapper');
  if (wrapper && !wrapper.contains(e.target)) closeAutocompleteDropdown();
});

// ================================================================
// [6] THANH TÌM KIẾM — LỊCH SỬ TÌM KIẾM
//     Lưu / đọc / xóa lịch sử bằng localStorage
//     Hiển thị trong dropdown khi click vào ô tìm kiếm
// ================================================================
const SEARCH_HISTORY_KEY = 'cw_search_history';   // Tên key trong localStorage
const MAX_HISTORY_ITEMS  = 6;                       // Số lượng mục tối đa lưu

// Đọc danh sách lịch sử từ localStorage
function getSearchHistory() {
  try { return JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY)) || []; }
  catch { return []; }
}

// Lưu một từ khóa mới vào lịch sử (tránh trùng lặp)
function saveSearchHistory(keyword) {
  if (!keyword || keyword.trim().length < 2) return;
  let history = getSearchHistory();
  // Xóa nếu đã có → thêm vào đầu (mới nhất lên trên)
  history = history.filter(h => h.toLowerCase() !== keyword.toLowerCase());
  history.unshift(keyword.trim());
  // Giới hạn số lượng
  history = history.slice(0, MAX_HISTORY_ITEMS);
  localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(history));
}

// Xóa một mục lịch sử cụ thể (khi nhấn nút ✕)
function removeOneSearchHistory(keyword, event) {
  event.stopPropagation(); // Không trigger click của item cha
  const history = getSearchHistory().filter(h => h !== keyword);
  localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(history));
  // Render lại dropdown với dữ liệu mới
  const input = document.getElementById('filter-location');
  if (input) onSearchInput(input.value);
}

// Xóa toàn bộ lịch sử (khi nhấn "Xóa tất cả")
function clearAllSearchHistory(event) {
  event.stopPropagation();
  localStorage.removeItem(SEARCH_HISTORY_KEY);
  closeAutocompleteDropdown();
}

// ================================================================
// [7] ĐẶT PHÒNG — MODAL 3 BƯỚC
//     Bước 1: Chọn ngày & giờ
//     Bước 2: Nhập thông tin cá nhân
//     Bước 3: Xem lại & xác nhận — gọi API tạo booking
// ================================================================
async function openBookingModal(spaceId) {
  if (!auth.isLoggedIn()) {
    showToast('Cần đăng nhập', 'Vui lòng đăng nhập để đặt phòng', 'info');
    openAuthModal('login');
    return;
  }
  const res = await api.getSpace(spaceId);
  if (!res.success) { showToast('Lỗi', 'Không tìm thấy không gian', 'error'); return; }

  currentSpace = normalizeSpace(res.data);
  bookingStep  = 1;
  bookingData  = {};
  document.getElementById('booking-modal-title').textContent = `Đặt phòng: ${currentSpace.name}`;
  document.getElementById('steps-bar').style.display = 'flex';
  document.getElementById('booking-modal').classList.add('open');
  renderBookingStep();
}

function closeBookingModal() {
  document.getElementById('booking-modal').classList.remove('open');
  currentSpace = null; bookingStep = 1; bookingData = {};
}

// Render nội dung theo bước hiện tại
function renderBookingStep() {
  updateStepIndicator();
  const content = document.getElementById('booking-step-content');
  if      (bookingStep === 1) renderStep1(content);
  else if (bookingStep === 2) renderStep2(content);
  else if (bookingStep === 3) renderStep3(content);
}

// Cập nhật thanh chỉ thị bước (1 → 2 → 3)
function updateStepIndicator() {
  for (let i = 1; i <= 3; i++) {
    const el = document.getElementById(`step-${i}`);
    if (!el) continue;
    el.classList.remove('active', 'done');
    if (i < bookingStep) el.classList.add('done');
    if (i === bookingStep) el.classList.add('active');
  }
}

// ── Bước 1: Chọn ngày & khung giờ ──
function renderStep1(el) {
  const today = todayStr();
  el.innerHTML = `
    <div style="display:grid;gap:1.25rem">
      <div style="background:var(--gray-light);border-radius:10px;padding:1rem;
                  display:flex;gap:1rem;align-items:center">
        <img src="${currentSpace.image}"
             style="width:70px;height:55px;object-fit:cover;border-radius:8px"
             onerror="this.style.display='none'">
        <div>
          <div style="font-weight:700;font-size:1rem">${currentSpace.name}</div>
          <div style="font-size:0.82rem;color:var(--gray)">📍 ${currentSpace.location}</div>
          <div style="font-size:0.82rem;color:var(--brand);font-weight:600">
            ${formatVND(currentSpace.pricePerHour)}/giờ · ${formatVND(currentSpace.pricePerDay)}/ngày
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Chọn ngày <span>*</span></label>
        <input type="date" class="form-control" id="b-date" min="${today}" value="${today}">
      </div>
      <div class="form-group">
        <label>Loại đặt phòng <span>*</span></label>
        <select class="form-control" id="b-type" onchange="updateTimeSlotVisibility()">
          <option value="hourly">Theo giờ</option>
          <option value="daily">Cả ngày</option>
        </select>
      </div>
      <div class="form-group" id="timeslot-group">
        <label>Khung giờ <span>*</span></label>
        <select class="form-control" id="b-timeslot">
          ${TIME_SLOTS.filter(t => t.id !== 'fullday')
            .map(t => `<option value="${t.id}" data-hours="${t.hours}">${t.label}</option>`).join('')}
        </select>
      </div>
      <div id="price-preview"></div>
    </div>
    <div style="display:flex;justify-content:flex-end;margin-top:1.5rem">
      <button class="btn btn-primary" onclick="goToStep2()">Tiếp theo →</button>
    </div>`;

  // Cập nhật preview giá khi đổi loại/giờ
  const updatePreview = () => {
    const type = document.getElementById('b-type').value;
    let total = 0, desc = '';
    if (type === 'daily') {
      total = currentSpace.pricePerDay;
      desc  = 'Cả ngày (8h - 17h)';
    } else {
      const sel   = document.getElementById('b-timeslot');
      const hours = parseInt(sel.options[sel.selectedIndex]?.dataset.hours || 0);
      total = currentSpace.pricePerHour * hours;
      desc  = `${hours} giờ × ${formatVND(currentSpace.pricePerHour)}`;
    }
    document.getElementById('price-preview').innerHTML = `
      <div class="price-box">
        <div class="price-row"><span>Dịch vụ</span><span>${desc}</span></div>
        <div class="price-row total"><span>Tổng cộng</span><span>${formatVND(total)}</span></div>
      </div>`;
    bookingData.totalPrice = total;
  };

  document.getElementById('b-type').addEventListener('change', updatePreview);
  document.getElementById('b-timeslot').addEventListener('change', updatePreview);
  updatePreview();
}

function updateTimeSlotVisibility() {
  const type  = document.getElementById('b-type')?.value;
  const group = document.getElementById('timeslot-group');
  if (group) group.style.display = type === 'daily' ? 'none' : 'block';
}

function goToStep2() {
  if (!bookingData.date)     { showToast('Lỗi', 'Vui lòng chọn ngày trên lịch', 'error'); return; }
  if (!bookingData.timeSlot) { showToast('Lỗi', 'Vui lòng chọn khung giờ', 'error'); return; }
  if (!bookingData.roomId)   { showToast('Lỗi', 'Vui lòng chọn loại phòng còn trống', 'error'); return; }

  bookingData.numPeople    = 1;
  bookingData.bookingType  = bookingData.timeSlot === 'fullday' ? 'daily' : 'hourly';

  // Tính lại giá lần cuối
  const slot = TIME_SLOTS.find(t => t.id === bookingData.timeSlot);
  const ph   = bookingData.pricePerHour || currentSpace.pricePerHour;
  const pd   = bookingData.pricePerDay  || currentSpace.pricePerDay;
  bookingData.totalPrice = bookingData.bookingType === 'daily'
    ? pd
    : ph * (slot?.hours || 0);

  bookingStep = 2;
  renderBookingStep();
}

// ── Bước 2: Điền thông tin cá nhân ──
function renderStep2(el) {
  const user      = auth.getUser();
  const slotLabel = bookingData.bookingType === 'daily'
    ? 'Cả ngày'
    : TIME_SLOTS.find(t => t.id === bookingData.timeSlot)?.label || bookingData.timeSlot;

  el.innerHTML = `
    <div style="background:var(--gray-light);border-radius:10px;padding:1rem;
                margin-bottom:1.5rem;font-size:0.88rem">
      <div style="display:flex;gap:1.5rem;flex-wrap:wrap">
        <span>📅 ${formatDate(bookingData.date)}</span>
        <span>⏰ ${slotLabel}</span>
        <span style="color:var(--brand);font-weight:700">💰 ${formatVND(bookingData.totalPrice)}</span>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Họ và tên <span>*</span></label>
        <input type="text" class="form-control" id="b-name"
               value="${user?.name || ''}" placeholder="Nguyễn Văn A">
      </div>
      <div class="form-group">
        <label>Số điện thoại <span>*</span></label>
        <input type="tel" class="form-control" id="b-phone"
               value="${user?.phone || ''}" placeholder="0901234567"
               inputmode="numeric" maxlength="10" pattern="[0-9]{10}">
      </div>
    </div>
    <div class="form-group">
      <label>Email <span>*</span></label>
      <input type="email" class="form-control" id="b-email"
             value="${user?.email || ''}" placeholder="email@example.com">
    </div>
    <div class="form-group">
      <label>Ghi chú thêm</label>
      <textarea class="form-control" id="b-note" rows="3"
                placeholder="Yêu cầu đặc biệt, thiết bị cần thêm..."></textarea>
    </div>
    <div style="display:flex;justify-content:space-between;margin-top:1rem">
      <button class="btn btn-ghost" onclick="bookingStep=1;renderBookingStep()">← Quay lại</button>
      <button class="btn btn-primary" onclick="goToStep3()">Xem lại & Xác nhận →</button>
    </div>`;
}

function goToStep3() {
  const name  = document.getElementById('b-name').value.trim();
  const phone = document.getElementById('b-phone').value.trim();
  const email = document.getElementById('b-email').value.trim();
  if (!name || !phone || !email) { showToast('Lỗi', 'Vui lòng điền đầy đủ thông tin', 'error'); return; }
  if (!/^\d{10}$/.test(phone)) { showToast('Lỗi', 'Số điện thoại phải gồm đúng 10 chữ số', 'error'); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showToast('Lỗi', 'Email không hợp lệ', 'error'); return; }
  bookingData = { ...bookingData, userName: name, phone, email, note: document.getElementById('b-note').value };
  bookingStep = 3;
  renderBookingStep();
}

// ── Bước 3: Xem lại & xác nhận ──
function renderStep3(el) {
  const slotLabel = bookingData.bookingType === 'daily'
    ? 'Cả ngày (08:00 - 17:00)'
    : TIME_SLOTS.find(t => t.id === bookingData.timeSlot)?.label || bookingData.timeSlot;

  el.innerHTML = `
    <div style="margin-bottom:1.5rem">
      <p style="font-size:0.9rem;color:var(--gray);margin-bottom:1rem">
        Vui lòng kiểm tra thông tin trước khi xác nhận:
      </p>
      <div class="confirm-details">
        <div class="confirm-row"><span>Không gian</span><span>${currentSpace.name}</span></div>
        <div class="confirm-row"><span>Địa điểm</span><span>${currentSpace.location}</span></div>
        <div class="confirm-row"><span>Ngày</span><span>${formatDate(bookingData.date)}</span></div>
        <div class="confirm-row"><span>Khung giờ</span><span>${slotLabel}</span></div>
        <div class="confirm-row"><span>Tên</span><span>${bookingData.userName}</span></div>
        <div class="confirm-row"><span>Email</span><span>${bookingData.email}</span></div>
        <div class="confirm-row"><span>SĐT</span><span>${bookingData.phone}</span></div>
      </div>
      <div class="price-box" style="margin-top:0.75rem">
        <div class="price-row total">
          <span>Tổng thanh toán</span>
          <span>${formatVND(bookingData.totalPrice)}</span>
        </div>
      </div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center">
      <button class="btn btn-ghost" onclick="bookingStep=2;renderBookingStep()">← Quay lại</button>
      <button class="btn btn-primary btn-lg" id="confirm-btn" onclick="submitBooking()">
        ✅ Xác nhận đặt phòng
      </button>
    </div>`;
}

// Gọi API tạo booking mới
async function submitBooking() {
  const btn = document.getElementById('confirm-btn');
  btn.disabled = true; btn.textContent = '⏳ Đang xử lý...';
  try {
    const res = await api.createBooking({ spaceId: currentSpace.id, ...bookingData });
    if (res.success) {
      showBookingSuccess(res.data);
    } else {
      showToast('Lỗi đặt phòng', res.message, 'error');
      btn.disabled = false; btn.textContent = '✅ Xác nhận đặt phòng';
    }
  } catch {
    showToast('Lỗi kết nối', 'Không thể kết nối server', 'error');
    btn.disabled = false; btn.textContent = '✅ Xác nhận đặt phòng';
  }
}

// Màn hình thành công sau khi đặt phòng xong
function showBookingSuccess(booking) {
  const slotLabel = booking.bookingType === 'daily' ? 'Cả ngày' : booking.timeSlot;
  document.getElementById('booking-step-content').innerHTML = `
    <div class="confirmation-box">
      <div class="confirm-icon">🎉</div>
      <h3 style="font-size:1.4rem;margin-bottom:0.5rem">Đặt phòng thành công!</h3>
      <p style="color:var(--gray);margin-bottom:0.5rem">Mã đặt phòng của bạn:</p>
      <div class="booking-id">${booking.id}</div>
      <div class="confirm-details">
        <div class="confirm-row"><span>Không gian</span><span>${booking.spaceName}</span></div>
        <div class="confirm-row"><span>Ngày</span><span>${formatDate(booking.date)}</span></div>
        <div class="confirm-row"><span>Giờ</span><span>${slotLabel}</span></div>
        <div class="confirm-row">
          <span>Tổng tiền</span>
          <span style="color:var(--brand);font-weight:700">${formatVND(booking.totalPrice)}</span>
        </div>
      </div>
      <p style="font-size:0.82rem;color:var(--gray);margin:1rem 0">
        📧 Chi tiết đã được gửi đến <strong>${booking.email}</strong>
      </p>
      <div style="display:flex;gap:0.75rem;justify-content:center;flex-wrap:wrap">
        <button class="btn btn-primary"
                onclick="closeBookingModal();window.location.href='my-bookings.html'">
          Xem lịch đặt →
        </button>
        <button class="btn btn-ghost" onclick="closeBookingModal()">Đóng</button>
      </div>
    </div>`;
  document.getElementById('steps-bar').style.display = 'none';
}

// ================================================================
// [8] LỊCH ĐẶT PHÒNG — Trang my-bookings.html
//     Hiển thị danh sách booking theo email người dùng
//     Cho phép hủy booking
// ================================================================
async function loadMyBookings() {
  const container = document.getElementById('my-bookings-list');
  if (!container) return;

  const user = auth.getUser();
  if (!user) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">🔐</div>
        <h3>Vui lòng đăng nhập</h3>
        <p>Bạn cần đăng nhập để xem lịch đặt phòng</p>
        <button class="btn btn-primary" style="margin-top:1rem"
                onclick="openAuthModal('login')">Đăng nhập</button>
      </div>`;
    return;
  }

  container.innerHTML = '<div class="page-loader"><div class="loader"></div></div>';
  try {
    const res = await api.getBookings(user.email);
    if (res.success && res.data.length > 0) {
      document.getElementById('booking-count').textContent = res.data.length + ' lần đặt phòng';
      container.innerHTML = res.data.map(b => renderBookingCard(b)).join('');
    } else {
      container.innerHTML = `
        <div class="empty-state">
          <div class="icon">📅</div>
          <h3>Chưa có lịch đặt phòng</h3>
          <p>Khám phá và đặt không gian làm việc ngay!</p>
          <a href="index.html" class="btn btn-primary"
             style="margin-top:1rem;display:inline-flex">Tìm không gian</a>
        </div>`;
    }
  } catch {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">⚠️</div>
        <h3>Lỗi kết nối server</h3>
      </div>`;
  }
}

// Tạo HTML cho một thẻ booking trong trang my-bookings
function renderBookingCard(b) {
  const slotLabel     = b.bookingType === 'daily' ? 'Cả ngày' : b.timeSlot;
  const statusLabels  = { confirmed: 'Đã xác nhận', cancelled: 'Đã hủy', pending: 'Chờ xử lý' };
  const ended = isBookingEnded(b);
  const canReview = b.status === 'confirmed' && ended && !b.review;
  const reviewSummary = b.review
    ? `<div class="booking-review-summary">⭐ ${b.review.rating}/5${b.review.comment ? `<span>${escapeHtml(b.review.comment)}</span>` : ''}</div>`
    : canReview
      ? `<button class="btn btn-primary btn-sm" onclick='openReviewModal(${JSON.stringify(b).replace(/'/g, '&#039;')})'>Đánh giá</button>`
      : '';

  return `
  <div class="booking-card" id="card-${b.id}">
    <div class="booking-card-img">
      <img src="${b.spaceImage || 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=200&q=60'}"
           alt="${b.spaceName}"
           onerror="this.src='https://images.unsplash.com/photo-1497366216548-37526070297c?w=200&q=60'">
    </div>
    <div class="booking-card-body">
      <h4>${b.spaceName}</h4>
      <div style="font-size:0.82rem;color:var(--gray)">📍 ${b.spaceLocation || ''}</div>
      <div class="booking-card-meta">
        <div class="meta-item">📅 ${formatDate(b.date)}</div>
        <div class="meta-item">⏰ ${slotLabel}</div>
        <div class="meta-item">👥 ${b.numPeople} người</div>
      </div>
      <div style="margin-top:0.5rem;display:flex;align-items:center;gap:0.75rem">
        <span class="status-badge status-${b.status}">
          ${statusLabels[b.status] || b.status}
        </span>
        <span style="font-size:0.82rem;font-family:monospace;color:var(--gray)">${b.id}</span>
      </div>
    </div>
    <div class="booking-card-actions">
      <div style="font-family:'Outfit',sans-serif;font-size:1.1rem;
                  font-weight:700;color:var(--brand);text-align:center">
        ${formatVND(b.totalPrice)}
      </div>
      <div class="booking-action-row">
        ${b.status === 'confirmed' && !ended
          ? `<button class="btn btn-ghost btn-sm" onclick="cancelMyBooking('${b.id}')">Hủy đặt</button>`
          : ''}
        ${reviewSummary}
      </div>
    </div>
  </div>`;
}

function getBookingEndDateClient(booking) {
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

function isBookingEnded(booking) {
  return new Date() >= getBookingEndDateClient(booking);
}

let reviewBookingId = null;

function openReviewModal(booking) {
  reviewBookingId = booking.id;
  document.getElementById('review-modal-body').innerHTML = `
    <div style="margin-bottom:1rem">
      <strong>${booking.roomName || booking.spaceName}</strong>
      <div style="font-size:0.84rem;color:var(--gray);margin-top:0.25rem">
        ${formatDate(booking.date)} · ${booking.bookingType === 'daily' ? 'Cả ngày' : booking.timeSlot}
      </div>
    </div>
    <form onsubmit="submitReviewForm(event)">
      <div class="form-group">
        <label>Số sao <span>*</span></label>
        <div class="rating-picker" id="review-rating-picker">
          ${[1, 2, 3, 4, 5].map(n => `
            <button type="button" class="rating-star" data-rating="${n}" onclick="setReviewRating(${n})">★</button>
          `).join('')}
        </div>
        <input type="hidden" id="review-rating" value="5">
      </div>
      <div class="form-group">
        <label>Ý kiến đánh giá</label>
        <textarea class="form-control" id="review-comment" rows="4"
                  placeholder="Bạn có thể chia sẻ trải nghiệm của mình..."></textarea>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:0.5rem">
        <button type="button" class="btn btn-ghost" onclick="closeReviewModal()">Để sau</button>
        <button type="submit" class="btn btn-primary">Gửi đánh giá</button>
      </div>
    </form>
  `;
  document.getElementById('review-modal').classList.add('open');
  setReviewRating(5);
}

function setReviewRating(value) {
  document.getElementById('review-rating').value = value;
  document.querySelectorAll('.rating-star').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.rating) <= value);
  });
}

function closeReviewModal() {
  document.getElementById('review-modal')?.classList.remove('open');
  reviewBookingId = null;
}

async function submitReviewForm(e) {
  e.preventDefault();
  if (!reviewBookingId) return;

  const user = auth.getUser();
  const rating = document.getElementById('review-rating').value;
  const comment = document.getElementById('review-comment').value.trim();
  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true;
  btn.textContent = 'Đang gửi...';

  const res = await api.submitReview(reviewBookingId, {
    rating,
    comment,
    email: user?.email || ''
  });

  if (res.success) {
    showToast('Cảm ơn bạn!', res.message);
    closeReviewModal();
    loadMyBookings();
  } else {
    showToast('Lỗi', res.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Gửi đánh giá';
  }
}

// Hủy một booking từ trang my-bookings
async function cancelMyBooking(bookingId) {
  if (!confirm('Bạn có chắc muốn hủy đặt phòng này không?')) return;
  const res = await api.cancelBooking(bookingId);
  if (res.success) {
    showToast('Đã hủy', 'Booking đã được hủy thành công');
    loadMyBookings();
  } else {
    showToast('Lỗi', res.message, 'error');
  }
}

// ================================================================
// KHỞI ĐỘNG — Chạy khi trang load xong
// ================================================================
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  if (page === 'home')        { loadSpaces(); initSearch(); }
  if (page === 'my-bookings') { loadMyBookings(); }
});

// ================================================================
// [9] CALENDAR VIEW — XEM LỊCH TRỐNG THEO THÁNG (POPUP/MODAL)
//
//  Luồng hoạt động:
//  1. Người dùng click "📅 Lịch" trên card không gian
//  2. Gọi API lấy toàn bộ bookings của không gian đó
//  3. Tính số slot còn trống mỗi ngày trong tháng
//  4. Hiển thị lưới lịch dạng tháng với màu sắc:
//     🟢 Xanh  = còn nhiều slot (≥ 5 slot trống)
//     🟡 Vàng  = còn ít slot   (1–4 slot trống)
//     🔴 Đỏ    = hết slot      (0 slot trống / đã đặt hết)
//     ⚫ Xám   = ngày quá khứ  (không thể đặt)
//  5. Click vào ngày còn trống → mở modal đặt phòng luôn
// ================================================================

// Tổng số slot có thể đặt trong 1 ngày (dựa trên TIME_SLOTS)
const TOTAL_SLOTS_PER_DAY = TIME_SLOTS.filter(t => t.id !== 'fullday').length + 1;
// (+1 vì "cả ngày" cũng là 1 slot)

// Biến lưu trạng thái calendar
let calendarSpace     = null;  // Không gian đang xem lịch
let calendarBookings  = [];    // Danh sách bookings của không gian đó
let calendarYear      = new Date().getFullYear();
let calendarMonth     = new Date().getMonth(); // 0 = Tháng 1

// ── Mở modal calendar ──
async function openCalendarModal(spaceId) {
  // Lấy thông tin không gian
  const spaceRes = await api.getSpace(spaceId);
  if (!spaceRes.success) { showToast('Lỗi', 'Không tìm thấy không gian', 'error'); return; }
  calendarSpace = normalizeSpace(spaceRes.data);

  // Đặt lại tháng về tháng hiện tại
  const now = new Date();
  calendarYear  = now.getFullYear();
  calendarMonth = now.getMonth();

  // Tải bookings của không gian này
  await loadCalendarBookings(spaceId);

  // Hiển thị modal
  document.getElementById('calendar-modal').classList.add('open');
  renderCalendarModal();
}

// ── Đóng modal calendar ──
function closeCalendarModal() {
  document.getElementById('calendar-modal').classList.remove('open');
  calendarSpace    = null;
  calendarBookings = [];
}

// ── Gọi API lấy bookings của không gian ──
async function loadCalendarBookings(spaceId) {
  try {
    const res = await api.getBookings();
    if (res.success) {
      // Chỉ lấy bookings của không gian này và chưa bị hủy
      calendarBookings = res.data.filter(
        b => b.spaceId === spaceId && b.status !== 'cancelled'
      );
    }
  } catch {
    calendarBookings = [];
  }
}

// ── Tính số slot ĐÃ ĐẶT trong một ngày cụ thể ──
// dateStr: định dạng "YYYY-MM-DD"
function countBookedSlotsOnDate(dateStr) {
  return calendarBookings.filter(b => {
    // Chuẩn hóa ngày về cùng format để so sánh
    const bookDate = new Date(b.date).toISOString().split('T')[0];
    return bookDate === dateStr;
  }).length;
}

// ── Tính số slot CÒN TRỐNG trong một ngày ──
function countFreeSlotsOnDate(dateStr) {
  const space = currentSpace || calendarSpace;
  const roomCapacity = (space?.rooms || []).reduce((sum, room) => {
    return sum + Math.max(0, Number(room.totalRooms ?? room.availableRooms ?? 1));
  }, 0);
  if (roomCapacity <= 0) return 0;

  const booked = countBookedSlotsOnDate(dateStr);
  return Math.max(0, (TOTAL_SLOTS_PER_DAY * roomCapacity) - booked);
}

// ── Xác định màu sắc ô ngày dựa trên số slot còn trống ──
function getDayStatus(freeSlots, isPast) {
  if (isPast)          return 'past';      // Ngày quá khứ
  if (freeSlots === 0) return 'full';      // Hết chỗ
  if (freeSlots <= 3)  return 'limited';   // Còn ít
  return 'available';                       // Còn nhiều
}

// ── Render toàn bộ nội dung modal calendar ──
function renderCalendarModal() {
  if (!calendarSpace) return;

  const MONTHS_VI = [
    'Tháng 1','Tháng 2','Tháng 3','Tháng 4',
    'Tháng 5','Tháng 6','Tháng 7','Tháng 8',
    'Tháng 9','Tháng 10','Tháng 11','Tháng 12'
  ];
  const DAYS_VI = ['CN','T2','T3','T4','T5','T6','T7'];

  const today        = new Date();
  today.setHours(0,0,0,0);
  const firstDay     = new Date(calendarYear, calendarMonth, 1).getDay(); // 0=CN
  const daysInMonth  = new Date(calendarYear, calendarMonth + 1, 0).getDate();

  // ── Tạo lưới ngày ──
  let gridHTML = '';

  // Header tên thứ
  gridHTML += DAYS_VI.map(d =>
    `<div class="cal-day-name">${d}</div>`
  ).join('');

  // Ô trống đầu tháng (offset)
  for (let i = 0; i < firstDay; i++) {
    gridHTML += `<div class="cal-cell cal-empty"></div>`;
  }

  // Các ngày trong tháng
  for (let day = 1; day <= daysInMonth; day++) {
    const date    = new Date(calendarYear, calendarMonth, day);
    date.setHours(0,0,0,0);
    const isPast  = date < today;
    const isToday = date.getTime() === today.getTime();

    // Format ngày về YYYY-MM-DD để so sánh với bookings
    const mm      = String(calendarMonth + 1).padStart(2, '0');
    const dd      = String(day).padStart(2, '0');
    const dateStr = `${calendarYear}-${mm}-${dd}`;

    const freeSlots = countFreeSlotsOnDate(dateStr);
    const status    = getDayStatus(freeSlots, isPast);

    // Có thể click không? (Còn trống + không phải quá khứ)
    const clickable = !isPast && freeSlots > 0;
    const clickFn   = clickable
      ? `onclick="selectCalendarDate('${dateStr}')"`
      : '';

    gridHTML += `
      <div class="cal-cell cal-${status} ${isToday ? 'cal-today' : ''} ${clickable ? 'cal-clickable' : ''}"
           ${clickFn}
           title="${isPast ? 'Ngày đã qua' : freeSlots === 0 ? 'Đã đầy' : 'Click để chọn ngày'}">
        <div class="cal-day-num">${day}</div>
      </div>`;
  }

  // ── Thống kê tháng ──
  let totalFree   = 0;
  let totalBooked = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(calendarYear, calendarMonth, day);
    date.setHours(0,0,0,0);
    if (date >= today) {
      const mm      = String(calendarMonth + 1).padStart(2, '0');
      const dd      = String(day).padStart(2, '0');
      const dateStr = `${calendarYear}-${mm}-${dd}`;
      const free    = countFreeSlotsOnDate(dateStr);
      totalFree   += free;
      totalBooked += (TOTAL_SLOTS_PER_DAY - free);
    }
  }

  // ── Render HTML vào modal ──
  document.getElementById('cal-modal-title').textContent =
    `📅 ${calendarSpace.name}`;

  document.getElementById('cal-modal-body').innerHTML = `

    <!-- Thông tin không gian -->
    <div class="cal-space-info">
      <img src="${calendarSpace.image}" alt="${calendarSpace.name}"
           onerror="this.style.display='none'">
      <div>
        <div style="font-weight:700">${calendarSpace.name}</div>
        <div style="font-size:0.82rem;color:var(--gray)">📍 ${calendarSpace.location}</div>
        <div style="font-size:0.82rem;color:var(--brand);font-weight:600;margin-top:2px">
          ${formatVND(calendarSpace.pricePerHour)}/giờ
          · ${formatVND(calendarSpace.pricePerDay)}/ngày
        </div>
      </div>
    </div>

    <!-- Điều hướng tháng -->
    <div class="cal-nav-bar">
      <button class="cal-nav-btn" onclick="changeCalendarMonth(-1)">‹</button>
      <div class="cal-nav-title">
        <strong>${MONTHS_VI[calendarMonth]} ${calendarYear}</strong>
      </div>
      <button class="cal-nav-btn" onclick="changeCalendarMonth(1)">›</button>
    </div>

    <!-- Lưới lịch tháng -->
    <div class="cal-grid">${gridHTML}</div>

    <!-- Chú thích màu sắc -->
    <div class="cal-legend">
      <div class="cal-legend-item">
        <div class="cal-legend-dot dot-available"></div>
        <span>Còn nhiều</span>
      </div>
      <div class="cal-legend-item">
        <div class="cal-legend-dot dot-limited"></div>
        <span>Còn ít</span>
      </div>
      <div class="cal-legend-item">
        <div class="cal-legend-dot dot-full"></div>
        <span>Đã đầy</span>
      </div>
      <div class="cal-legend-item">
        <div class="cal-legend-dot dot-past"></div>
        <span>Đã qua</span>
      </div>
    </div>

    <!-- Thống kê tháng -->
    <div class="cal-stats">
      <div class="cal-stat-item">
        <div class="cal-stat-num" style="color:var(--success)">${totalFree}</div>
        <div class="cal-stat-label">Lượt còn trống</div>
      </div>
      <div class="cal-stat-divider"></div>
      <div class="cal-stat-item">
        <div class="cal-stat-num" style="color:var(--danger)">${totalBooked}</div>
        <div class="cal-stat-label">Lượt đã đặt</div>
      </div>
      <div class="cal-stat-divider"></div>
      <div class="cal-stat-item">
        <div class="cal-stat-num" style="color:var(--brand)">${calendarBookings.length}</div>
        <div class="cal-stat-label">Lượt đặt tháng này</div>
      </div>
    </div>

    <!-- Nút đặt phòng -->
    <div style="text-align:center;margin-top:1.25rem">
      <button class="btn btn-primary btn-lg"
              onclick="closeCalendarModal();openBookingModal('${calendarSpace.id}')">
        Đặt phòng ngay →
      </button>
    </div>
  `;
}

// ── Chuyển tháng trước / sau ──
function changeCalendarMonth(direction) {
  calendarMonth += direction;
  if (calendarMonth > 11) { calendarMonth = 0;  calendarYear++; }
  if (calendarMonth < 0)  { calendarMonth = 11; calendarYear--; }
  renderCalendarModal();
}

// ── Click vào ngày còn trống → mở đặt phòng với ngày đó điền sẵn ──
function selectCalendarDate(dateStr) {
  closeCalendarModal();
  // Mở booking modal và pre-fill ngày đã chọn
  openBookingModal(calendarSpace.id, dateStr);
}

// ── Override openBookingModal để load booking data cho inline calendar ──
openBookingModal = async function(spaceId, prefilledDate = null) {
  if (!auth.isLoggedIn()) {
    showToast('Cần đăng nhập', 'Vui lòng đăng nhập để đặt phòng', 'info');
    openAuthModal('login');
    return;
  }
  const res = await api.getSpace(spaceId);
  if (!res.success) { showToast('Lỗi', 'Không tìm thấy không gian', 'error'); return; }

  currentSpace = normalizeSpace(res.data);
  bookingStep  = 1;

  // Khởi tạo bookingData với giá trị mặc định từ phòng đầu tiên
  const firstRoom = currentSpace.rooms?.find(r => Number(r.totalRooms) > 0) || currentSpace.rooms?.[0];
  bookingData = {
    _prefilledDate : prefilledDate,
    _calYear       : new Date().getFullYear(),
    _calMonth      : new Date().getMonth(),
    date           : prefilledDate || todayStr(),
    timeSlot       : null,
    roomId         : null,
    roomName       : '',
    pricePerHour   : firstRoom?.pricePerHour || currentSpace.pricePerHour,
    pricePerDay    : firstRoom?.pricePerDay  || currentSpace.pricePerDay,
    numPeople      : 1,
    totalPrice     : 0
  };

  // Load bookings để tính slot còn trống trong inline calendar
  await loadCalendarBookings(spaceId);

  document.getElementById('booking-modal-title').textContent =
    `Đặt phòng: ${currentSpace.name}`;
  document.getElementById('steps-bar').style.display = 'flex';
  document.getElementById('booking-modal').classList.add('open');
  renderBookingStep();
};

// ── Override renderStep1: Tích hợp calendar + chọn giờ + phòng ──
// Thay thế hoàn toàn bước 1 cũ bằng layout 2 cột:
// Trái: mini calendar tháng (kế thừa màu slot từ [9])
// Phải: chọn khung giờ trước, sau đó chọn loại phòng còn trống
renderStep1 = function(el) {
  const today       = todayStr();
  const defaultDate = bookingData._prefilledDate || today;

  // Set giá trị mặc định nếu chưa có
  if (!bookingData._calYear)  bookingData._calYear  = new Date().getFullYear();
  if (!bookingData._calMonth) bookingData._calMonth = new Date().getMonth();
  if (!bookingData.date)      bookingData.date      = defaultDate;
  const rooms  = currentSpace.rooms || [];
  const images = currentSpace.images || [currentSpace.image];

  el.innerHTML = `
    <!-- Gallery ảnh không gian -->
    <div class="space-gallery">
      <img src="${images[0]}" alt="${currentSpace.name}"
           onerror="this.src='https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80'">
      <div class="space-gallery-side">
        <img src="${images[1] || images[0]}" alt=""
             onerror="this.src='https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=800&q=80'">
        <img src="${images[2] || images[0]}" alt=""
             onerror="this.src='https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800&q=80'">
      </div>
    </div>

    <!-- Tên + địa chỉ không gian -->
    <div style="margin-bottom:1rem;padding-bottom:1rem;border-bottom:1px solid var(--border)">
      <div style="font-weight:700;font-size:1.05rem">${currentSpace.name}</div>
      <div style="font-size:0.82rem;color:var(--gray)">
        📍 ${currentSpace.location}
        &nbsp;·&nbsp; ⭐ ${currentSpace.rating} (${currentSpace.reviews} đánh giá)
      </div>
    </div>

    <!-- Layout 2 cột -->
    <div class="booking-layout">

      <!-- CỘT TRÁI: Mini Calendar -->
      <div class="booking-cal-panel">
        <div class="section-mini-label">📅 Chọn ngày</div>
        <div class="cal-nav-bar">
          <button class="cal-nav-btn" onclick="bookingCalPrev()">‹</button>
          <strong id="booking-cal-month-label" style="font-size:0.9rem"></strong>
          <button class="cal-nav-btn" onclick="bookingCalNext()">›</button>
        </div>
        <div class="cal-grid" id="booking-cal-grid"></div>
        <div style="display:flex;gap:0.6rem;flex-wrap:wrap;margin-top:0.5rem">
          <div style="display:flex;align-items:center;gap:4px;font-size:0.68rem;color:var(--gray)">
            <div style="width:10px;height:10px;border-radius:2px;background:#dcfce7;border:1px solid #86efac"></div>Còn nhiều
          </div>
          <div style="display:flex;align-items:center;gap:4px;font-size:0.68rem;color:var(--gray)">
            <div style="width:10px;height:10px;border-radius:2px;background:#fef9c3;border:1px solid #fde68a"></div>Còn ít
          </div>
          <div style="display:flex;align-items:center;gap:4px;font-size:0.68rem;color:var(--gray)">
            <div style="width:10px;height:10px;border-radius:2px;background:#fee2e2;border:1px solid #fca5a5"></div>Đầy
          </div>
        </div>
      </div>

      <!-- CỘT PHẢI: Chọn giờ + phòng -->
      <div class="booking-options-panel">

        <!-- Chọn khung giờ -->
        <div>
          <div class="section-mini-label">⏰ Chọn khung giờ</div>
          <div class="timeslot-grid" id="timeslot-grid">
            ${renderTimeslotButtons()}
          </div>
        </div>

        <!-- Chọn loại phòng -->
        <div>
          <div class="section-mini-label">🏢 Chọn loại phòng</div>
          <div class="room-options" id="room-options">
            ${renderRoomOptions()}
          </div>
        </div>

        <!-- Preview giá -->
        <div id="price-preview-inline"></div>
      </div>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:1.5rem;
                padding-top:1rem;border-top:1px solid var(--border)">
      <div style="font-size:0.82rem;color:var(--gray)">
        ${bookingData.date
          ? `✅ Đã chọn: <strong>${formatDate(bookingData.date)}</strong>`
          : '⬅️ Hãy chọn ngày trên lịch'}
      </div>
      <button class="btn btn-primary" onclick="goToStep2()"
              ${!bookingData.date || !bookingData.timeSlot || !bookingData.roomId ? 'disabled style="opacity:0.5;cursor:not-allowed"' : ''}>
        Tiếp theo →
      </button>
    </div>`;

  // Khởi tạo calendar trong booking
  renderBookingInlineCalendar();
  updateBookingPricePreview();
};

// ── Render mini calendar bên trong booking modal ──
function renderBookingInlineCalendar() {
  const MONTHS_VI = ['Tháng 1','Tháng 2','Tháng 3','Tháng 4','Tháng 5','Tháng 6',
                     'Tháng 7','Tháng 8','Tháng 9','Tháng 10','Tháng 11','Tháng 12'];
  const DAYS_VI   = ['CN','T2','T3','T4','T5','T6','T7'];

  const year  = bookingData._calYear;
  const month = bookingData._calMonth;
  const today = new Date(); today.setHours(0,0,0,0);

  const firstDay    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const label = document.getElementById('booking-cal-month-label');
  const grid  = document.getElementById('booking-cal-grid');
  if (!label || !grid) return;

  label.textContent = `${MONTHS_VI[month]} ${year}`;

  let html = DAYS_VI.map(d => `<div class="cal-day-name">${d}</div>`).join('');

  for (let i = 0; i < firstDay; i++) html += `<div class="cal-cell cal-empty"></div>`;

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day); date.setHours(0,0,0,0);
    const isPast  = date < today;
    const isToday = date.getTime() === today.getTime();

    const mm      = String(month + 1).padStart(2, '0');
    const dd      = String(day).padStart(2, '0');
    const dateStr = `${year}-${mm}-${dd}`;

    const freeSlots  = countFreeSlotsOnDate(dateStr);
    const status     = getDayStatus(freeSlots, isPast);
    const isSelected = bookingData.date === dateStr;
    const clickable  = !isPast && freeSlots > 0;

    // Ngày hôm nay luôn hiện và có thể chọn
    const canClick = !isPast && (freeSlots > 0 || isToday);

    html += `
      <div class="cal-cell cal-${isSelected ? 'selected' : status}
                  ${isToday && !isSelected ? 'cal-today' : ''}
                  ${canClick ? 'cal-clickable' : ''}"
           ${canClick ? `onclick="selectBookingDate('${dateStr}')"` : ''}
           title="${isPast ? 'Ngày đã qua' : freeSlots === 0 ? 'Đã đầy' : 'Click để chọn ngày'}">
        <div class="cal-day-num">${day}</div>
      </div>`;
  }

  grid.innerHTML = html;
}

// ── Chọn ngày từ inline calendar ──
function selectBookingDate(dateStr) {
  bookingData.date      = dateStr;
  bookingData.timeSlot  = null; // reset giờ khi đổi ngày
  bookingData.roomId    = null;
  bookingData.roomName  = '';
  renderBookingInlineCalendar();

  // Cập nhật label ngày đã chọn
  const label = document.querySelector('#booking-step-content > div:last-child > div');
  if (label) label.innerHTML = `✅ Đã chọn: <strong>${formatDate(dateStr)}</strong>`;

  // Unlock nút Tiếp theo nếu đã có cả ngày + giờ
  refreshNextBtn();

  // Render lại timeslots cho ngày mới
  const grid = document.getElementById('timeslot-grid');
  if (grid) grid.innerHTML = renderTimeslotButtons();
  const rooms = document.getElementById('room-options');
  if (rooms) rooms.innerHTML = renderRoomOptions();
  updateBookingPricePreview();
}

// ── Điều hướng tháng trong booking calendar ──
function bookingCalPrev() {
  bookingData._calMonth--;
  if (bookingData._calMonth < 0) { bookingData._calMonth = 11; bookingData._calYear--; }
  renderBookingInlineCalendar();
}
function bookingCalNext() {
  bookingData._calMonth++;
  if (bookingData._calMonth > 11) { bookingData._calMonth = 0; bookingData._calYear++; }
  renderBookingInlineCalendar();
}

// ── Render các nút khung giờ ──
function bookingSlotsOverlap(a, b) {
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

function getSelectedRoom() {
  return (currentSpace?.rooms || []).find(r => r.id === bookingData.roomId) || null;
}

function countBookedRoomsForSlot(roomId, slotId) {
  if (!bookingData.date || !roomId || !slotId) return 0;

  return calendarBookings.filter(b =>
    b.date === bookingData.date &&
    (b.roomId || currentSpace?.rooms?.[0]?.id || 'default') === roomId &&
    b.status !== 'cancelled' &&
    bookingSlotsOverlap(b.timeSlot, slotId)
  ).length;
}

function getRemainingRoomsForSlot(room, slotId = bookingData.timeSlot) {
  const totalRooms = Number(room?.totalRooms ?? room?.availableRooms ?? 1);
  if (!slotId) return totalRooms;
  return Math.max(0, totalRooms - countBookedRoomsForSlot(room.id, slotId));
}

function getTotalRemainingRoomsForSlot(slotId) {
  return (currentSpace?.rooms || []).reduce((sum, room) => {
    return sum + getRemainingRoomsForSlot(room, slotId);
  }, 0);
}

function renderRoomOptions() {
  const rooms = currentSpace?.rooms || [];

  if (!bookingData.timeSlot) {
    return `<div style="font-size:0.8rem;color:var(--gray);text-align:center;padding:0.75rem;border:1px dashed var(--border);border-radius:8px">
      Chọn khung giờ trước để xem phòng còn trống
    </div>`;
  }

  return rooms.map(r => {
    const remainingRooms = getRemainingRoomsForSlot(r);
    const isUnavailable = remainingRooms <= 0;
    const roomRating = Number(r.rating || 0).toFixed(1);
    const roomRatingCount = Number(r.ratingCount || 0);
    return `
      <label class="room-option ${bookingData.roomId === r.id ? 'selected' : ''} ${isUnavailable ? 'disabled' : ''}">
        <input type="radio" name="room" value="${r.id}"
               ${bookingData.roomId === r.id ? 'checked' : ''} ${isUnavailable ? 'disabled' : ''}
               onchange="selectRoom('${r.id}')">
        <img class="room-option-img" src="${r.image || currentSpace.image}" alt="${r.name}"
             onerror="this.src='${currentSpace.image}'">
        <div class="room-option-info">
          <div class="room-option-name">
            ${r.type === 'room' ? '🚪' : '💺'} ${r.name}
          </div>
          <div class="room-option-cap">👥 Tối đa ${r.capacity} người · Còn ${remainingRooms} phòng trong khung giờ này</div>
          <button type="button" class="room-detail-link"
                  onclick="event.preventDefault();event.stopPropagation();openRoomDetailModal('${r.id}')">
            Xem thông tin chi tiết
          </button>
        </div>
        <div class="room-option-side">
          <div class="room-rating-badge">⭐ ${roomRating} (${roomRatingCount})</div>
          <div class="room-option-price">${formatVND(r.pricePerHour)}/giờ</div>
        </div>
      </label>`;
  }).join('');
}

function getRoomReviews(room) {
  if (Array.isArray(room.reviews) && room.reviews.length) {
    return room.reviews
      .slice()
      .reverse()
      .map(review => `${review.rating}/5 - ${review.comment || 'Khách hàng đã đánh giá phòng này.'}`);
  }
  if (Array.isArray(room.guestReviews) && room.guestReviews.length) return room.guestReviews;
  return [
    'Phòng sạch, yên tĩnh và phù hợp để tập trung làm việc.',
    'Trang thiết bị đầy đủ, đặt phòng nhanh và nhân viên hỗ trợ tốt.',
    'Không gian thoải mái, ánh sáng tốt, rất đáng quay lại.'
  ];
}

function openRoomDetailModal(roomId) {
  const room = (currentSpace?.rooms || []).find(r => r.id === roomId);
  if (!room) return;

  const images = (Array.isArray(room.images) && room.images.length ? room.images : [room.image || currentSpace.image]).slice(0, 4);
  const reviews = getRoomReviews(room);
  const remaining = bookingData.timeSlot ? getRemainingRoomsForSlot(room) : Number(room.totalRooms ?? room.availableRooms ?? 1);
  const rating = Number(room.rating || 0).toFixed(1);
  const ratingCount = Number(room.ratingCount || 0);

  document.getElementById('room-detail-title').textContent = room.name;
  document.getElementById('room-detail-body').innerHTML = `
    <div class="room-detail-gallery">
      ${images.map((img, index) => `
        <img class="${index === 0 ? 'primary' : ''}" src="${img}" alt="${room.name}"
             onerror="this.src='${currentSpace.image}'">
      `).join('')}
    </div>
    <div class="room-detail-info-grid">
      <div>
        <div class="section-mini-label">Thông tin phòng</div>
        <h4>${room.name} <span class="room-rating-inline">⭐ ${rating} (${ratingCount})</span></h4>
        <p>${room.experience || 'Không gian được bố trí gọn gàng, phù hợp làm việc tập trung, họp nhóm hoặc trao đổi nhanh với khách hàng.'}</p>
      </div>
      <div class="room-price-panel">
        <div class="price-row"><span>Giá theo giờ</span><strong>${formatVND(room.pricePerHour)}</strong></div>
        <div class="price-row"><span>Giá cả ngày</span><strong>${formatVND(room.pricePerDay)}</strong></div>
        <div class="price-row"><span>Sức chứa</span><strong>${room.capacity} người</strong></div>
        <div class="price-row"><span>Còn trống</span><strong>${remaining} phòng</strong></div>
      </div>
    </div>
    <div class="room-review-panel">
      <div class="section-mini-label">Đánh giá khách hàng cũ</div>
      ${reviews.map(review => `<div class="room-review-item">⭐ ${escapeHtml(review)}</div>`).join('')}
    </div>
  `;
  document.getElementById('room-detail-modal').classList.add('open');
}

function closeRoomDetailModal() {
  document.getElementById('room-detail-modal')?.classList.remove('open');
}

function renderTimeslotButtons() {
  return TIME_SLOTS.map(t => {
    const isBooked = bookingData.date && getTotalRemainingRoomsForSlot(t.id) <= 0;
    const isSelected = bookingData.timeSlot === t.id;
    const cls = isBooked ? 'booked' : isSelected ? 'selected' : '';

    return `<button type="button"
              class="timeslot-btn ${cls}"
              ${isBooked ? 'disabled' : ''}
              onclick="selectBookingTime('${t.id}')">
              ${t.label}
            </button>`;
  }).join('');
}

// ── Chọn khung giờ ──
function selectBookingTime(slotId) {
  bookingData.timeSlot = slotId;
  bookingData.roomId = null;
  bookingData.roomName = '';
  const grid = document.getElementById('timeslot-grid');
  if (grid) grid.innerHTML = renderTimeslotButtons();
  const rooms = document.getElementById('room-options');
  if (rooms) rooms.innerHTML = renderRoomOptions();
  updateBookingPricePreview();
  refreshNextBtn();
}

// ── Chọn loại phòng ──
function selectRoom(roomId) {
  const selectedRoom = (currentSpace.rooms || []).find(r => r.id === roomId);
  if (!bookingData.timeSlot) {
    showToast('Chọn khung giờ', 'Vui lòng chọn khung giờ trước khi chọn phòng', 'warning');
    return;
  }
  if (getRemainingRoomsForSlot(selectedRoom) <= 0) {
    showToast('Hết phòng', 'Loại phòng này đã hết trong khung giờ đã chọn', 'warning');
    return;
  }

  bookingData.roomId       = roomId;
  bookingData.roomName     = selectedRoom.name;
  bookingData.roomImage    = selectedRoom.image || currentSpace.image;
  bookingData.roomCapacity = selectedRoom.capacity;
  bookingData.pricePerHour = selectedRoom.pricePerHour;
  bookingData.pricePerDay  = selectedRoom.pricePerDay;

  document.querySelectorAll('.room-option').forEach(el => {
    el.classList.toggle('selected', el.querySelector('input').value === roomId);
  });
  updateBookingPricePreview();
  refreshNextBtn();
}

// ── Cập nhật preview giá ──
function updateBookingPricePreview() {
  const el = document.getElementById('price-preview-inline');
  if (!el) return;

  if (!bookingData.timeSlot) {
    el.innerHTML = `<div style="font-size:0.8rem;color:var(--gray);text-align:center;padding:0.5rem">
      Chọn ngày và khung giờ để xem phòng còn trống
    </div>`;
    return;
  }

  if (!bookingData.roomId) {
    el.innerHTML = `<div style="font-size:0.8rem;color:var(--gray);text-align:center;padding:0.5rem">
      Chọn loại phòng để xem giá
    </div>`;
    return;
  }

  const slot      = TIME_SLOTS.find(t => t.id === bookingData.timeSlot);
  const ph        = bookingData.pricePerHour || currentSpace.pricePerHour;
  const pd        = bookingData.pricePerDay  || currentSpace.pricePerDay;
  const room      = getSelectedRoom();
  const remaining = getRemainingRoomsForSlot(room);
  let total = 0, desc = '';

  if (bookingData.timeSlot === 'fullday') {
    total = pd; desc = 'Cả ngày (8:00 - 17:00)';
  } else {
    total = ph * (slot?.hours || 0);
    desc  = `${slot?.hours || 0} giờ × ${formatVND(ph)}`;
  }
  bookingData.totalPrice = total;

  el.innerHTML = `
    <div class="room-detail-card">
      <img src="${bookingData.roomImage || currentSpace.image}" alt="${bookingData.roomName}"
           onerror="this.src='${currentSpace.image}'">
      <div>
        <div class="room-detail-title">${bookingData.roomName || 'Bàn cá nhân'}</div>
        <div class="room-detail-meta">Tối đa ${bookingData.roomCapacity || room?.capacity || 1} người · Còn ${remaining} phòng trong khung giờ này</div>
      </div>
    </div>
    <div class="price-box">
      <div class="price-row"><span style="color:var(--gray)">Phòng</span><span>${bookingData.roomName || 'Bàn cá nhân'}</span></div>
      <div class="price-row"><span style="color:var(--gray)">Dịch vụ</span><span>${desc}</span></div>
      <div class="price-row total"><span>Tổng cộng</span><span>${formatVND(total)}</span></div>
    </div>`;
}

// ── Unlock / lock nút "Tiếp theo" ──
function refreshNextBtn() {
  const btn = document.querySelector('#booking-step-content .btn-primary');
  if (!btn) return;
  const ready = !!(bookingData.date && bookingData.timeSlot && bookingData.roomId);
  btn.disabled      = !ready;
  btn.style.opacity = ready ? '1' : '0.5';
  btn.style.cursor  = ready ? 'pointer' : 'not-allowed';
}