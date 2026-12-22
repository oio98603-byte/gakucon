const STORAGE_KEY = "gakukon-html-site-v1";
const ADMIN_AUTH_KEY = "gakukon-admin-logged-in";
const USE_DB_ADMIN = false; // false: localStorage / true: MySQL(PHP)

const ADMIN_DEMO = {
  email: "admin@example.com",
  password: "admin123"
};

function $(id) {
  return document.getElementById(id);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function categoryName(category) {
  if (category === "web") return "webデザイン";
  if (category === "illustration") return "イラスト制作";
  return category || "その他";
}

function loadLocalData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) {
      return {
        jobs: [],
        students: [],
        companies: [],
        submissions: [],
        notifications: [],
        companyDeletionNotices: [],
        loginLogs: [],
        reports: [],
        inquiries: []
      };
    }
    return {
      ...saved,
      jobs: Array.isArray(saved.jobs) ? saved.jobs : [],
      students: Array.isArray(saved.students) ? saved.students : [],
      companies: Array.isArray(saved.companies) ? saved.companies : [],
      submissions: Array.isArray(saved.submissions) ? saved.submissions : [],
      notifications: Array.isArray(saved.notifications) ? saved.notifications : [],
      companyDeletionNotices: Array.isArray(saved.companyDeletionNotices) ? saved.companyDeletionNotices : [],
      loginLogs: Array.isArray(saved.loginLogs) ? saved.loginLogs : [],
      reports: Array.isArray(saved.reports) ? saved.reports : [],
      inquiries: Array.isArray(saved.inquiries) ? saved.inquiries : []
    };
  } catch {
    return {
      jobs: [],
      students: [],
      companies: [],
      submissions: [],
      notifications: [],
      companyDeletionNotices: [],
      loginLogs: [],
      reports: [],
      inquiries: []
    };
  }
}

function saveLocalData(dataObj) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dataObj));
}

function isAdminLoggedIn() {
  return sessionStorage.getItem(ADMIN_AUTH_KEY) === "true";
}

function setAdminLoggedIn(flag) {
  if (flag) {
    sessionStorage.setItem(ADMIN_AUTH_KEY, "true");
  } else {
    sessionStorage.removeItem(ADMIN_AUTH_KEY);
  }
}

function requireAdminAuth() {
  if (!isAdminLoggedIn()) {
    location.href = "admin-login.html";
    return false;
  }
  return true;
}

// --- 案件取得・削除（理由を投稿者へ送信） ---
async function fetchAdminJobs() {
  if (!USE_DB_ADMIN) return loadLocalData().jobs;
  const res = await fetch("admin_jobs.php");
  const json = await res.json();
  return Array.isArray(json.jobs) ? json.jobs : [];
}

async function deleteAdminJobWithReason(job, reason) {
  if (!USE_DB_ADMIN) {
    const d = loadLocalData();
    d.jobs = d.jobs.filter(j => String(j.id) !== String(job.id));
    d.pending = Array.isArray(d.pending) ? d.pending.filter(id => String(id) !== String(job.id)) : [];

    if (!Array.isArray(d.notifications)) {
      d.notifications = [];
    }
    if (!Array.isArray(d.companyDeletionNotices)) {
      d.companyDeletionNotices = [];
    }

    const today = new Date().toISOString().slice(0, 10);
    const noticeText = `【管理者通知】投稿案件「${job.title || ""}」（${job.company || ""}）が削除されました。理由：${reason}`;

    d.notifications.unshift({
      text: noticeText,
      date: today,
      targetCompany: job.company || "",
      reason: reason
    });

    d.companyDeletionNotices.unshift({
      id: `del-notice-${Date.now()}`,
      jobId: job.id,
      jobTitle: job.title || "",
      company: job.company || "",
      reason: reason,
      sentAt: today
    });

    saveLocalData(d);
    return { success: true };
  }

  const res = await fetch("admin_jobs.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "delete",
      id: job.id,
      title: job.title || "",
      company: job.company || "",
      reason: reason
    })
  });
  return await res.json();
}

