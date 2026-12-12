// ============================================================
// KẾT NỐI FIREBASE FIRESTORE (IHSND - UMP)
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyA8DJHQBsak8zgEgyD0VYGTYzIVfsoUS60",
  authDomain: "ihsndweb.firebaseapp.com",
  projectId: "ihsndweb",
  storageBucket: "ihsndweb.firebasestorage.app",
  messagingSenderId: "1071733740150",
  appId: "1:1071733740150:web:d39a4064562702816d4557",
  measurementId: "G-V47T2YQTWB"
};

// ================= 1. CẤU HÌNH FIREBASE =================
// ⚠️ DÁN LẠI ĐOẠN firebaseConfig CỦA BẠN VÀO ĐÂY:
const firebaseConfig = {
  apiKey: "DAN_API_KEY_CUA_BAN_VAO_DAY",
  authDomain: "DAN_AUTH_DOMAIN_CUA_BAN_VAO_DAY",
  projectId: "DAN_PROJECT_ID_CUA_BAN_VAO_DAY",
  storageBucket: "DAN_STORAGE_BUCKET_CUA_BAN_VAO_DAY",
  messagingSenderId: "DAN_SENDER_ID_CUA_BAN_VAO_DAY",
  appId: "DAN_APP_ID_CUA_BAN_VAO_DAY"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const db = firebase.firestore();

// ================= 2. FAVICON TỰ ĐỘNG =================
(function setFavicon() {
  const link = document.querySelector("link[rel~='icon']") || document.createElement("link");
  link.rel = "icon";
  link.type = "image/png";
  link.href = "favicon.png";
  document.head.appendChild(link);
})();

// ================= 3. QUẢN LÝ PHIÊN ĐĂNG NHẬP =================
const SESSION_KEY = "ihsnd_current_user";

function getSessionUser() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setSessionUser(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = "index.html";
}

// ================= 4. GIAO DIỆN HEADER & FOOTER =================
function renderLayout(user) {
  const headerEl = document.getElementById("appHeader");
  if (headerEl && user) {
    const roleLabel = (user.role || "member").toUpperCase();
    headerEl.className = "app-header";
    headerEl.innerHTML = `
      <div class="header-left" onclick="window.location.href='menu.html'" style="cursor:pointer;">
        <img src="logo.png" alt="IHSND Logo" class="header-logo" onerror="this.style.display='none'" />
        <span class="header-title">TRUNG TÂM PHÁT TRIỂN MẠNG LƯỚI SINH VIÊN QUỐC TẾ</span>
      </div>
      <div class="header-right">
        <span class="user-badge">${user.fullName || user.username} (${roleLabel})</span>
        <button class="logout-btn" onclick="logout()" title="Đăng xuất">Đăng xuất</button>
      </div>
    `;
  }

  const footerEl = document.getElementById("appFooter");
  if (footerEl) {
    footerEl.className = "app-footer";
    footerEl.innerHTML = `
      <p>© 2026 TRUNG TÂM PHÁT TRIỂN MẠNG LƯỚI SINH VIÊN QUỐC TẾ</p>
      <p>ĐẠI HỌC Y DƯỢC THÀNH PHỐ HỒ CHÍ MINH</p>
    `;
  }
}

// ================= 5. XÁC THỰC & PHÂN QUYỀN =================
async function requireAuth(moduleName = null) {
  const session = getSessionUser();
  if (!session || !session.username) {
    window.location.href = "index.html";
    return null;
  }

  let currentUser = session;

  // Lấy dữ liệu mới nhất từ Firestore (trừ tài khoản khách)
  if (session.role !== "guest") {
    try {
      const doc = await db.collection("users").doc(session.username.toLowerCase()).get();
      if (doc.exists) {
        currentUser = doc.data();
        setSessionUser(currentUser);
      }
    } catch (err) {
      console.error("Không thể tải thông tin người dùng từ Firestore:", err);
    }
  }

  // Kiểm tra quyền truy cập phân hệ
  if (moduleName && currentUser.role !== "admin") {
    const perms = currentUser.permissions || [];
    if (!perms.includes(moduleName)) {
      alert("Tài khoản của bạn không có quyền truy cập mục này!");
      window.location.href = "menu.html";
      return null;
    }
  }

  renderLayout(currentUser);
  return currentUser;
}

// ================= 6. THAO TÁC DỮ LIỆU THÀNH VIÊN =================
async function getUsers() {
  const snap = await db.collection("users").get();
  return snap.docs
    .map((d) => d.data())
    .sort((a, b) => String(a.username || "").localeCompare(String(b.username || "")));
}

async function saveUser(userObj) {
  const uname = String(userObj.username).trim().toLowerCase();
  const payload = { ...userObj, username: uname };
  await db.collection("users").doc(uname).set(payload, { merge: true });

  // Nếu đang sửa chính tài khoản đang đăng nhập thì cập nhật lại session
  const session = getSessionUser();
  if (session && session.username.toLowerCase() === uname) {
    setSessionUser(payload);
  }
}

// ================= 7. XUẤT EXCEL MẪU & ĐỒNG BỘ THÀNH VIÊN =================
function downloadExcelTemplate() {
  const sample = [
    {
      username: "21120001",
      password: "123456",
      role: "member",
      fullName: "Nguyễn Văn A",
      className: "Y2022A",
      faculty: "Y",
      mssv: "21120001",
      dob: "2004-05-15",
      status: "Đang hoạt động",
      phone: "0901234567",
      email: "nguyenvana@ump.edu.vn",
      quote: "Kết nối để vươn xa",
      permissions: "member, activities, programs, info-station, milestones, contact"
    }
  ];
  const ws = XLSX.utils.json_to_sheet(sample);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Members");
  XLSX.writeFile(wb, "Mau_Thanh_Vien_IHSND.xlsx");
}

function importUsersFromExcel(file, callback) {
  const reader = new FileReader();
  reader.onload = async function (evt) {
    try {
      const data = new Uint8Array(evt.target.result);
      const wb = XLSX.read(data, { type: "array" });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
      if (!rows.length) {
        alert("File Excel trống!");
        return;
      }

      const batch = db.batch();
      let count = 0;

      rows.forEach((row) => {
        if (!row.username) return;
        const uname = String(row.username).trim().toLowerCase();

        // Nhận diện linh hoạt tên cột trạng thái trong Excel
        const rawStatus =
          row.status ??
          row.Status ??
          row.memberStatus ??
          row.joinDate ??
          row.joindate ??
          row["Trạng thái"] ??
          row["Trạng thái thành viên"] ??
          "";
        const statusStr = String(rawStatus).trim();

        const perms = row.permissions
          ? String(row.permissions).split(",").map((s) => s.trim()).filter(Boolean)
          : ["member", "activities", "programs", "info-station", "milestones", "contact"];

        const userObj = {
          username: uname,
          password: row.password ? String(row.password).trim() : "123456",
          role: row.role ? String(row.role).trim().toLowerCase() : "member",
          fullName: row.fullName ? String(row.fullName).trim() : "",
          className: row.className ? String(row.className).trim() : "",
          faculty: row.faculty ? String(row.faculty).trim() : "",
          mssv: row.mssv ? String(row.mssv).trim() : uname,
          dob: row.dob ? String(row.dob).trim() : "",
          phone: row.phone ? String(row.phone).trim() : "",
          email: row.email ? String(row.email).trim() : "",
          quote: row.quote ? String(row.quote).trim() : "",
          permissions: perms
        };

        if (statusStr) {
          userObj.memberStatus = statusStr;
          userObj.joinDate = statusStr;
        }

        batch.set(db.collection("users").doc(uname), userObj, { merge: true });
        count++;
      });

      await batch.commit();
      alert(`Đã đồng bộ thành công ${count} tài khoản từ Excel!`);
      if (callback) callback();
    } catch (err) {
      alert("Lỗi đọc file Excel: " + err.message);
      console.error(err);
    }
  };
  reader.readAsArrayBuffer(file);
}

// Tự động gắn Favicon cho toàn bộ các trang
(function setFavicon() {
  const link = document.querySelector("link[rel~='icon']") || document.createElement("link");
  link.rel = "icon";
  link.type = "image/png";
  link.href = "favicon.png";
  document.head.appendChild(link);
})();