// --- アナリティクスデータ取得 ---
async function fetchAdminAnalyticsData() {
  if (!USE_DB_ADMIN) {
    const d = loadLocalData();
    const totalUsers = (d.students.length || 0) + (d.companies.length || 0);
    const totalJobReward = d.jobs.reduce((sum, j) => sum + Number(j.reward || 0), 0);
    const siteRevenueTotal = Math.floor(totalJobReward * 0.1);
    const monthRevenue = Math.floor(siteRevenueTotal * 0.35);

    const months = ["5月", "6月", "7月", "8月", "9月", "10月"];
    const revenueMonthly = [
      Math.floor(siteRevenueTotal * 0.1),
      Math.floor(siteRevenueTotal * 0.15),
      Math.floor(siteRevenueTotal * 0.2),
      Math.floor(siteRevenueTotal * 0.12),
      Math.floor(siteRevenueTotal * 0.18),
      monthRevenue
    ];
    const usersMonthly = [
      Math.max(1, totalUsers - 5),
      Math.max(2, totalUsers - 4),
      Math.max(3, totalUsers - 3),
      Math.max(4, totalUsers - 2),
      Math.max(5, totalUsers - 1),
      totalUsers
    ];

    return {
      yearRevenue: siteRevenueTotal,
      monthRevenue: monthRevenue,
      totalUsers: totalUsers,
      labels: months,
      revenueData: revenueMonthly,
      usersData: usersMonthly
    };
  }

  try {
    const res = await fetch("admin_analytics.php");
    return await res.json();
  } catch {
    return { yearRevenue: 0, monthRevenue: 0, totalUsers: 0, labels: [], revenueData: [], usersData: [] };
  }
}

// --- 最終ログイン履歴の取得 ---
async function fetchLoginHistory() {
  if (!USE_DB_ADMIN) {
    const d = loadLocalData();
    if (Array.isArray(d.loginLogs) && d.loginLogs.length > 0) {
      return d.loginLogs;
    }

    const list = [];
    (d.students || []).forEach((s, idx) => {
      list.push({
        roleLabel: "学生",
        name: s.name || `学生${idx + 1}`,
        email: s.email || "未登録",
        lastLoginAt: s.lastLoginAt || "記録なし",
        status: s.status || "正常"
      });
    });

    (d.companies || []).forEach((c, idx) => {
      list.push({
        roleLabel: "企業",
        name: c.name || `企業${idx + 1}`,
        email: c.email || "未登録",
        lastLoginAt: c.lastLoginAt || "記録なし",
        status: c.status || "正常"
      });
    });

    return list;
  }

  try {
    const res = await fetch("admin_login_history.php");
    const json = await res.json();
    return Array.isArray(json.logs) ? json.logs : [];
  } catch {
    return [];
  }
}

// --- 通報データの取得・対応済み更新 ---
async function fetchAdminReports() {
  if (!USE_DB_ADMIN) {
    const d = loadLocalData();
    return Array.isArray(d.reports) ? d.reports : [];
  }

  try {
    const res = await fetch("admin_reports.php");
    const json = await res.json();
    return Array.isArray(json.reports) ? json.reports : [];
  } catch {
    return [];
  }
}

async function resolveAdminReport(reportId) {
  if (!USE_DB_ADMIN) {
    const d = loadLocalData();
    d.reports = (Array.isArray(d.reports) ? d.reports : []).map(r =>
      String(r.id) === String(reportId) ? { ...r, status: "対応済み" } : r
    );
    saveLocalData(d);
    return { success: true };
  }

  const res = await fetch("admin_reports.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "resolve", id: reportId })
  });
  return await res.json();
}

// --- お問い合わせデータの取得 ---
async function fetchAdminInquiries() {
  if (!USE_DB_ADMIN) {
    const d = loadLocalData();
    return Array.isArray(d.inquiries) ? d.inquiries : [];
  }

  try {
    const res = await fetch("admin_inquiries.php");
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json.inquiries) ? json.inquiries : [];
  } catch {
    return [];
  }
}

// --- Canvas グラフ描画 ---
function drawBarChart(canvasId, labels, dataValues, color = "#c71919") {
  const canvas = $(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  if (!dataValues || dataValues.length === 0) return;

  const padding = 35;
  const chartW = w - padding * 2;
  const chartH = h - padding * 2;
  const maxVal = Math.max(...dataValues, 1) * 1.2;

  ctx.strokeStyle = "#eee";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padding + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(w - padding, y);
    ctx.stroke();
  }

  const barWidth = (chartW / dataValues.length) * 0.5;
  const step = chartW / dataValues.length;

  dataValues.forEach((val, i) => {
    const barH = (val / maxVal) * chartH;
    const x = padding + i * step + step / 2 - barWidth / 2;
    const y = padding + chartH - barH;

    ctx.fillStyle = color;
    ctx.fillRect(x, y, barWidth, barH);

    ctx.fillStyle = "#666";
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(labels[i] || "", x + barWidth / 2, h - 10);
  });
}

function drawLineChart(canvasId, labels, dataValues, color = "#222") {
  const canvas = $(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  if (!dataValues || dataValues.length === 0) return;

  const padding = 35;
  const chartW = w - padding * 2;
  const chartH = h - padding * 2;
  const maxVal = Math.max(...dataValues, 1) * 1.2;
  const step = chartW / (dataValues.length - 1 || 1);

  ctx.strokeStyle = "#eee";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padding + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(w - padding, y);
    ctx.stroke();
  }

  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();

  const points = [];
  dataValues.forEach((val, i) => {
    const x = padding + i * step;
    const y = padding + chartH - (val / maxVal) * chartH;
    points.push({ x, y });
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  points.forEach((pt, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#666";
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(labels[i] || "", pt.x, h - 10);
  });
}

// --- 管理者ログイン画面 ---
function setupAdminLogin() {
  const form = $("adminLoginForm");
  if (!form) return;

  form.addEventListener("submit", e => {
    e.preventDefault();
    const email = $("adminEmail").value.trim();
    const password = $("adminPassword").value;
    const errorEl = $("adminLoginError");

    if (email === ADMIN_DEMO.email && password === ADMIN_DEMO.password) {
      errorEl?.classList.add("hidden");
      setAdminLoggedIn(true);
      location.href = "admin.html";
    } else {
      errorEl?.classList.remove("hidden");
    }
  });
}

// --- モーダル制御 ---
function openJobDetailModal(job) {
  const modal = $("jobDetailModal");
  if (!modal || !job) return;

  if ($("detailModalCategory")) $("detailModalCategory").textContent = categoryName(job.category);
  if ($("detailModalTitle")) $("detailModalTitle").textContent = job.title || "案件名なし";
  if ($("detailModalCompany")) $("detailModalCompany").textContent = `投稿者（企業）：${job.company || "未設定"}`;
  if ($("detailModalReward")) $("detailModalReward").textContent = `¥${Number(job.reward || 0).toLocaleString()}`;
  if ($("detailModalDeadline")) $("detailModalDeadline").textContent = job.deadline || "未設定";
  if ($("detailModalId")) $("detailModalId").textContent = String(job.id ?? "-");
  if ($("detailModalDescription")) {
    $("detailModalDescription").textContent = job.detail || "詳細説明はありません。";
  }

  modal.classList.remove("hidden");
}

function closeJobDetailModal() {
  $("jobDetailModal")?.classList.add("hidden");
}

// --- 管理ダッシュボードメイン ---
function setupAdminDashboard() {
  if (!requireAdminAuth()) return;

  let currentTab = "jobs";
  let currentJobsCache = [];
  let pendingDeleteJob = null;

  const listEl = $("adminList");
  const extraEl = $("adminExtraList");
  const analyticsEl = $("adminAnalytics");
  const searchEl = $("adminSearch");
  const searchAreaEl = document.querySelector(".search-area");
  const headingEl = $("adminHeading");
  const subHeadingEl = $("adminSubHeading");

  $("adminLogout")?.addEventListener("click", () => {
    setAdminLoggedIn(false);
    location.href = "admin-login.html";
  });

  $("closeDetailModal")?.addEventListener("click", closeJobDetailModal);
  $("jobDetailModal")?.addEventListener("click", e => {
    if (e.target === $("jobDetailModal")) closeJobDetailModal();
  });

  function openDeleteReasonModal(job) {
    pendingDeleteJob = job;
    const modal = $("deleteReasonModal");
    const infoEl = $("deleteTargetInfo");
    const inputEl = $("deleteReasonInput");
    const errorEl = $("deleteReasonError");

    if (infoEl) {
      infoEl.textContent = `対象案件：「${job.title || ""}」（投稿者：${job.company || "不明"}）`;
    }
    if (inputEl) inputEl.value = "";
    if (errorEl) {
      errorEl.textContent = "";
      errorEl.classList.add("hidden");
    }
    modal?.classList.remove("hidden");
    inputEl?.focus();
  }

  function closeDeleteReasonModal() {
    pendingDeleteJob = null;
    $("deleteReasonModal")?.classList.add("hidden");
  }

  $("cancelDeleteModal")?.addEventListener("click", closeDeleteReasonModal);
  $("deleteReasonModal")?.addEventListener("click", e => {
    if (e.target === $("deleteReasonModal")) closeDeleteReasonModal();
  });

  $("deleteReasonForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    if (!pendingDeleteJob) return;

    const reasonInput = $("deleteReasonInput");
    const errorEl = $("deleteReasonError");
    const reason = (reasonInput?.value || "").trim();

    if (!reason) {
      if (errorEl) {
        errorEl.textContent = "削除理由を入力してください。";
        errorEl.classList.remove("hidden");
      }
      return;
    }

    const result = await deleteAdminJobWithReason(pendingDeleteJob, reason);
    if (result && result.success) {
      const targetCompany = pendingDeleteJob.company || "投稿者";
      closeDeleteReasonModal();
      alert(`案件を削除し、削除理由を「${targetCompany}」へ送信しました。`);
      renderJobs(searchEl?.value || "");
    } else {
      if (errorEl) {
        errorEl.textContent = result?.message || "削除または理由送信に失敗しました。";
        errorEl.classList.remove("hidden");
      }
    }
  });

  async function renderJobs(keyword = "") {
    if (headingEl) headingEl.textContent = "案件一覧・削除";
    if (subHeadingEl) {
      subHeadingEl.textContent = `データソース：${USE_DB_ADMIN ? "MySQL (admin_jobs.php)" : "localStorage"} ｜ 詳細確認と理由付き削除が可能`;
    }

    let jobs = await fetchAdminJobs();
    currentJobsCache = jobs;

    const q = keyword.trim().toLowerCase();
    if (q) {
      jobs = jobs.filter(j =>
        `${j.title || ""} ${j.company || ""} ${j.category || ""} ${j.detail || ""}`.toLowerCase().includes(q)
      );
    }

    if (!listEl) return;
    if (!jobs.length) {
      listEl.innerHTML = `<div class="empty">表示できる案件がありません。</div>`;
      return;
    }

    listEl.innerHTML = jobs.map(job => `
      <article class="job-card" style="cursor: default;">
        <span class="tag">${escapeHtml(categoryName(job.category))}</span>
        <h3>${escapeHtml(job.title || "")}</h3>
        <div class="job-company">${escapeHtml(job.company || "")}</div>
        <div class="reward">¥${Number(job.reward || 0).toLocaleString()}</div>
        <div class="deadline">募集終了：${escapeHtml(job.deadline || "未設定")}</div>
        <div class="card-actions" style="flex-wrap: wrap;">
          <button type="button" class="detail-button" data-view-job="${escapeHtml(job.id)}">詳細を見る</button>
          <button type="button" class="delete-button" data-del-job="${escapeHtml(job.id)}" style="background-color: #c71919; color: #fff; border: none; padding: 9px 14px; border-radius: 8px;">削除する</button>
        </div>
      </article>
    `).join("");

    listEl.querySelectorAll("[data-view-job]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.viewJob;
        const targetJob = currentJobsCache.find(j => String(j.id) === String(id));
        openJobDetailModal(targetJob);
      });
    });

    listEl.querySelectorAll("[data-del-job]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.delJob;
        const targetJob = currentJobsCache.find(j => String(j.id) === String(id));
        if (!targetJob) return;
        openDeleteReasonModal(targetJob);
      });
    });
  }

  async function renderAnalytics() {
    if (headingEl) headingEl.textContent = "売上・アナリティクス";
    if (subHeadingEl) subHeadingEl.textContent = `データソース：${USE_DB_ADMIN ? "MySQL (admin_analytics.php)" : "localStorage"}`;

    const data = await fetchAdminAnalyticsData();

    if ($("anaYearRevenue")) $("anaYearRevenue").textContent = `¥${Number(data.yearRevenue || 0).toLocaleString()}`;
    if ($("anaMonthRevenue")) $("anaMonthRevenue").textContent = `¥${Number(data.monthRevenue || 0).toLocaleString()}`;
    if ($("anaTotalUsers")) $("anaTotalUsers").textContent = `${Number(data.totalUsers || 0).toLocaleString()} 人`;

    drawBarChart("revenueChart", data.labels || [], data.revenueData || [], "#c71919");
    drawLineChart("usersChart", data.labels || [], data.usersData || [], "#222222");
  }

  async function renderLoginHistory(keyword = "") {
    if (headingEl) headingEl.textContent = "最終ログイン履歴";
    if (subHeadingEl) {
      subHeadingEl.textContent = `データソース：${USE_DB_ADMIN ? "MySQL (admin_login_history.php)" : "localStorage"} ｜ トラブル時の確認用`;
    }

    let logs = await fetchLoginHistory();
    const q = keyword.trim().toLowerCase();
    if (q) {
      logs = logs.filter(item =>
        `${item.roleLabel || ""} ${item.name || ""} ${item.email || ""} ${item.lastLoginAt || ""} ${item.status || ""}`
          .toLowerCase()
          .includes(q)
      );
    }

    if (!extraEl) return;
    if (!logs.length) {
      extraEl.innerHTML = `<div class="empty">表示できるログイン履歴がありません。</div>`;
      return;
    }

    extraEl.innerHTML = logs.map(item => `
      <article class="job-card" style="cursor: default;">
        <span class="tag">${escapeHtml(item.roleLabel || "ユーザー")}</span>
        <h3>${escapeHtml(item.name || "名称未設定")}</h3>
        <div class="job-company">${escapeHtml(item.email || "")}</div>
        <div class="deadline">最終ログイン：${escapeHtml(item.lastLoginAt || "記録なし")}</div>
        <div class="deadline">状態：${escapeHtml(item.status || "正常")}</div>
      </article>
    `).join("");
  }

  async function renderReports(keyword = "") {
    if (headingEl) headingEl.textContent = "通報管理";
    if (subHeadingEl) {
      subHeadingEl.textContent = `データソース：${USE_DB_ADMIN ? "MySQL (admin_reports.php)" : "localStorage"} ｜ ユーザーからの通報確認`;
    }

    let reports = await fetchAdminReports();
    const q = keyword.trim().toLowerCase();
    if (q) {
      reports = reports.filter(r =>
        `${r.target || ""} ${r.reason || ""} ${r.reporter || ""} ${r.status || ""}`
          .toLowerCase()
          .includes(q)
      );
    }

    if (!extraEl) return;
    if (!reports.length) {
      extraEl.innerHTML = `<div class="empty">現在通報はありません</div>`;
      return;
    }

    extraEl.innerHTML = reports.map(r => `
      <article class="job-card" style="cursor: default;">
        <span class="tag">${escapeHtml(r.status || "未対応")}</span>
        <h3>通報対象：${escapeHtml(r.target || "対象不明")}</h3>
        <div class="job-company">通報者：${escapeHtml(r.reporter || "匿名")} ／ 日時：${escapeHtml(r.createdAt || "-")}</div>
        <p class="detail-description" style="margin: 10px 0;">理由：${escapeHtml(r.reason || "")}</p>
        <div class="card-actions">
          ${
            (r.status || "未対応") !== "対応済み"
              ? `<button type="button" class="detail-button" data-resolve-report="${escapeHtml(r.id)}">対応済みにする</button>`
              : `<span class="muted">対応完了</span>`
          }
        </div>
      </article>
    `).join("");

    extraEl.querySelectorAll("[data-resolve-report]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.resolveReport;
        const res = await resolveAdminReport(id);
        if (res && res.success) {
          renderReports(searchEl?.value || "");
        }
      });
    });
  }

  async function renderInquiries(keyword = "") {
    if (headingEl) headingEl.textContent = "お問い合わせ";
    if (subHeadingEl) {
      subHeadingEl.textContent = `データソース：${USE_DB_ADMIN ? "MySQL (admin_inquiries.php)" : "localStorage"} ｜ ユーザーからのお問い合わせ確認`;
    }

    let inquiries = await fetchAdminInquiries();
    const q = keyword.trim().toLowerCase();
    if (q) {
      inquiries = inquiries.filter(item =>
        `${item.id || ""} ${item.sender_role || ""} ${senderRoleLabel(item.sender_role)} ${item.sender_name || ""} ${item.category || ""} ${inquiryCategoryName(item.category)} ${item.email || ""} ${item.message || ""} ${item.status || ""}`
          .toLowerCase()
          .includes(q)
      );
    }

    if (!extraEl) return;
    if (!inquiries.length) {
      extraEl.innerHTML = `<div class="empty">現在お問い合わせはありません</div>`;
      return;
    }

    extraEl.innerHTML = inquiries.map(item => `
      <article class="job-card" style="cursor: default;">
        <span class="tag">${escapeHtml(item.status || "未対応")}</span>
        <h3>受付番号 #${escapeHtml(formatInquiryId(item.id))}<br>${escapeHtml(inquiryCategoryName(item.category))}</h3>
        <div class="job-company">
          送信者：${escapeHtml(item.sender_name || "未設定")}（${escapeHtml(senderRoleLabel(item.sender_role))}） <br> メール：${escapeHtml(item.email || "-")}
        </div>
        <div class="deadline">日時：${escapeHtml(item.created_at || "-")}</div>
        <p class="detail-description" style="margin: 10px 0; white-space: pre-wrap;">${escapeHtml(item.message || "")}</p>
      </article>
    `).join("");
  }

  function refreshCurrentTab() {
    const q = searchEl?.value || "";

    if (currentTab === "analytics") {
      listEl?.classList.add("hidden");
      extraEl?.classList.add("hidden");
      analyticsEl?.classList.remove("hidden");
      if (searchAreaEl) searchAreaEl.style.visibility = "hidden";
      renderAnalytics();
    } else if (currentTab === "login-history") {
      listEl?.classList.add("hidden");
      analyticsEl?.classList.add("hidden");
      extraEl?.classList.remove("hidden");
      if (searchAreaEl) searchAreaEl.style.visibility = "visible";
      renderLoginHistory(q);
    } else if (currentTab === "reports") {
      listEl?.classList.add("hidden");
      analyticsEl?.classList.add("hidden");
      extraEl?.classList.remove("hidden");
      if (searchAreaEl) searchAreaEl.style.visibility = "visible";
      renderReports(q);
    } else if (currentTab === "inquiries") {
      listEl?.classList.add("hidden");
      analyticsEl?.classList.add("hidden");
      extraEl?.classList.remove("hidden");
      if (searchAreaEl) searchAreaEl.style.visibility = "visible";
      renderInquiries(q);
    } else {
      extraEl?.classList.add("hidden");
      analyticsEl?.classList.add("hidden");
      listEl?.classList.remove("hidden");
      if (searchAreaEl) searchAreaEl.style.visibility = "visible";
      renderJobs(q);
    }
  }

  document.querySelectorAll("[data-admin-tab]").forEach(tabBtn => {
    tabBtn.addEventListener("click", () => {
      document.querySelectorAll("[data-admin-tab]").forEach(b => b.classList.remove("active"));
      tabBtn.classList.add("active");
      currentTab = tabBtn.dataset.adminTab;
      refreshCurrentTab();
    });
  });

  searchEl?.addEventListener("input", refreshCurrentTab);
  refreshCurrentTab();
}

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  if (page === "admin-login") setupAdminLogin();
  if (page === "admin") setupAdminDashboard();
});

//usageを日本語表示にする
function inquiryCategoryName(category) {
  const map = {
    usage: "使い方・仕様に関する質問",
    bug: "不具合・表示エラーの報告",
    report: "規約違反・トラブルの通報",
    account: "認証・アカウントについて",
    payment: "報酬・決済・手数料について"
  };
  return map[category] || category || "お問い合わせ";
}

function senderRoleLabel(role) {
  if (role === "student") return "学生";
  if (role === "company") return "企業";
  return role || "未設定";
}

document.querySelectorAll('[data-admin-link]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.adminLink;
    if (target) {
      window.location.href = target;
    }
  });
});

function getNextInquiryNumber(inquiries = []) {
  if (!Array.isArray(inquiries)) return 1;
  const maxNum = inquiries.reduce((max, item) => {
    const raw = String(item?.id ?? "").trim();
    const num = Number(raw.replace(/^inq-/, ""));
    if (/^\d+$/.test(raw) || (raw.startsWith("inq-") && Number.isFinite(num))) {
      if (Number.isFinite(num) && num < 1e12) {
        return Math.max(max, num);
      }
    }
    return max;
  }, 0);
  return maxNum + 1;
}

function formatInquiryId(id) {
  const raw = String(id ?? "").trim();
  if (!raw) return "-";
  if (/^\d+$/.test(raw)) return raw;
  const stripped = raw.replace(/^inq-/, "");
  if (/^\d+$/.test(stripped)) return stripped;
  return raw;
}