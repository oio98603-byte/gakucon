const STORAGE_KEY = "gakukon-html-site-v1";
const SAVED_LOGIN_KEY = "gakukon-saved-logins-v1";
const USE_DB_JOBS = false;                  // 案件一覧・投稿・削除をMySQL連携 false: localStorage true: DB
const USE_DB_APPLICATIONS = false;          // 応募・応募履歴・応募状況をMySQL連携 false: localStorage true: DB
const USE_DB_SUBMISSIONS = false;           // 制作物提出・確認・報酬確定をMySQL連携 false: localStorage true: DB
const USE_DB_AUTH = false;                  // ログイン・新規登録をMySQL(login.php / register.php)連携 false: localStorage true: DB
const USE_DB_NOTIFICATIONS = false;         // 通知一覧・通知追加をMySQL(notifications.php)連携 false: localStorage true: DB
const USE_DB_INQUIRIES = false;             // お問い合わせをMySQL(contact.php)へ保存 false: 画面デモ動作
const ENFORCE_COMPANY_VERIFICATION = false; // 企業認証・案件投稿時の認証チェックを必須にするか true: 必須 false: 緩和（デモ/テスト向け）
const STRICT_CORPORATE_NUMBER_CHECK = false;// 法人番号の13桁チェックデジット検証を厳格適用するか true: 厳格 false: 存在しない番号も許可
const USE_DB_REPORTS = false; // 通報送信をMySQL(report.php)へ保存 false: 画面デモ動作 true: DB
const PLATFORM_FEE_RATE = 0.10;             // 本部手数料率（例: 0.10 = 10%、後で0.15などに変更可能）
const API_TIMEOUT_MS = 7000;                // API通信タイムアウト（ミリ秒）

// ========================================
// 学コン本部 振込先案内設定（銀行振込ベース）
// ========================================
const HEADQUARTERS_BANK_INFO = {
  bankName: "〇〇銀行",
  branchName: "〇〇支店",
  accountType: "普通",
  accountNumber: "0000000",
  accountHolder: "ガクコンホンブ（カ）",
  transferFeeNote: "※振込手数料の負担ルールに従って本部口座へお振込みください（デモ用の仮口座情報です）。"
};

const DEFAULT_DATA = {
  role: null,

  student: {
    email: "student@example.com",
    name: "山田 太郎",
    school: "長野ICT専門学校",
    dept: "ICT科",
    studentId: "2501001",
    studentCardImage: "",
    skills: "Webデザイン / HTML / CSS / JavaScript",
    pr: "コミュニケーション力を活かして、使いやすいWebサイト制作に取り組みます。",
    isStudentVerified: true,
    verificationMethod: "デモアカウント認証済み",
    payoutAccount: {
      bankName: "長野銀行",
      branchName: "坂城支店",
      accountType: "普通",
      accountNumber: "1234567",
      accountHolder: "ヤマダ タロウ"
    }
  },

  company: {
    email: "company@example.com",
    name: "株式会社ネファ",
    corporateNumber: "1000012010001",
    website: "https://example.co.jp",
    address: "長野県長野市",
    industry: "IT・Web",
    description: "学生と企業を制作物でつなぐ企業です。",
    contact: "担当：田中",
    isCompanyVerified: true,
    verificationMethod: "デモ企業アカウント認証済み"
  },

  students: [
    {
      email: "student@example.com",
      password: "demo123",
      name: "山田 太郎",
      school: "長野ICT専門学校",
      dept: "ICT科",
      studentId: "2501001",
      studentCardImage: "",
      isStudentVerified: true,
      verificationMethod: "デモアカウント認証済み"
    }
  ],

  companies: [
    {
      email: "company@example.com",
      password: "demo123",
      name: "株式会社ネファ",
      corporateNumber: "1000012010001",
      website: "https://example.co.jp",
      address: "長野県長野市",
      contactName: "田中",
      isCompanyVerified: true,
      verificationMethod: "デモ企業アカウント認証済み"
    }
  ],

  jobs: [
    {
      id: "job-001",
      category: "web",
      title: "企業ホームページのデザイン制作",
      company: "株式会社ネファ",
      reward: 50000,
      deadline: "2027-01-10",
      deliveryDeadline: "2027-01-24",
      detail: "企業ホームページのトップページを学生目線でデザインしてください。HTML・CSSの知識がある学生を歓迎します。"
    },
    {
      id: "job-002",
      category: "illustration",
      title: "SNS用キャラクターイラスト制作",
      company: "株式会社クリエイト",
      reward: 15000,
      deadline: "2027-01-15",
      deliveryDeadline: "2027-01-25",
      detail: "SNS投稿に使用するキャラクターイラストを3点制作してください。"
    },
    {
      id: "job-003",
      category: "web",
      title: "採用ページのデザイン案",
      company: "株式会社ネクスト",
      reward: 30000,
      deadline: "2027-01-20",
      deliveryDeadline: "2027-02-05",
      detail: "学生目線を活かした採用ページのデザイン案を募集します。"
    }
  ],

  pending: [],

  applications: [],

  notifications: [
    {
      id: "ntf-init-1",
      targetRole: "all",
      targetName: "",
      text: "新しい案件が公開されました。",
      date: "2026-10-08"
    },
    {
      id: "ntf-init-2",
      targetRole: "student",
      targetName: "",
      text: "プロフィールを登録すると企業にPRできます。",
      date: "2026-10-08"
    }
  ],

  submissions: []
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

async function fetchWithTimeout(url, options = {}, timeoutMs = API_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function getFeePercentLabel(rate = PLATFORM_FEE_RATE) {
  const pct = Math.round(Number(rate || 0) * 1000) / 10;
  return `${pct}%`;
}

function calculatePaymentBreakdown(rewardAmount, rate = PLATFORM_FEE_RATE) {
  const reward = Math.max(0, Number(rewardAmount || 0));
  const fee = Math.round(reward * Number(rate || 0));
  const companyTotal = reward + fee;
  return {
    reward,
    fee,
    companyTotal,
    studentPayout: reward
  };
}

function normalizeJobDates(job) {
  const applyDl = String(job.deadline || "").slice(0, 10);
  const deliveryDl = String(job.deliveryDeadline || job.delivery_deadline || applyDl).slice(0, 10);
  return {
    ...job,
    deadline: applyDl,
    deliveryDeadline: deliveryDl
  };
}

function normalizeRole(role) {
  return role === "student" || role === "company" ? role : null;
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    if (!saved) return clone(DEFAULT_DATA);

    const initial = clone(DEFAULT_DATA);
    const students = Array.isArray(saved.students) ? [...saved.students] : initial.students;
    const companies = Array.isArray(saved.companies) ? [...saved.companies] : initial.companies;

    if (saved.accountStudent && !students.some(a => a.email === saved.accountStudent.email)) {
      students.push(saved.accountStudent);
    }
    if (saved.accountCompany && !companies.some(a => a.email === saved.accountCompany.email)) {
      companies.push(saved.accountCompany);
    }

    const rawJobs = Array.isArray(saved.jobs) ? saved.jobs : initial.jobs;

    return {
      ...initial,
      ...saved,
      role: normalizeRole(saved.role),
      student: {
        ...initial.student,
        ...(saved.student || {}),
        payoutAccount: {
          ...initial.student.payoutAccount,
          ...((saved.student && saved.student.payoutAccount) || {})
        }
      },
      company: { ...initial.company, ...(saved.company || {}) },
      students,
      companies,
      jobs: rawJobs.map(normalizeJobDates),
      pending: Array.isArray(saved.pending) ? saved.pending : [],
      applications: Array.isArray(saved.applications) ? saved.applications : [],
      notifications: Array.isArray(saved.notifications) ? saved.notifications : initial.notifications,
      submissions: Array.isArray(saved.submissions) ? saved.submissions : initial.submissions,
      reports: Array.isArray(saved.reports) ? saved.reports : [],
      inquiries: Array.isArray(saved.inquiries) ? saved.inquiries : [],
      loginLogs: Array.isArray(saved.loginLogs) ? saved.loginLogs : []
    };
  } catch {
    return clone(DEFAULT_DATA);
  }
}

let data = loadData();

function saveData() {
  try {
    data.role = normalizeRole(data.role);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("データ保存に失敗しました:", err);
    alert("ブラウザの保存容量上限に達したため保存できませんでした。画像サイズを小さくしてお試しください。");
  }
}

function $(id) {
  return document.getElementById(id);
}

function applyRoleTheme() {
  const page = document.body.dataset.page || "";
  const fixedStudentPages = ["student", "pending", "student-applications", "submit-work"];
  const fixedCompanyPages = ["company", "applicants", "submissions", "post-job", "revision-request"];
  const fixedAdminPages = ["admin-payout"];

  const params = new URLSearchParams(location.search);
  const queryRole = params.get("role");
  const referrer = document.referrer || "";

  let role = data.role;
  if (!role && (queryRole === "student" || queryRole === "company")) {
    role = queryRole;
  }
  if (!role && referrer.includes("company")) {
    role = "company";
  }
  if (!role && referrer.includes("student")) {
    role = "student";
  }

  document.body.classList.remove("student-theme", "company-theme", "admin-theme");
  if (fixedAdminPages.includes(page)) {
    document.body.classList.add("admin-theme");
  } else if (fixedStudentPages.includes(page)) {
    document.body.classList.add("student-theme");
  } else if (fixedCompanyPages.includes(page)) {
    document.body.classList.add("company-theme");
  } else if (role === "company") {
    document.body.classList.add("company-theme");
  } else if (role === "student") {
    document.body.classList.add("student-theme");
  }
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

function isSafeUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isSafeImageSrc(src) {
  if (!src) return false;
  if (src.startsWith("data:image/")) {
    return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(src);
  }
  if (isSafeUrl(src)) return true;
  return /^uploads\/(submissions|student-cards)\/[a-zA-Z0-9._-]+$/.test(src);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("画像の読み込みに失敗しました。"));
    reader.readAsDataURL(file);
  });
}

function hasPayoutAccountRegistered(studentObj) {
  const acc = studentObj?.payoutAccount;
  if (!acc) return false;
  return Boolean(
    String(acc.bankName || "").trim() &&
    String(acc.branchName || "").trim() &&
    String(acc.accountNumber || "").trim() &&
    String(acc.accountHolder || "").trim()
  );
}

// ========================================
// 通知ヘルパー（追加・取得・クリア）
// ========================================
async function addNotification({ targetRole = "all", targetName = "", text = "" }) {
  const cleanText = String(text || "").trim();
  if (!cleanText) return;

  const today = new Date().toISOString().slice(0, 10);
  const item = {
    id: `ntf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    targetRole,
    targetName,
    text: cleanText,
    date: today
  };

  if (!Array.isArray(data.notifications)) {
    data.notifications = [];
  }
  data.notifications.unshift(item);
  saveData();

  if (USE_DB_NOTIFICATIONS) {
    try {
      await fetchWithTimeout("notifications.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          targetRole,
          targetName,
          text: cleanText,
          date: today
        })
      }, 4000);
    } catch (err) {
      console.error("DB通知登録エラー:", err);
    }
  }
}

async function fetchNotificationsList() {
  const role = data.role || "all";
  const name = role === "student" ? (data.student?.name || "") : (data.company?.name || "");

  if (USE_DB_NOTIFICATIONS) {
    try {
      const params = new URLSearchParams({ role, name });
      const res = await fetchWithTimeout(`notifications.php?${params.toString()}`, {}, 4000);
      const list = await res.json();
      if (Array.isArray(list)) return list;
    } catch (err) {
      console.error("DB通知取得エラーのためローカル通知を表示します:", err);
    }
  }

  const list = Array.isArray(data.notifications) ? data.notifications : [];
  return list.filter(n => {
    const tRole = n.targetRole || (n.targetCompany ? "company" : "all");
    const tName = n.targetName || n.targetCompany || "";
    const roleOk = tRole === "all" || tRole === role;
    const nameOk = !tName || tName === name;
    return roleOk && nameOk;
  });
}

// ========================================
// 学生判定ロジック（学校メール / 学籍情報＋学生証提示）
// ========================================
function isStudentEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  return /\.(ac\.jp|ed\.jp|edu)$/i.test(normalized);
}

function evaluateStudentVerification({ email, school, dept, studentId, studentCardImage, confirmed }) {
  const byEmail = isStudentEmail(email);
  const hasBasicInfo = Boolean(
    String(school || "").trim() &&
    String(dept || "").trim() &&
    String(studentId || "").trim()
  );
  const hasCard = isSafeImageSrc(studentCardImage);
  const hasFullCardInfo = Boolean(hasBasicInfo && hasCard && confirmed);

  if (byEmail && hasFullCardInfo) {
    return {
      isVerified: true,
      method: "学校ドメインメール＋学籍情報＋学生証提示"
    };
  }
  if (hasFullCardInfo) {
    return {
      isVerified: true,
      method: "学校名・学科・学籍番号＋学生証提示"
    };
  }
  if (byEmail) {
    return {
      isVerified: true,
      method: "学校ドメインメール認証（.ac.jp / .ed.jp 等）"
    };
  }
  if (hasBasicInfo && confirmed && !hasCard) {
    return {
      isVerified: false,
      method: "学生証画像の提示が未完了です（学生証画像をアップロードしてください）"
    };
  }
  return {
    isVerified: false,
    method: "未確認（学校メール、または学校名・学科・学籍番号＋学生証の提示が必要）"
  };
}

function renderStudentVerifyBadge(studentObj) {
  const verified = Boolean(studentObj?.isStudentVerified);
  const method = escapeHtml(studentObj?.verificationMethod || (verified ? "確認済み" : "未確認"));
  if (verified) {
    return `<span class="verify-badge verified" title="${method}">🎓 学生認証済み</span>`;
  }
  return `<span class="verify-badge unverified" title="${method}">⚠ 学生未確認</span>`;
}

// ========================================
// 企業実在判定ロジック（切替対応・デモ/テスト緩和対応）
// ========================================
function isDemoCompanyAccount(email, companyName = "") {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const normalizedName = String(companyName || "").trim();
  return normalizedEmail === "company@example.com" || normalizedName === "株式会社ネファ";
}

function isValidCorporateNumber(corpNum, { email = "", companyName = "" } = {}) {
  const digits = String(corpNum || "").trim();
  if (!digits) {
    return !STRICT_CORPORATE_NUMBER_CHECK || isDemoCompanyAccount(email, companyName);
  }
  if (!/^\d{13}$/.test(digits)) {
    return !STRICT_CORPORATE_NUMBER_CHECK;
  }
  if (!STRICT_CORPORATE_NUMBER_CHECK) {
    return true;
  }

  const checkDigit = Number(digits[0]);
  if (checkDigit === 0) return false;

  let sum = 0;
  for (let i = 1; i <= 12; i++) {
    const p = Number(digits[13 - i]);
    const q = i % 2 === 1 ? 1 : 2;
    sum += p * q;
  }

  const expected = 9 - (sum % 9);
  return checkDigit === expected;
}

function isCorporateDomainEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  const domain = normalized.split("@")[1] || "";
  if (!domain) return false;

  const freeDomains = [
    "gmail.com",
    "yahoo.co.jp",
    "yahoo.com",
    "hotmail.com",
    "outlook.jp",
    "outlook.com",
    "icloud.com",
    "me.com",
    "nifty.com",
    "biglobe.ne.jp",
    "ocn.ne.jp"
  ];
  return !freeDomains.includes(domain);
}

function evaluateCompanyVerification({ email, companyName, corporateNumber, website, address, confirmed }) {
  const isDemo = isDemoCompanyAccount(email, companyName);
  const validCorpNum = isValidCorporateNumber(corporateNumber, { email, companyName });
  const hasName = Boolean(String(companyName || "").trim());
  const hasAddress = Boolean(String(address || "").trim());
  const trimmedSite = String(website || "").trim();
  const hasWebsite = trimmedSite ? isSafeUrl(trimmedSite) : false;
  const isCorpMail = isCorporateDomainEmail(email);

  if (!ENFORCE_COMPANY_VERIFICATION) {
    return {
      isVerified: true,
      method: isDemo
        ? "デモ企業アカウント（検証緩和モード）"
        : (STRICT_CORPORATE_NUMBER_CHECK ? "企業情報確認（検証緩和モード）" : "企業情報確認（法人番号チェック緩和モード）")
    };
  }

  if (!validCorpNum) {
    return {
      isVerified: false,
      method: STRICT_CORPORATE_NUMBER_CHECK
        ? "13桁の正しい法人番号（国税庁チェックデジット一致）の入力が必要です"
        : "法人番号の形式を確認してください"
    };
  }
  if (!hasName || !hasAddress) {
    return {
      isVerified: false,
      method: "登記上の企業名および所在地の入力が必要です"
    };
  }
  if (!confirmed) {
    return {
      isVerified: false,
      method: "実在する法人・事業者である旨の確認チェックが必要です"
    };
  }

  const corpLabel = STRICT_CORPORATE_NUMBER_CHECK ? "13桁法人番号検証" : "法人番号入力確認";

  if (hasWebsite && isCorpMail) {
    return {
      isVerified: true,
      method: `${corpLabel}＋自社ドメインメール＋公式Webサイト確認`
    };
  }
  if (hasWebsite) {
    return {
      isVerified: true,
      method: `${corpLabel}＋公式Webサイト・登記情報確認`
    };
  }
  if (isCorpMail) {
    return {
      isVerified: true,
      method: `${corpLabel}＋自社ドメインメール・登記情報確認（Webサイトなし）`
    };
  }
  return {
    isVerified: true,
    method: `${corpLabel}＋登記情報申告確認（Webサイトなし）`
  };
}

function canCompanyPostJob(companyObj) {
  if (!ENFORCE_COMPANY_VERIFICATION) return true;
  if (isDemoCompanyAccount(companyObj?.email, companyObj?.name)) return true;
  return Boolean(companyObj?.isCompanyVerified);
}

function renderCompanyVerifyBadge(companyObj) {
  const verified = Boolean(companyObj?.isCompanyVerified) || !ENFORCE_COMPANY_VERIFICATION || isDemoCompanyAccount(companyObj?.email, companyObj?.name);
  const method = escapeHtml(companyObj?.verificationMethod || (verified ? "確認済み" : "未確認"));
  if (verified) {
    return `<span class="verify-badge verified" title="${method}">🏢 企業認証済み</span>`;
  }
  return `<span class="verify-badge unverified" title="${method}">⚠ 企業未確認</span>`;
}

// ========================================
// ローカル / DB データ取得ヘルパー
// ========================================
async function fetchJobsFromDB() {
  if (!USE_DB_JOBS) {
    return (Array.isArray(data.jobs) ? data.jobs : []).map(normalizeJobDates);
  }

  try {
    const res = await fetchWithTimeout("get_jobs.php", {}, 5000);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const list = await res.json();
    if (!Array.isArray(list)) {
      return (Array.isArray(data.jobs) ? data.jobs : []).map(normalizeJobDates);
    }

    return list.map((job, idx) => normalizeJobDates({
      id: String(job.id ?? job.job_id ?? `db-job-${idx}`),
      category: job.category || "other",
      title: job.title || "",
      company: job.company || "",
      reward: Number(job.reward ?? 0),
      deadline: job.deadline || "",
      deliveryDeadline: job.delivery_deadline || job.deliveryDeadline || job.deadline || "",
      detail: job.detail || ""
    }));
  } catch (err) {
    console.error("DBからの案件取得に失敗したためローカルデータを使用します:", err);
    return (Array.isArray(data.jobs) ? data.jobs : []).map(normalizeJobDates);
  }
}

async function fetchApplicationsList(filter = {}) {
  if (!USE_DB_APPLICATIONS) {
    let list = Array.isArray(data.applications) ? data.applications : [];
    if (filter.company) list = list.filter(a => a.company === filter.company);
    if (filter.studentName) list = list.filter(a => a.studentName === filter.studentName);
    return list;
  }

  try {
    const params = new URLSearchParams();
    if (filter.company) params.set("company", filter.company);
    if (filter.studentName) params.set("studentName", filter.studentName);
    const query = params.toString() ? `?${params.toString()}` : "";
    const res = await fetchWithTimeout(`get_applications.php${query}`, {}, 5000);
    const list = await res.json();
    return Array.isArray(list) ? list : [];
  } catch (err) {
    console.error("応募一覧の取得に失敗しました:", err);
    return Array.isArray(data.applications) ? data.applications : [];
  }
}

async function fetchSubmissionsList(companyName = "") {
  if (!USE_DB_SUBMISSIONS) {
    return Array.isArray(data.submissions) ? data.submissions : [];
  }
  try {
    const query = companyName ? `?company=${encodeURIComponent(companyName)}` : "";
    const res = await fetchWithTimeout(`get_submissions.php${query}`, {}, 5000);
    const list = await res.json();
    if (!Array.isArray(list)) {
      return Array.isArray(data.submissions) ? data.submissions : [];
    }
    const localList = Array.isArray(data.submissions) ? data.submissions : [];
    return list.map(dbItem => {
      const localMatch = localList.find(l => String(l.id) === String(dbItem.id));
      return localMatch ? { ...localMatch, ...dbItem } : dbItem;
    });
  } catch (err) {
    console.error("制作物一覧の取得に失敗しました:", err);
    return Array.isArray(data.submissions) ? data.submissions : [];
  }
}

// ========================================
// ログイン履歴ヘルパー（前回メール・パスワード復元）
// ========================================
function loadSavedLogins() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_LOGIN_KEY) || "{}");
    return {
      student: Array.isArray(raw.student) ? raw.student : [],
      company: Array.isArray(raw.company) ? raw.company : []
    };
  } catch {
    return { student: [], company: [] };
  }
}

function saveLoginHistory(role, email, password) {
  if (!role || !email) return;
  const store = loadSavedLogins();
  const list = store[role] || [];
  const filtered = list.filter(item => item.email !== email);
  filtered.unshift({
    email,
    password: password || "",
    savedAt: new Date().toISOString().slice(0, 16).replace("T", " ")
  });
  store[role] = filtered.slice(0, 5);
  try {
    localStorage.setItem(SAVED_LOGIN_KEY, JSON.stringify(store));
  } catch (err) {
    console.warn("ログイン履歴の保存に失敗:", err);
  }
}

function renderSavedLoginBar(form, role, emailInput, passwordInput) {
  if (!form || !emailInput || !passwordInput) return;
  const existing = form.querySelector(".saved-login-box");
  if (existing) existing.remove();

  const store = loadSavedLogins();
  const list = store[role] || [];
  if (!list.length) return;

  const box = document.createElement("div");
  box.className = "saved-login-box";
  box.style.cssText = "margin-bottom: 12px; padding: 10px 12px; border: 1px solid #e5e7eb; border-radius: 8px; background: #f9fafb; font-size: 13px;";

  const title = document.createElement("div");
  title.textContent = "以前ログインしたアカウント（クリックで入力）";
  title.style.cssText = "font-weight: 600; color: #374151; margin-bottom: 6px;";
  box.appendChild(title);

  const chips = document.createElement("div");
  chips.style.cssText = "display: flex; flex-wrap: wrap; gap: 6px;";

  list.forEach(item => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = item.email;
    btn.style.cssText = "padding: 5px 10px; border-radius: 6px; border: 1px solid #d1d5db; background: #fff; color: #111827; cursor: pointer; font-size: 12px;";
    btn.addEventListener("click", () => {
      emailInput.value = item.email;
      passwordInput.value = item.password || "";
      passwordInput.dispatchEvent(new Event("input"));
    });
    chips.appendChild(btn);
  });

  box.appendChild(chips);
  form.prepend(box);
}

function initSavedLoginHelpers() {
  const studentForm = $("studentLoginForm");
  const studentEmail = $("studentEmail");
  const studentPass = $("studentPassword");
  if (studentForm && studentEmail && studentPass) {
    const lastStudent = (loadSavedLogins().student || [])[0];
    if (lastStudent && !studentEmail.value) {
      studentEmail.value = lastStudent.email;
      if (lastStudent.password) studentPass.value = lastStudent.password;
    }
    renderSavedLoginBar(studentForm, "student", studentEmail, studentPass);
  }

  const companyForm = $("companyLoginForm");
  const companyEmail = $("companyEmail");
  const companyPass = $("companyPassword");
  if (companyForm && companyEmail && companyPass) {
    const lastCompany = (loadSavedLogins().company || [])[0];
    if (lastCompany && !companyEmail.value) {
      companyEmail.value = lastCompany.email;
      if (lastCompany.password) companyPass.value = lastCompany.password;
    }
    renderSavedLoginBar(companyForm, "company", companyEmail, companyPass);
  }
}

// ========================================
// 認証・アカウント管理
// ========================================
function requireRole(required) {
  if (!data.role) {
    location.href = "index.html";
    return false;
  }

  if (required && data.role !== required) {
    location.href = data.role === "student" ? "student.html" : "company.html";
    return false;
  }

  return true;
}

function logout() {
  data.role = null;
  saveData();
  location.href = "index.html";
}

async function login(role, email, password) {
  const normalizedRole = normalizeRole(role);
  if (!normalizedRole) return false;

  let found = null;
  let fromDb = false;

  if (USE_DB_AUTH) {
    try {
      const res = await fetchWithTimeout("login.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: normalizedRole, email, password })
      }, 5000);
      const result = await res.json();
      if (result.success && result.user) {
        found = result.user;
        fromDb = true;
      }
    } catch (err) {
      console.error("DBログイン通信エラーのためローカル認証を確認します:", err);
    }
  }

  if (!found) {
    const accounts = normalizedRole === "student" ? data.students : data.companies;
    found = accounts.find(acc => acc.email === email && acc.password === password) || null;
  }

  if (!found) {
    return false;
  }

  saveLoginHistory(normalizedRole, email, password);
  data.role = normalizedRole;

  if (normalizedRole === "student") {
    const cardImage = found.studentCardImage ?? found.student_card_image ?? "";
    const rawVerified = found.isStudentVerified ?? found.is_student_verified ?? false;
    const methodFromDb = found.verificationMethod ?? found.verification_method ?? "";

    const autoCheck = evaluateStudentVerification({
      email: found.email,
      school: found.school,
      dept: found.dept,
      studentId: found.studentId ?? found.student_id ?? "",
      studentCardImage: cardImage,
      confirmed: Boolean(rawVerified)
    });
    const verified = Boolean(rawVerified) || autoCheck.isVerified;
    data.student = {
      ...data.student,
      email: found.email,
      name: found.name || data.student.name,
      school: found.school || data.student.school,
      dept: found.dept || data.student.dept,
      studentId: found.studentId ?? found.student_id ?? "",
      studentCardImage: cardImage,
      skills: found.skills || data.student.skills,
      pr: found.pr || data.student.pr,
      isStudentVerified: verified,
      verificationMethod: methodFromDb || (verified ? autoCheck.method : "未確認")
    };
  } else {
    const rawCorp = String(found.corporateNumber ?? found.corporate_number ?? "").trim();
    const looksLikeCompanyNameInCorp =
      rawCorp && !/^\d{13}$/.test(rawCorp) && /[ぁ-んァ-ヶ一-龥a-zA-Z]/.test(rawCorp);

    const rawName = String(
      found.name ||
      found.companyName ||
      found.company_name ||
      ""
    ).trim();

    const resolvedCompanyName =
      (rawName && rawName !== found.email ? rawName : "") ||
      (looksLikeCompanyNameInCorp ? rawCorp : "") ||
      data.company?.name ||
      "企業名未設定";

    const normalizedCorpNumber = looksLikeCompanyNameInCorp ? "" : rawCorp;

    const compCheck = evaluateCompanyVerification({
      email: found.email,
      companyName: resolvedCompanyName,
      corporateNumber: normalizedCorpNumber,
      website: found.website || "",
      address: found.address || "",
      confirmed: Boolean(found.isCompanyVerified)
    });
    const verified = Boolean(found.isCompanyVerified) || compCheck.isVerified;

    data.company = {
      ...clone(DEFAULT_DATA.company),
      email: found.email,
      name: resolvedCompanyName,
      corporateNumber: normalizedCorpNumber,
      website: found.website || "",
      address: found.address || "",
      industry: found.industry || "",
      description: found.description || "",
      contact: found.contactName ? `担当：${found.contactName}` : "",
      isCompanyVerified: verified,
      verificationMethod: found.verificationMethod || (verified ? compCheck.method : "未確認")
    };
  }

  if (fromDb) {
    const accounts = normalizedRole === "student" ? data.students : data.companies;
    const idx = accounts.findIndex(acc => acc.email === found.email);
    const mergedAcc = { ...found, password };
    if (idx >= 0) {
      accounts[idx] = { ...accounts[idx], ...mergedAcc };
    } else {
      accounts.push(mergedAcc);
    }
  }

  // 先に role を確定保存してから履歴を記録する
  saveData();
  const displayName = normalizedRole === "student" ? data.student.name : data.company.name;
  recordLoginHistory(normalizedRole === "student" ? "学生" : "企業", displayName, email);

  console.log("[login] saved role:", JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}").role);
  location.href = normalizedRole === "student" ? "student.html" : "company.html";
  return true;
}

async function sendRegisterToDB(payload, errorEl) {
  try {
    const res = await fetchWithTimeout("register.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }, 5000);
    const result = await res.json();
    if (!result.success) {
      if (errorEl) {
        errorEl.textContent = result.message || "新規登録に失敗しました。";
        errorEl.classList.remove("hidden");
      }
      return false;
    }
    return true;
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = "通信エラーが発生しました。";
      errorEl.classList.remove("hidden");
    }
    return false;
  }
}

function categoryName(category) {
  if (category === "web") return "webデザイン";
  if (category === "illustration") return "イラスト制作";
  return "その他";
}

function makeJobCard(job, canHold = false, canDelete = false) {
  const isPending = data.pending.includes(String(job.id));
  const applyDl = job.deadline || "未設定";
  const deliveryDl = job.deliveryDeadline || applyDl;
  const { reward, fee, companyTotal } = calculatePaymentBreakdown(job.reward);

  return `
    <article class="job-card">
      <span class="tag">${categoryName(job.category)}</span>
      <h3>${escapeHtml(job.title)}</h3>
      <div class="job-company">${escapeHtml(job.company)}</div>
      <div class="reward">報酬：¥${reward.toLocaleString()}</div>
      ${
        data.role === "company"
          ? `<div class="muted" style="font-size: 12px;">本部手数料(${getFeePercentLabel()})：¥${fee.toLocaleString()} ／ 企業支払額：¥${companyTotal.toLocaleString()}</div>`
          : ""
      }
      <div class="deadline">応募締切：${escapeHtml(applyDl)}</div>
      <div class="deadline">提出期限：${escapeHtml(deliveryDl)}</div>

      <div class="card-actions">
        <a class="detail-button" href="job-detail.html?id=${encodeURIComponent(job.id)}">詳細を見る</a>
        ${
          canHold
            ? `<button class="hold-button" data-hold="${escapeHtml(job.id)}">${isPending ? "保留中" : "保留する"}</button>`
            : ""
        }
        ${
          canDelete
            ? `<button class="delete-button" data-delete="${escapeHtml(job.id)}" style="background-color: #ff4d4f; color: #fff; border: none; padding: 9px 12px; border-radius: 8px;">削除する</button>`
            : ""
        }
      </div>
    </article>
  `;
}

function togglePending(jobId) {
  const strId = String(jobId);
  const index = data.pending.indexOf(strId);
  if (index >= 0) {
    data.pending.splice(index, 1);
  } else {
    data.pending.push(strId);
  }
  saveData();
  return data.pending.includes(strId);
}

// ========================================
// サポート画面（help.html）
// ========================================
function setupHelp() {
  if (!requireRole()) return;

  const homePage = data.role === "student" ? "student.html" : "company.html";
  if ($("helpHome")) $("helpHome").href = homePage;
  if ($("helpBack")) $("helpBack").href = homePage;

  const tabButtons = document.querySelectorAll("[data-flow-tab]");
  const flowStudent = $("flowStudent");
  const flowCompany = $("flowCompany");

  function selectFlow(role) {
    const isCompany = role === "company";
    tabButtons.forEach(btn => {
      btn.classList.toggle("active", btn.dataset.flowTab === (isCompany ? "company" : "student"));
    });
    flowStudent?.classList.toggle("hidden", isCompany);
    flowCompany?.classList.toggle("hidden", !isCompany);
  }

  tabButtons.forEach(btn => {
    btn.addEventListener("click", () => selectFlow(btn.dataset.flowTab));
  });

  selectFlow(data.role === "company" ? "company" : "student");

  const defaultEmail = data.role === "company" ? data.company?.email : data.student?.email;
  const emailInput = $("helpEmail");
  if (defaultEmail && emailInput && !emailInput.value) {
    emailInput.value = defaultEmail;
  }

  const contactForm = $("helpContactForm");
  const doneMsg = $("helpContactDone");
  const submitBtn = contactForm?.querySelector('button[type="submit"]');

  contactForm?.addEventListener("submit", async e => {
    e.preventDefault();

    const category = $("helpCategory")?.value || "usage";
    const email = $("helpEmail")?.value.trim() || "";
    const messageInput = $("helpMessage");
    const message = messageInput?.value.trim() || "";
    const senderName =
      data.role === "company" ? (data.company?.name || "") : (data.student?.name || "");

    if (!email || !message) return;

    const inquiryRecord = {
      id: `inq-${Date.now()}`,
      sender_role: data.role || "guest",
      sender_name: senderName || "未設定",
      category,
      email,
      message,
      status: "未対応",
      created_at: new Date().toISOString().replace("T", " ").slice(0, 19)
    };

   if (!USE_DB_INQUIRIES) {
  const current = loadData();
  current.inquiries = Array.isArray(current.inquiries) ? current.inquiries : [];

  const nextId = getNextInquiryNumber(current.inquiries);
  const inquiryRecord = {
    id: nextId,
    sender_role: data.role || "guest",
    sender_name: senderName || "未設定",
    category,
    email,
    message,
    status: "未対応",
    created_at: new Date().toISOString().replace("T", " ").slice(0, 19)
  };

  current.inquiries.unshift(inquiryRecord);
  data = current;
  saveData();

  if (doneMsg) {
    doneMsg.textContent = `お問い合わせを受け付けました（受付番号：#${inquiryRecord.id}・画面デモ保存）。`;
    doneMsg.classList.remove("hidden");
  }
  if (messageInput) messageInput.value = "";
  return;
}

    if (submitBtn) submitBtn.disabled = true;
    try {
      const res = await fetchWithTimeout("contact.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          role: data.role || "guest",
          senderName,
          category,
          email,
          message
        })
      }, 5000);
      const result = await res.json();

      if (!res.ok || !result.success) {
        alert(result.message || "送信に失敗しました。時間をおいて再度お試しください。");
        return;
      }

      if (doneMsg) {
        doneMsg.textContent = `お問い合わせを受け付けました（受付番号：#${result.id}）。運営事務局にて確認いたします。`;
        doneMsg.classList.remove("hidden");
      }
      if (messageInput) messageInput.value = "";
    } catch (err) {
      console.error("お問い合わせ送信エラー:", err);
      alert("通信エラーが発生しました。接続状況をご確認のうえ再度お試しください。");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

// ========================================
// 通知画面（notifications.html）
// ========================================
function parseNotificationDisplay(text = "") {
  const raw = String(text || "").trim();
  const match = raw.match(/^【([^】]+)】\s*(.*)$/);
  const tag = match ? match[1] : "お知らせ";
  const body = match ? match[2] : raw;

  let badgeStyle = "background: #f1f3f5; color: #333;";
  if (tag.includes("報酬振込完了") || tag.includes("振込完了")) {
    badgeStyle = "background: #e6f4ea; color: #137333;";
  } else if (tag.includes("報酬確定") || tag.includes("本部入金確認中")) {
    badgeStyle = "background: #fef7e0; color: #9a5b00;";
  } else if (tag.includes("口座登録") || tag.includes("修正依頼") || tag.includes("応募取消")) {
    badgeStyle = "background: #fce8e6; color: #c5221f;";
  } else if (tag.includes("応募通知") || tag.includes("制作物提出") || tag.includes("新着案件")) {
    badgeStyle = "background: #e8f0fe; color: #1967d2;";
  }

  return { tag, body, badgeStyle };
}

function getNotificationActionLink(text = "", role = "") {
  const t = String(text || "");

  if (role === "student") {
    if (t.includes("口座")) {
      return { href: "setting.html?tab=payout", label: "報酬受取口座を設定する →" };
    }
    if (
      t.includes("報酬") ||
      t.includes("振込") ||
      t.includes("入金") ||
      t.includes("検収") ||
      t.includes("修正依頼") ||
      t.includes("提出")
    ) {
      return { href: "student-applications.html", label: "応募履歴・報酬状況を見る →" };
    }
  }

  if (role === "company") {
    if (t.includes("制作物提出") || t.includes("振込報告")) {
      return { href: "seisaku-kakunin.html", label: "制作物確認画面へ →" };
    }
  }

  return null;
}

async function setupNotifications() {
  if (!requireRole()) return;

  const homePage = data.role === "student" ? "student.html" : "company.html";
  if ($("notificationsHome")) $("notificationsHome").href = homePage;
  if ($("notificationsBack")) $("notificationsBack").href = homePage;

  const quickLinksEl = $("notificationsQuickLinks");
  if (quickLinksEl) {
    if (data.role === "student") {
      quickLinksEl.innerHTML = `
        <a href="student-applications.html" class="detail-button" style="text-decoration: none; padding: 8px 14px; font-size: 13px;">応募履歴・報酬状況を見る</a>
        <a href="setting.html?tab=payout" class="hold-button" style="text-decoration: none; padding: 8px 14px; font-size: 13px;">報酬受取口座を設定する</a>
      `;
    } else {
      quickLinksEl.innerHTML = `
        <a href="seisaku-kakunin.html" class="detail-button" style="text-decoration: none; padding: 8px 14px; font-size: 13px;">制作物確認・振込案内へ</a>
      `;
    }
  }

  const listEl = $("notificationsList");
  const clearBtn = $("clearNotificationsBtn");
  if (!listEl) return;

  async function renderNotifications() {
    const items = await fetchNotificationsList();

    if (!items.length) {
      listEl.innerHTML = `<div class="empty">現在、新しい通知はありません。</div>`;
      return;
    }

    listEl.innerHTML = items.map(n => {
      const { tag, body, badgeStyle } = parseNotificationDisplay(n.text);
      const linkInfo = getNotificationActionLink(n.text, data.role);

      const linkHtml = linkInfo
        ? `<div style="margin-top: 10px;">
             <a href="${escapeHtml(linkInfo.href)}" class="detail-button" style="display: inline-block; text-decoration: none; padding: 6px 12px; font-size: 12px;">${escapeHtml(linkInfo.label)}</a>
           </div>`
        : "";

      return `
        <article style="background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px 16px; box-shadow: 0 1px 2px rgba(0,0,0,0.03);">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px;">
            <span style="display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; ${badgeStyle}">${escapeHtml(tag)}</span>
            <small class="muted" style="font-size: 12px;">${escapeHtml(n.date || "")}</small>
          </div>
          <div style="font-size: 14px; line-height: 1.7; color: #222; word-break: break-word;">
            ${escapeHtml(body)}
          </div>
          ${linkHtml}
        </article>
      `;
    }).join("");
  }

  clearBtn?.addEventListener("click", async () => {
    if (!confirm("表示されている通知をすべて削除しますか？")) return;

    const role = data.role || "";
    const name = role === "student" ? (data.student?.name || "") : (data.company?.name || "");

    if (Array.isArray(data.notifications)) {
      data.notifications = data.notifications.filter(n => {
        const tRole = n.targetRole || (n.targetCompany ? "company" : "all");
        const tName = n.targetName || n.targetCompany || "";
        const isMine = (tRole === "all" || tRole === role) && (!tName || tName === name);
        return !isMine;
      });
      saveData();
    }

    if (USE_DB_NOTIFICATIONS) {
      try {
        await fetchWithTimeout("notifications.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "clear", role, name })
        }, 4000);
      } catch (err) {
        console.error("DB通知クリアエラー:", err);
      }
    }

    await renderNotifications();
  });

  await renderNotifications();
}

// ========================================
// 学生画面
// ========================================
async function renderStudent(category = "all", keyword = "") {
  const target = $("studentJobs");
  if (!target) return;

  let jobs = await fetchJobsFromDB();

  const today = new Date();
  jobs = jobs.filter(job => {
    if (!job.deadline) return true;
    const applyDeadline = new Date(`${job.deadline}T23:59:59`);
    return applyDeadline >= today;
  });

  const q = keyword.trim().toLowerCase();

  jobs = jobs.filter(job => {
    const categoryOK = category === "all" || job.category === category;
    const searchable = [
      job.title,
      job.company,
      job.detail,
      categoryName(job.category)
    ].join(" ").toLowerCase();

    return categoryOK && (!q || searchable.includes(q));
  });

  target.innerHTML = jobs.length
    ? jobs.map(job => makeJobCard(job, true)).join("")
    : `<div class="empty">該当する案件がありません。</div>`;

  target.querySelectorAll("[data-hold]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.hold;
      const isNowPending = togglePending(id);
      button.textContent = isNowPending ? "保留中" : "保留する";
    });
  });
}

function setupStudent() {
  if (!requireRole("student")) return;

  const badgeSlot = $("studentVerifyHeaderBadge");
  if (badgeSlot) {
    badgeSlot.innerHTML = renderStudentVerifyBadge(data.student);
  }

  let selectedCategory = "all";
  const search = $("studentSearch");
  const suggestions = $("studentSuggestions");
  const searchInfo = $("studentSearchInfo");

  async function refresh() {
    const q = search ? search.value.trim() : "";
    if (searchInfo) {
      searchInfo.textContent = q ? `「${q}」で検索中` : "";
      searchInfo.classList.toggle("hidden", !q);
    }

    await renderStudent(selectedCategory, search ? search.value : "");
  }

  document.querySelectorAll(".student-filter").forEach(button => {
    button.addEventListener("click", e => {
      e.preventDefault();
      selectedCategory = button.dataset.cat;

      document.querySelectorAll(".student-filter").forEach(item => {
        item.classList.toggle("active", item.dataset.cat === selectedCategory);
      });

      refresh();
    });
  });

  if (search) {
    search.addEventListener("input", async () => {
      await refresh();

      const q = search.value.trim().toLowerCase();
      if (!suggestions) return;

      if (!q) {
        suggestions.classList.add("hidden");
        return;
      }

      const today = new Date();
      const allJobs = (await fetchJobsFromDB()).filter(job => {
        if (!job.deadline) return true;
        return new Date(`${job.deadline}T23:59:59`) >= today;
      });

      const matches = allJobs
        .filter(job => `${job.title} ${job.company} ${job.detail}`.toLowerCase().includes(q))
        .slice(0, 5);

      suggestions.innerHTML = matches.length
        ? matches.map(job =>
            `<a class="suggestion" href="job-detail.html?id=${encodeURIComponent(job.id)}">${escapeHtml(job.title)}</a>`
          ).join("")
        : `<div class="suggestion">該当する案件がありません。</div>`;

      suggestions.classList.remove("hidden");
    });
    document.body.classList.remove("student-theme", "company-theme", "admin-theme");
    if (data.role === "student") {
      document.body.classList.add("student-theme");
    } else if (data.role === "company") {
      document.body.classList.add("company-theme");
    }
    document.addEventListener("click", e => {
      if (suggestions && !e.target.closest(".search")) {
        suggestions.classList.add("hidden");
      }
    });
  }

  $("studentLogout")?.addEventListener("click", logout);

  refresh();
}

// ========================================
// 企業画面
// ========================================
async function renderCompany(keyword = "") {
  if (!requireRole("company")) return;

  const target = $("companyJobs");
  if (!target) return;

  let jobs = await fetchJobsFromDB();

  const today = new Date();
  jobs = jobs.filter(job => {
    const endDate = job.deliveryDeadline || job.deadline;
    if (!endDate) return true;
    const end = new Date(`${endDate}T23:59:59`);
    return end >= today;
  });

  const q = keyword.trim().toLowerCase();

  jobs = jobs.filter(job => {
    const own = job.company === data.company.name;
    const searchable = `${job.title} ${job.detail}`.toLowerCase();
    return own && (!q || searchable.includes(q));
  });

  target.innerHTML = jobs.length
    ? jobs.map(job => makeJobCard(job, false, true)).join("")
    : `<div class="empty">現在掲載中の自社案件はありません。<br><br><a href="post-job.html" class="detail-button">案件を投稿する</a></div>`;

  target.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", async () => {
      const id = button.dataset.delete;
      if (!confirm("この案件を削除しますか？")) return;

      if (USE_DB_JOBS) {
        try {
          const res = await fetchWithTimeout("post_job.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "delete", id: id })
          }, 5000);
          const result = await res.json();
          if (!result.success) {
            alert(result.message || "削除に失敗しました。");
            return;
          }
          await renderCompany(keyword);
        } catch (err) {
          alert("通信エラーが発生しました。");
        }
        return;
      }

      data.jobs = data.jobs.filter(job => String(job.id) !== String(id));
      saveData();

      await renderCompany(keyword);
    });
  });
}

function setupCompany() {
  if (!requireRole("company")) return;

  const badgeSlot = $("companyVerifyHeaderBadge");
  if (badgeSlot) {
    badgeSlot.innerHTML = renderCompanyVerifyBadge(data.company);
  }

  const search = $("companySearch");
  search?.addEventListener("input", () => renderCompany(search.value));

  $("companyLogout")?.addEventListener("click", logout);

  renderCompany();
}

// ========================================
// 案件詳細画面（応募締切と提出期限を分けて表示・判定）
// ========================================
async function setupDetail() {
  if (!requireRole()) return;

  const target = $("jobDetail");
  if (!target) return;

  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const [allJobs, myApps] = await Promise.all([
    fetchJobsFromDB(),
    data.role === "student" ? fetchApplicationsList({ studentName: data.student.name }) : Promise.resolve([])
  ]);
  const job = allJobs.find(item => String(item.id) === String(id));

  const homePage = data.role === "student" ? "student.html" : "company.html";
  if ($("detailHome")) $("detailHome").href = homePage;
  if ($("detailBack")) $("detailBack").href = homePage;

  if (!job) {
    target.innerHTML = `
      <section class="detail-card">
        <h1>案件が見つかりません</h1>
        <p class="muted">募集終了、または案件が削除されています。</p>
      </section>
    `;
    return;
  }

  const isPending = data.pending.includes(String(job.id));
  const applyDl = job.deadline || "未設定";
  const deliveryDl = job.deliveryDeadline || applyDl;
  const isApplyClosed = job.deadline ? new Date(`${job.deadline}T23:59:59`) < new Date() : false;
  const { reward, fee, companyTotal } = calculatePaymentBreakdown(job.reward);

  const myApplication = data.role === "student"
    ? myApps.find(app => String(app.jobId) === String(job.id) && app.studentName === data.student.name)
    : null;

  target.innerHTML = `
    <section class="detail-card">
      <span class="tag">${categoryName(job.category)}</span>
      <h1>${escapeHtml(job.title)}</h1>
      <p class="job-company">${escapeHtml(job.company)}</p>

      <div class="detail-meta" style="grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));">
        <div class="meta"><small>学生報酬</small><strong>¥${reward.toLocaleString()}</strong></div>
        ${
          data.role === "company"
            ? `<div class="meta"><small>本部手数料(${getFeePercentLabel()})</small><strong>¥${fee.toLocaleString()}</strong></div>
               <div class="meta"><small>企業支払合計</small><strong>¥${companyTotal.toLocaleString()}</strong></div>`
            : ""
        }
        <div class="meta"><small>応募締切</small><strong>${escapeHtml(applyDl)}</strong></div>
        <div class="meta"><small>提出期限</small><strong>${escapeHtml(deliveryDl)}</strong></div>
        <div class="meta"><small>業種</small><span>${categoryName(job.category)}</span></div>
      </div>

      <h2>案件詳細</h2>
      <p class="detail-description">${escapeHtml(job.detail)}</p>

      ${
        data.role === "student"
          ? `<div class="detail-actions">
              ${
                myApplication
                  ? `<button id="cancelApplyButton" class="action-button secondary" style="background-color: #ff4d4f; color: #fff; border: none;">応募を取り消す</button>`
                  : isApplyClosed
                  ? `<button type="button" class="action-button secondary" disabled style="opacity: 0.6; cursor: not-allowed;">応募締切済み</button>`
                  : `<button id="applyButton" class="action-button primary">この案件に応募する</button>`
              }
              <button id="holdButton" class="action-button secondary">${isPending ? "保留中（解除する）" : "保留する"}</button>
            </div>`
          : ""
      }
    </section>
  `;

  let isApplying = false;

  $("applyButton")?.addEventListener("click", async () => {
    if (isApplying) return;

    if (!data.student?.isStudentVerified) {
      alert("学生認証が未完了のため応募できません。設定画面から学校名・学科・学籍番号と学生証を提示してください。");
      location.href = "setting.html";
      return;
    }

    if (job.deadline && new Date(`${job.deadline}T23:59:59`) < new Date()) {
      alert("応募締切日を過ぎているため、この案件には応募できません。");
      location.reload();
      return;
    }

    const applyBtn = $("applyButton");
    const origLabel = applyBtn ? applyBtn.textContent : "";
    isApplying = true;
    if (applyBtn) {
      applyBtn.disabled = true;
      applyBtn.textContent = "応募処理中...";
    }

    const payload = {
      action: "apply",
      jobId: String(job.id),
      jobTitle: job.title,
      company: job.company,
      reward: Number(job.reward || 0),
      deliveryDeadline: deliveryDl,
      studentName: data.student.name,
      studentSchool: data.student.school,
      studentDept: data.student.dept,
      studentSkills: data.student.skills
    };

    try {
      if (USE_DB_APPLICATIONS) {
        const res = await fetchWithTimeout("apply_job.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }, API_TIMEOUT_MS);
        const result = await res.json();
        if (!result.success) {
          alert(result.message || "応募に失敗しました。");
          return;
        }
        await addNotification({
          targetRole: "company",
          targetName: job.company,
          text: `【応募通知】案件「${job.title}」に ${data.student.name}（${data.student.school}）さんから応募がありました。`
        });
        alert(`応募が完了しました！（制作物の提出期限：${deliveryDl}）`);
        location.reload();
        return;
      }

      const alreadyApplied = data.applications.some(
        app => String(app.jobId) === String(job.id) && app.studentName === data.student.name
      );
      if (alreadyApplied) {
        alert("すでにこの案件には応募済みです。");
        return;
      }

      data.applications.push({
        id: `app-${Date.now()}`,
        ...payload,
        appliedAt: new Date().toISOString().slice(0, 10)
      });
      await addNotification({
        targetRole: "company",
        targetName: job.company,
        text: `【応募通知】案件「${job.title}」に ${data.student.name}（${data.student.school}）さんから応募がありました。`
      });
      saveData();
      alert(`応募が完了しました！（制作物の提出期限：${deliveryDl}）`);
      location.reload();
    } catch (err) {
      alert(err?.name === "AbortError" ? "通信がタイムアウトしました。再度お試しください。" : "通信エラーが発生しました。");
    } finally {
      isApplying = false;
      if (applyBtn) {
        applyBtn.disabled = false;
        applyBtn.textContent = origLabel;
      }
    }
  });

  $("cancelApplyButton")?.addEventListener("click", async () => {
    if (!confirm("この案件への応募を取り消しますか？")) return;

    const cancelBtn = $("cancelApplyButton");
    if (cancelBtn) cancelBtn.disabled = true;

    try {
      if (USE_DB_APPLICATIONS) {
        const res = await fetchWithTimeout("apply_job.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "cancel",
            jobId: String(job.id),
            studentName: data.student.name
          })
        }, API_TIMEOUT_MS);
        const result = await res.json();
        if (!result.success) {
          alert(result.message || "応募の取り消しに失敗しました。");
          return;
        }
        await addNotification({
          targetRole: "company",
          targetName: job.company,
          text: `【応募取消】案件「${job.title}」への ${data.student.name} さんの応募が取り消されました。`
        });
        alert("応募を取り消しました。");
        location.reload();
        return;
      }

      data.applications = data.applications.filter(
        app => !(String(app.jobId) === String(job.id) && app.studentName === data.student.name)
      );
      await addNotification({
        targetRole: "company",
        targetName: job.company,
        text: `【応募取消】案件「${job.title}」への ${data.student.name} さんの応募が取り消されました。`
      });
      saveData();
      alert("応募を取り消しました。");
      location.reload();
    } catch (err) {
      alert(err?.name === "AbortError" ? "通信がタイムアウトしました。再度お試しください。" : "通信エラーが発生しました。");
    } finally {
      if (cancelBtn) cancelBtn.disabled = false;
    }
  });

  $("holdButton")?.addEventListener("click", () => {
    const isNowPending = togglePending(job.id);
    const holdBtn = $("holdButton");
    if (holdBtn) {
      holdBtn.textContent = isNowPending ? "保留中（解除する）" : "保留する";
    }
    alert(isNowPending ? "案件を保留しました。" : "保留を解除しました。");
  });

  attachReportButtonToJobDetail(job);
}

function attachReportButtonToJobDetail(job) {
  const container = $("jobDetail");
  if (!container || !job || container.querySelector(".report-job-row")) return;

  const title = job.title || job.job_title || "";
  const reportUrl = `reports.html?type=${encodeURIComponent("案件")}&target=${encodeURIComponent(title)}`;

  const row = document.createElement("div");
  row.className = "report-job-row";
  row.style.cssText = "margin-top: 14px; text-align: center;";

  const link = document.createElement("a");
  link.href = reportUrl;
  link.textContent = "この案件を通報する";
  link.style.cssText = [
    "display: inline-flex",
    "align-items: center",
    "gap: 6px",
    "font-size: 13px",
    "color: #6b7280",
    "text-decoration: none",
    "padding: 6px 12px",
    "border-radius: 8px"
  ].join(";");

  link.addEventListener("mouseenter", () => {
    link.style.color = "#dc2626";
    link.style.background = "#fef2f2";
  });
  link.addEventListener("mouseleave", () => {
    link.style.color = "#6b7280";
    link.style.background = "transparent";
  });

  row.appendChild(link);
  container.appendChild(row);
}

// ========================================
// 保留一覧画面
// ========================================
async function setupPending() {
  if (!requireRole("student")) return;

  const target = $("pendingJobs");
  if (!target) return;

  const allJobs = await fetchJobsFromDB();
  const pendingJobs = allJobs.filter(job => data.pending.includes(String(job.id)));

  if (pendingJobs.length === 0) {
    target.innerHTML = `<div class="empty">現在、保留している案件はありません。</div>`;
    return;
  }

  target.innerHTML = pendingJobs.map(job => makeJobCard(job, true)).join("");

  target.querySelectorAll("[data-hold]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.hold;
      togglePending(id);
      setupPending();
    });
  });
}

// ========================================
// 学生の応募履歴・報酬受取状況画面（提出期限・本部経由振込を表示）
// ========================================
function setupStudentApplications() {
  if (!requireRole("student")) return;

  const target = $("studentApplicationsList");
  if (!target) return;

  (async () => {
    const [submissions, jobs, myApplications] = await Promise.all([
      fetchSubmissionsList(),
      fetchJobsFromDB(),
      fetchApplicationsList({ studentName: data.student.name })
    ]);

    if (myApplications.length === 0) {
      target.innerHTML = `<div class="empty">現在、応募した案件はありません。</div>`;
      return;
    }

    const accountReady = hasPayoutAccountRegistered(data.student);
    const payoutSummaryHtml = `
      <div class="verify-box" style="grid-column: 1 / -1; margin-bottom: 8px;">
        <div class="verify-box-title">報酬受取ステータス（学コン本部経由で振込）</div>
        <div style="font-size: 14px; color: #333;">
          ${
            accountReady
              ? `受取口座登録済み：<strong>${escapeHtml(data.student.payoutAccount.bankName)} ${escapeHtml(data.student.payoutAccount.branchName)}</strong>（${escapeHtml(data.student.payoutAccount.accountType)}・${escapeHtml(data.student.payoutAccount.accountHolder)}）`
              : `<span style="color: #b06000; font-weight: bold;">⚠ 報酬受取口座が未登録です。</span> 報酬を受け取るには設定画面から口座情報を登録してください。`
          }
        </div>
        <div>
          <a href="setting.html?tab=payout" class="detail-button" style="display: inline-block; padding: 7px 14px; font-size: 13px;">報酬受取口座を確認・設定する</a>
        </div>
      </div>
    `;

    const cardsHtml = myApplications.map(app => {
      const existingSub = submissions.find(
        s => String(s.jobId) === String(app.jobId) && s.studentName === data.student.name
      );
      const matchedJob = jobs.find(j => String(j.id) === String(app.jobId));
      const { reward: rewardAmount } = calculatePaymentBreakdown(
        existingSub?.reward ?? app.reward ?? matchedJob?.reward ?? 0
      );
      const deliveryDl = matchedJob?.deliveryDeadline || app.deliveryDeadline || matchedJob?.deadline || "未設定";
      const isOverdue = deliveryDl !== "未設定" && new Date(`${deliveryDl}T23:59:59`) < new Date();

      const statusLabel = existingSub
        ? `提出済み（${existingSub.status || "確認待ち"}）`
        : "応募受付中";

      const payoutLabel = existingSub?.payoutStatus
        ? existingSub.payoutStatus
        : existingSub?.status === "確認済み"
        ? "報酬確定（企業から本部へ入金待ち）"
        : "未確定（企業検収・本部入金後に確定）";

      return `
        <article class="job-card" style="cursor: default;">
          <span class="tag">${escapeHtml(statusLabel)}</span>
          <h3>${escapeHtml(app.jobTitle)}</h3>
          <div class="job-company" style="margin-top: 8px;"><strong>企業名:</strong> ${escapeHtml(app.company)}</div>
          <div class="reward" style="margin-top: 8px;">報酬予定：¥${rewardAmount.toLocaleString()}</div>
          <div class="muted" style="font-size: 13px; margin-top: 4px;"><strong>報酬状況：</strong>${escapeHtml(payoutLabel)}</div>
          <div class="deadline" style="margin-top: 8px;">応募日：${escapeHtml(app.appliedAt)}</div>
          <div class="deadline" style="margin-top: 4px; ${isOverdue && !existingSub ? "color: #c71919; font-weight: bold;" : ""}">
            提出期限：${escapeHtml(deliveryDl)}${isOverdue && !existingSub ? "（期限超過）" : ""}
          </div>
          ${
            existingSub
              ? `<div class="deadline" style="margin-top: 4px;">最終提出日：${escapeHtml(existingSub.submittedAt)}</div>`
              : ""
          }
          <div class="card-actions" style="margin-top: 12px; flex-wrap: wrap;">
            <a class="detail-button" href="job-detail.html?id=${encodeURIComponent(app.jobId)}">案件詳細を見る</a>
            <a
              class="hold-button"
              href="submit-work.html?jobId=${encodeURIComponent(app.jobId)}"
              style="display: inline-flex; align-items: center; justify-content: center; text-decoration: none; padding: 9px 14px; border-radius: 8px; background-color: #c71919; color: #fff; font-weight: 600; border: none; cursor: pointer;"
            >${existingSub ? "提出内容を更新" : "制作物を提出"}</a>
          </div>
        </article>
      `;
    }).join("");

    target.innerHTML = payoutSummaryHtml + cardsHtml;
  })();
}

// ========================================
// 制作物提出画面 (submit-work.html)
// ========================================
async function setupSubmitWork() {
  if (!requireRole("student")) return;

  const form = $("submissionForm");
  if (!form) return;

  const submissionTargetJob = $("submissionTargetJob");
  const submissionError = $("submissionError");
  const imageInput = $("subImage");
  const previewEl = $("subImagePreview");

  const params = new URLSearchParams(location.search);
  const jobId = params.get("jobId") || "";

  const [myApps, allJobs] = await Promise.all([
    fetchApplicationsList({ studentName: data.student.name }),
    fetchJobsFromDB()
  ]);
  const appItem = myApps.find(
    a => String(a.jobId) === String(jobId) && a.studentName === data.student.name
  );

  if (!appItem) {
    if (submissionTargetJob) {
      submissionTargetJob.textContent = "対象の応募案件が見つかりません。応募履歴画面からやり直してください。";
    }
    form.classList.add("hidden");
    return;
  }

  const matchedJob = allJobs.find(j => String(j.id) === String(appItem.jobId));
  const deliveryDl = matchedJob?.deliveryDeadline || appItem.deliveryDeadline || matchedJob?.deadline || "未設定";
  const isDeliveryOverdue = deliveryDl !== "未設定" && new Date(`${deliveryDl}T23:59:59`) < new Date();

  let currentExistingImage = "";
  let currentExistingPayoutStatus = "未確定（企業検収・本部入金後に確定）";

  function setPreview(src) {
    if (!previewEl) return;
    if (isSafeImageSrc(src)) {
      previewEl.innerHTML = `<img src="${escapeHtml(src)}" alt="提出画像プレビュー">`;
    } else {
      previewEl.innerHTML = "";
    }
  }

  $("subJobId").value = appItem.jobId;
  $("subJobTitle").value = appItem.jobTitle;
  $("subCompany").value = appItem.company;
  if (submissionTargetJob) {
    submissionTargetJob.textContent = `対象案件：${appItem.jobTitle}（${appItem.company}）｜提出期限：${deliveryDl}${isDeliveryOverdue ? " ※期限超過" : ""}`;
  }

  const submissions = await fetchSubmissionsList();
  const existingSub = submissions.find(
    s => String(s.jobId) === String(appItem.jobId) && s.studentName === data.student.name
  );
  if (existingSub) {
    $("subWorkUrl").value = existingSub.workUrl || "";
    $("subNote").value = existingSub.note || "";
    currentExistingImage = existingSub.workImage || "";
    currentExistingPayoutStatus = existingSub.payoutStatus || "未確定（企業検収・本部入金後に確定）";
    setPreview(currentExistingImage);
  }

  imageInput?.addEventListener("change", async () => {
    const file = imageInput.files?.[0];
    if (!file) {
      setPreview(currentExistingImage);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      if (submissionError) {
        submissionError.textContent = "画像サイズは5MB以下にしてください。";
        submissionError.classList.remove("hidden");
      }
      imageInput.value = "";
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setPreview(dataUrl);
    } catch (err) {
      if (submissionError) {
        submissionError.textContent = err.message;
        submissionError.classList.remove("hidden");
      }
    }
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();

    if (isDeliveryOverdue) {
      if (!confirm(`提出期限（${deliveryDl}）を過ぎています。期限超過として提出しますか？`)) {
        return;
      }
    }

    const workUrl = $("subWorkUrl").value.trim();
    const note = $("subNote").value.trim();
    const file = imageInput?.files?.[0] || null;

    if (workUrl && !isSafeUrl(workUrl)) {
      if (submissionError) {
        submissionError.textContent = "URLは http:// または https:// で始まる形式で入力してください。";
        submissionError.classList.remove("hidden");
      }
      return;
    }

    const hasNewFile = Boolean(file);
    const hasExistingImage = isSafeImageSrc(currentExistingImage);
    if (!workUrl && !hasNewFile && !hasExistingImage) {
      if (submissionError) {
        submissionError.textContent = "制作物URLまたは制作物画像のどちらか少なくとも1つを入力してください。";
        submissionError.classList.remove("hidden");
      }
      return;
    }

    if (submissionError) {
      submissionError.classList.add("hidden");
      submissionError.textContent = "";
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const rewardAmount = Number(appItem.reward ?? matchedJob?.reward ?? 0);

    if (USE_DB_SUBMISSIONS) {
      const formData = new FormData();
      formData.append("jobId", appItem.jobId);
      formData.append("jobTitle", appItem.jobTitle);
      formData.append("company", appItem.company);
      formData.append("studentName", data.student.name);
      formData.append("studentSchool", data.student.school);
      formData.append("studentDept", data.student.dept);
      formData.append("reward", String(rewardAmount));
      formData.append("workUrl", workUrl);
      formData.append("note", note);
      formData.append("submittedAt", todayStr);
      formData.append("existingImage", currentExistingImage);
      if (file) formData.append("image", file);

      try {
        const res = await fetchWithTimeout("submit_work.php", { method: "POST", body: formData }, 10000);
        const result = await res.json();
        if (!result.success) {
          if (submissionError) {
            submissionError.textContent = result.message || "提出に失敗しました。";
            submissionError.classList.remove("hidden");
          }
          return;
        }
        await addNotification({
          targetRole: "company",
          targetName: appItem.company,
          text: `【制作物提出】案件「${appItem.jobTitle}」に対して ${data.student.name} さんから制作物が提出されました。`
        });
        alert("制作物をデータベースに提出しました！");
        location.href = "student-applications.html";
      } catch (err) {
        if (submissionError) {
          submissionError.textContent = "通信エラーが発生しました。";
          submissionError.classList.remove("hidden");
        }
      }
      return;
    }

    if (!Array.isArray(data.submissions)) {
      data.submissions = [];
    }

    let workImage = currentExistingImage;
    if (file) {
      try {
        workImage = await readFileAsDataUrl(file);
      } catch (err) {
        if (submissionError) {
          submissionError.textContent = err.message;
          submissionError.classList.remove("hidden");
        }
        return;
      }
    }

    const existingIndex = data.submissions.findIndex(
      s => String(s.jobId) === String(appItem.jobId) && s.studentName === data.student.name
    );

    const payload = {
      id: existingIndex >= 0 ? data.submissions[existingIndex].id : `sub-${Date.now()}`,
      jobId: appItem.jobId,
      jobTitle: appItem.jobTitle,
      company: appItem.company,
      studentName: data.student.name,
      studentSchool: data.student.school,
      studentDept: data.student.dept,
      reward: rewardAmount,
      payoutStatus: existingIndex >= 0 && existingIndex < data.submissions.length
        ? (data.submissions[existingIndex].payoutStatus || currentExistingPayoutStatus)
        : "未確定（企業検収・本部入金後に確定）",
      workUrl,
      workImage,
      note,
      submittedAt: todayStr,
      status: "確認待ち"
    };

    if (existingIndex >= 0) {
      data.submissions[existingIndex] = payload;
    } else {
      data.submissions.unshift(payload);
    }

    await addNotification({
      targetRole: "company",
      targetName: appItem.company,
      text: `【制作物提出】案件「${appItem.jobTitle}」に対して ${data.student.name} さんから制作物が提出されました。`
    });
    saveData();
    alert("制作物を提出しました！企業側の「制作物確認」画面で確認できます。");
    location.href = "student-applications.html";
  });
}

// ========================================
// 案件投稿画面（応募締切日 ＋ 提出期限日 ＋ 手数料計算 ＋ 送信中表示）
// ========================================
async function setupPostJob() {
  if (!requireRole("company")) return;

  const titleEl = $("postJobTitle");
  if (titleEl) {
    const companyName =
      (data.company && data.company.name) ||
      (typeof currentUser !== "undefined" && currentUser && currentUser.companyName) ||
      "企業";
    titleEl.textContent = `${companyName}の新規投稿`;
  }

  const form = $("postForm");
  if (!form) return;

  const category = $("category");
  const price = $("price");
  const deadline = $("deadline");
  const deliveryDeadline = $("deliveryDeadline");
  const help = $("priceHelp");
  const feeBreakdown = $("feeBreakdown");
  const error = $("postError");
  const image = $("image");
  const preview = $("preview");
  const submitBtn = form.querySelector('button[type="submit"]');
  const defaultBtnText = submitBtn ? submitBtn.textContent : "投稿する";
  let isSubmitting = false;

  function setPostingState(posting, message = "案件を投稿しています...") {
    isSubmitting = posting;
    if (submitBtn) {
      submitBtn.disabled = posting;
      submitBtn.textContent = posting ? "投稿中..." : defaultBtnText;
    }

    let overlay = $("postLoadingOverlay");
    if (posting) {
      if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "postLoadingOverlay";
        overlay.style.cssText = [
          "position: fixed",
          "inset: 0",
          "background: rgba(255, 255, 255, 0.78)",
          "backdrop-filter: blur(2px)",
          "display: flex",
          "flex-direction: column",
          "align-items: center",
          "justify-content: center",
          "gap: 12px",
          "z-index: 9999",
          "font-weight: 600",
          "color: #222"
        ].join(";");
        overlay.innerHTML = `
          <div style="width:36px;height:36px;border:4px solid #e5e7eb;border-top-color:#c71919;border-radius:50%;animation:gakuconSpin 0.8s linear infinite;"></div>
          <div id="postLoadingText"></div>
        `;
        if (!document.getElementById("gakuconSpinStyle")) {
          const style = document.createElement("style");
          style.id = "gakuconSpinStyle";
          style.textContent = `@keyframes gakuconSpin { to { transform: rotate(360deg); } }`;
          document.head.appendChild(style);
        }
        document.body.appendChild(overlay);
      }
      const textEl = $("postLoadingText");
      if (textEl) textEl.textContent = message;
      overlay.classList.remove("hidden");
    } else if (overlay) {
      overlay.remove();
    }
  }

  const minimum = {
    web: 20000,
    illustration: 5000,
    other: 0
  };

  function updateFeeBreakdown() {
    if (!feeBreakdown) return;
    const { reward, fee, companyTotal } = calculatePaymentBreakdown(price?.value || 0);
    feeBreakdown.innerHTML = `学生報酬額：¥${reward.toLocaleString()} ／ 本部手数料（${getFeePercentLabel()}）：¥${fee.toLocaleString()} ／ <strong>企業お支払い合計：¥${companyTotal.toLocaleString()}</strong>`;
  }

  function updateMinimum() {
    const min = minimum[category.value];
    if (price) price.min = min;
    if (help) help.textContent = min ? `${categoryName(category.value)}：最低${min.toLocaleString()}円（＋本部手数料 ${getFeePercentLabel()}）` : `その他：最低金額の指定なし（＋本部手数料 ${getFeePercentLabel()}）`;
    updateFeeBreakdown();
  }

  updateMinimum();
  category?.addEventListener("change", updateMinimum);
  price?.addEventListener("input", updateFeeBreakdown);

  const todayIso = new Date().toISOString().slice(0, 10);
  if (deadline) {
    deadline.min = todayIso;
    deadline.addEventListener("change", () => {
      if (deliveryDeadline && deadline.value) {
        deliveryDeadline.min = deadline.value;
        if (deliveryDeadline.value && deliveryDeadline.value < deadline.value) {
          deliveryDeadline.value = deadline.value;
        }
      }
    });
  }
  if (deliveryDeadline) {
    deliveryDeadline.min = todayIso;
  }

  image?.addEventListener("change", () => {
    const file = image.files?.[0];
    if (!preview) return;
    preview.innerHTML = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      preview.innerHTML = `<img src="${reader.result}" alt="参考画像">`;
    };
    reader.readAsDataURL(file);
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (isSubmitting) return;

    if (!canCompanyPostJob(data.company)) {
      alert("企業認証が未完了のため案件を投稿できません。設定画面から法人番号および企業情報を登録してください。");
      location.href = "setting.html";
      return;
    }

    const min = minimum[category.value];
    const reward = Number(price.value);

    if (reward < min) {
      error.textContent = `最低報酬は${min.toLocaleString()}円です。`;
      error.classList.remove("hidden");
      return;
    }

    if (new Date(`${deadline.value}T23:59:59`) < new Date()) {
      error.textContent = "応募締切日は今日以降にしてください。";
      error.classList.remove("hidden");
      return;
    }

    const deliveryVal = deliveryDeadline?.value || deadline.value;
    if (deliveryVal < deadline.value) {
      error.textContent = "提出期限日は応募締切日以降の日付を指定してください。";
      error.classList.remove("hidden");
      return;
    }

    error.classList.add("hidden");

    const jobPayload = {
      action: "create",
      category: category.value,
      title: $("jobTitle").value.trim(),
      company: data.company.name,
      reward: reward,
      deadline: deadline.value,
      deliveryDeadline: deliveryVal,
      detail: $("detail").value.trim()
    };

    setPostingState(true, "案件を投稿しています...");
    let shouldKeepOverlay = false;

    try {
      if (USE_DB_JOBS) {
        const res = await fetchWithTimeout("post_job.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(jobPayload)
        }, API_TIMEOUT_MS);
        const result = await res.json();
        if (!result.success) {
          error.textContent = result.message || "案件の投稿に失敗しました。";
          error.classList.remove("hidden");
          return;
        }
        setPostingState(true, "通知を送信して画面を移動しています...");
        await Promise.race([
          addNotification({
            targetRole: "student",
            targetName: "",
            text: `【新着案件】${data.company.name} が「${jobPayload.title}」（報酬 ¥${reward.toLocaleString()}｜応募締切 ${deadline.value}／提出期限 ${deliveryVal}）を公開しました。`
          }),
          new Promise(resolve => setTimeout(resolve, 2500))
        ]);
        shouldKeepOverlay = true;
        location.href = "company.html";
        return;
      }

      data.jobs.unshift({
        id: `job-${Date.now()}`,
        ...jobPayload
      });
      setPostingState(true, "通知を送信して画面を移動しています...");
      await Promise.race([
        addNotification({
          targetRole: "student",
          targetName: "",
          text: `【新着案件】${data.company.name} が「${jobPayload.title}」（報酬 ¥${reward.toLocaleString()}｜応募締切 ${deadline.value}／提出期限 ${deliveryVal}）を公開しました。`
        }),
        new Promise(resolve => setTimeout(resolve, 2500))
      ]);
      saveData();
      shouldKeepOverlay = true;
      location.href = "company.html";
    } catch (err) {
      error.textContent = err?.name === "AbortError"
        ? "通信がタイムアウトしました。時間をおいて再度お試しください。"
        : "通信エラーが発生しました。";
      error.classList.remove("hidden");
    } finally {
      if (!shouldKeepOverlay) {
        setPostingState(false);
      }
    }
  });
}

// ========================================
// ログイン・新規登録画面
// ========================================
function setupLoginPages() {
  initSavedLoginHelpers();

  $("studentLoginForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const email = $("studentEmail").value.trim();
    const password = $("studentPassword").value;

    const success = await login("student", email, password);
    if (!success) {
      $("studentLoginError")?.classList.remove("hidden");
    }
  });

  $("companyLoginForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const email = $("companyEmail").value.trim();
    const password = $("companyPassword").value;

    const success = await login("company", email, password);
    if (!success) {
      $("companyLoginError")?.classList.remove("hidden");
    }
  });
}

function setupRegisterPages() {
  const form = $("registerForm");
  if (!form) return;

  const studentVerifyBox = $("studentVerifyFields");
  const companyVerifyBox = $("companyVerifyFields");
  const nameLabel = $("regNameLabel");
  const emailLabel = $("regEmailLabel");
  const nameInput = $("regName");
  const emailInput = $("regEmail");
  const cardInput = $("regStudentCard");
  const cardPreview = $("regStudentCardPreview");
  const roleInputs = document.querySelectorAll('input[name="registerRole"]');

  let uploadedStudentCardDataUrl = "";

  function toggleRoleFields() {
    const selectedRole = document.querySelector('input[name="registerRole"]:checked')?.value || "student";
    const isStudent = selectedRole === "student";

    if (studentVerifyBox) {
      studentVerifyBox.classList.toggle("hidden", !isStudent);
    }
    if (companyVerifyBox) {
      companyVerifyBox.classList.toggle("hidden", isStudent);
    }

    if (nameLabel) {
      nameLabel.textContent = isStudent ? "氏名（学生の場合は本名）" : "氏名";
    }
    if (nameInput) {
      nameInput.placeholder = isStudent ? "例：山田 太郎" : "例：田中 太郎";
    }

    if (emailLabel) {
      emailLabel.textContent = isStudent ? "メールアドレス（学生は学校メール推奨）" : "メールアドレス";
    }
    if (emailInput) {
      emailInput.placeholder = isStudent ? "例：taro@example.ac.jp" : "例：company@example.com";
    }
  }

  roleInputs.forEach(radio => radio.addEventListener("change", toggleRoleFields));
  toggleRoleFields();

  cardInput?.addEventListener("change", async () => {
    const file = cardInput.files?.[0];
    const errorEl = $("registerError");
    if (!file) {
      uploadedStudentCardDataUrl = "";
      if (cardPreview) cardPreview.innerHTML = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      if (errorEl) {
        errorEl.textContent = "学生証画像のサイズは5MB以下にしてください。";
        errorEl.classList.remove("hidden");
      }
      cardInput.value = "";
      uploadedStudentCardDataUrl = "";
      if (cardPreview) cardPreview.innerHTML = "";
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (!isSafeImageSrc(dataUrl)) {
        throw new Error("JPG / PNG / WebP などの画像ファイルを選択してください。");
      }
      uploadedStudentCardDataUrl = dataUrl;
      if (cardPreview) {
        cardPreview.innerHTML = `<img src="${escapeHtml(dataUrl)}" alt="学生証プレビュー">`;
      }
      errorEl?.classList.add("hidden");
    } catch (err) {
      uploadedStudentCardDataUrl = "";
      if (cardPreview) cardPreview.innerHTML = "";
      if (errorEl) {
        errorEl.textContent = err.message;
        errorEl.classList.remove("hidden");
      }
    }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const role = document.querySelector('input[name="registerRole"]:checked')?.value || "student";
    const name = $("regName")?.value.trim() || "";
    const email = $("regEmail").value.trim();
    const password = $("regPassword").value;
    const passwordConfirm = $("regPasswordConfirm").value;
    const errorEl = $("registerError");

    errorEl.classList.add("hidden");
    errorEl.textContent = "";

    if (password !== passwordConfirm) {
      errorEl.textContent = "パスワードが一致しません。もう一度ご確認ください。";
      errorEl.classList.remove("hidden");
      return;
    }

    if (password.length < 4) {
      errorEl.textContent = "パスワードは4文字以上で入力してください。";
      errorEl.classList.remove("hidden");
      return;
    }

    if (role === "student") {
      const school = $("regSchool")?.value.trim() || "";
      const dept = $("regDept")?.value.trim() || "";
      const studentId = $("regStudentId")?.value.trim() || "";
      const confirmed = Boolean($("regStudentConfirm")?.checked);

      const check = evaluateStudentVerification({
        email,
        school,
        dept,
        studentId,
        studentCardImage: uploadedStudentCardDataUrl,
        confirmed
      });

      if (!check.isVerified) {
        errorEl.textContent = "学生と判断できません。学校メールアドレス（.ac.jp / .ed.jp 等）を入力するか、学校名・学科・学籍番号と学生証画像を提示して在籍確認にチェックを入れてください。";
        errorEl.classList.remove("hidden");
        return;
      }

      const studentAccount = {
        role: "student",
        email,
        password,
        name: name || "新規学生ユーザー",
        school,
        dept,
        studentId,
        studentCardImage: uploadedStudentCardDataUrl,
        skills: data.student.skills || "",
        pr: data.student.pr || "",
        isStudentVerified: true,
        verificationMethod: check.method
      };

      if (USE_DB_AUTH) {
        const ok = await sendRegisterToDB(studentAccount, errorEl);
        if (!ok) return;
      } else {
        if (data.students.some(acc => acc.email === email)) {
          errorEl.textContent = "このメールアドレスは既に登録されています。";
          errorEl.classList.remove("hidden");
          return;
        }
        data.students.push(studentAccount);
      }

      if (!data.students.some(acc => acc.email === email)) {
        data.students.push(studentAccount);
      }

      data.student = {
        ...data.student,
        email,
        name: studentAccount.name,
        school: school || data.student.school,
        dept: dept || data.student.dept,
        studentId: studentId || "",
        studentCardImage: uploadedStudentCardDataUrl,
        isStudentVerified: true,
        verificationMethod: check.method
      };

      saveData();
      alert(`学生確認が完了しました（${check.method}）。ログイン画面からログインしてください。`);
      location.href = "student-login.html";
      return;
    }

    const companyName = $("regCompanyName")?.value.trim() || "";
    const corporateNumber = $("regCorporateNumber")?.value.trim() || "";
    const website = $("regCompanyUrl")?.value.trim() || "";
    const address = $("regCompanyAddress")?.value.trim() || "";
    const confirmed = Boolean($("regCompanyConfirm")?.checked);

    if (website && !isSafeUrl(website)) {
      errorEl.textContent = "企業公式WebサイトURLは http:// または https:// で始まる形式で入力してください（ない場合は空欄にしてください）。";
      errorEl.classList.remove("hidden");
      return;
    }

    const compCheck = evaluateCompanyVerification({
      email,
      companyName,
      corporateNumber,
      website,
      address,
      confirmed
    });

    if (!compCheck.isVerified) {
      errorEl.textContent = `企業と判断できません。${compCheck.method}。`;
      errorEl.classList.remove("hidden");
      return;
    }

    const companyAccount = {
      role: "company",
      email,
      password,
      name: companyName,
      corporateNumber,
      website,
      address,
      industry: data.company.industry || "IT・Web",
      description: data.company.description || "",
      contactName: name,
      isCompanyVerified: true,
      verificationMethod: compCheck.method
    };

    if (USE_DB_AUTH) {
      const ok = await sendRegisterToDB(companyAccount, errorEl);
      if (!ok) return;
    } else {
      if (data.companies.some(acc => acc.email === email)) {
        errorEl.textContent = "このメールアドレスは既に登録されています。";
        errorEl.classList.remove("hidden");
        return;
      }
      data.companies.push(companyAccount);
    }

    if (!data.companies.some(acc => acc.email === email)) {
      data.companies.push(companyAccount);
    }

    data.company = {
      ...data.company,
      email,
      name: companyName,
      corporateNumber,
      website,
      address,
      contact: name ? `担当：${name}` : data.company.contact,
      isCompanyVerified: true,
      verificationMethod: compCheck.method
    };

    saveData();
    alert(`企業実在確認が完了しました（${compCheck.method}）。ログイン画面からログインしてください。`);
    location.href = "company-login.html";
  });
}

// ========================================
// プロフィール画面
// ========================================
function setupProfile() {
  if (!requireRole()) return;

  const homePage = data.role === "student" ? "student.html" : "company.html";
  if ($("profileHome")) $("profileHome").href = homePage;
  if ($("profileBack")) $("profileBack").href = homePage;

  const target = $("profileBody");
  if (!target) return;

  if (data.role === "student") {
    const p = data.student;
    const safeCardImg = isSafeImageSrc(p.studentCardImage) ? escapeHtml(p.studentCardImage) : "";
    const payout = p.payoutAccount || {};
    const accountReady = hasPayoutAccountRegistered(p);

    target.innerHTML = `
      <div class="profile-head">
        <div class="profile-avatar">学</div>
        <div>
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <h1 style="margin: 0;">${escapeHtml(p.name)}</h1>
            ${renderStudentVerifyBadge(p)}
          </div>
          <p class="muted" style="margin: 6px 0 0;">${escapeHtml(p.school)} / ${escapeHtml(p.dept)}${p.studentId ? `（学籍番号：${escapeHtml(p.studentId)}）` : ""}</p>
        </div>
      </div>

      <div class="profile-grid">
        <div class="profile-field">
          <strong>学生確認ステータス</strong>
          <div>${escapeHtml(p.verificationMethod || (p.isStudentVerified ? "学生認証済み" : "未確認"))}</div>
        </div>
        <div class="profile-field">
          <strong>登録メールアドレス</strong>
          <div>${escapeHtml(p.email || "未設定")}</div>
        </div>
        <div class="profile-field">
          <strong>報酬受取口座</strong>
          <div>${
            accountReady
              ? `${escapeHtml(payout.bankName)} ${escapeHtml(payout.branchName)}（${escapeHtml(payout.accountType)}・${escapeHtml(payout.accountHolder)}）`
              : `<span class="muted">未登録（設定画面から登録可能）</span>`
          }</div>
        </div>
        <div class="profile-field">
          <strong>得意分野・スキル</strong>
          <div>${escapeHtml(p.skills)}</div>
        </div>
        <div class="profile-field" style="grid-column: 1 / -1;">
          <strong>自己PR</strong>
          <div style="white-space: pre-wrap;">${escapeHtml(p.pr)}</div>
        </div>
        <div class="profile-field" style="grid-column: 1 / -1;">
          <strong>提示済み学生証</strong>
          ${
            safeCardImg
              ? `<div style="margin-top: 8px;"><img src="${safeCardImg}" alt="提示済み学生証" style="max-width: 320px; width: 100%; max-height: 200px; object-fit: contain; border-radius: 8px; border: 1px solid #ddd; background: #fff;"></div>`
              : `<div class="muted">未提示（設定画面から学生証画像をアップロードできます）</div>`
          }
        </div>
      </div>

      <div style="margin-top: 24px;">
        <a class="detail-button" href="setting.html">プロフィール・学生証情報を編集する</a>
      </div>
    `;
  } else {
    const p = data.company;
    const safeSite = isSafeUrl(p.website) ? escapeHtml(p.website) : "";

    target.innerHTML = `
      <div class="profile-head">
        <div class="profile-avatar company-avatar">企</div>
        <div>
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <h1 style="margin: 0;">${escapeHtml(p.name)}</h1>
            ${renderCompanyVerifyBadge(p)}
          </div>
          <p class="muted" style="margin: 6px 0 0;">${escapeHtml(p.industry)}${p.corporateNumber ? `（法人番号：${escapeHtml(p.corporateNumber)}）` : ""}</p>
        </div>
      </div>

      <div class="profile-grid">
        <div class="profile-field">
          <strong>企業確認ステータス</strong>
          <div>${escapeHtml(p.verificationMethod || (p.isCompanyVerified ? "企業認証済み" : "未確認"))}</div>
        </div>
        <div class="profile-field">
          <strong>法人番号（13桁）</strong>
          <div>${escapeHtml(p.corporateNumber || "未登録")}</div>
        </div>
        <div class="profile-field">
          <strong>所在地</strong>
          <div>${escapeHtml(p.address || "未登録")}</div>
        </div>
        <div class="profile-field">
          <strong>公式Webサイト</strong>
          <div>${safeSite ? `<a href="${safeSite}" target="_blank" rel="noopener noreferrer" style="color: #c71919; text-decoration: underline;">${safeSite}</a>` : "なし（未登録）"}</div>
        </div>
        <div class="profile-field">
          <strong>企業説明</strong>
          <div style="white-space: pre-wrap;">${escapeHtml(p.description)}</div>
        </div>
        <div class="profile-field">
          <strong>担当者連絡先</strong>
          <div>${escapeHtml(p.contact)}</div>
        </div>
      </div>

      <div style="margin-top: 24px;">
        <a class="detail-button" href="setting.html">企業情報・法人番号を編集する</a>
      </div>
    `;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  applyRoleTheme();

  const page = document.body.dataset.page;

  if (!page) {
    setupLoginPages();
    setupRegisterPages();
  }
  if (page === "student") setupStudent();
  if (page === "company") setupCompany();
  if (page === "job-detail") setupDetail();
  if (page === "post-job") setupPostJob();
  if (page === "settings") setupSettings();
  if (page === "profile") setupProfile();
  if (page === "notifications") setupNotifications();
  if (page === "help") setupHelp();
  if (page === "pending") setupPending();
  if (page === "applicants") setupApplicants();
  if (page === "student-applications") setupStudentApplications();
  if (page === "submissions") setupSubmissions();
  if (page === "revision-request") setupRevisionRequest();
  if (page === "submit-work") setupSubmitWork();
  if (page === "reports") setupReports();
  if (page === "admin-payout") setupAdminPayout();
});

// ========================================
// 設定画面の制御（タブ切り替え・データ保存）
// ========================================
function setupSettings() {
  if (!requireRole()) return;

  const bodyEl = $("settingsBody");
  const homePage = data.role === "student" ? "student.html" : "company.html";
  if ($("settingsHome")) $("settingsHome").href = homePage;
  if ($("settingsBack")) $("settingsBack").href = homePage;

  const payoutTab = $("payoutSettingTab") || document.querySelector('.setting-tab[data-setting="payout"]');
  if (payoutTab && data.role !== "student") {
    payoutTab.classList.add("hidden");
  }

  function renderSettingTab(tabName) {
    if (!bodyEl) return;

    if (tabName === "payout" && data.role !== "student") {
      tabName = "profile";
    }

    if (tabName === "profile") {
      if (data.role === "student") {
        let currentCardDataUrl = isSafeImageSrc(data.student.studentCardImage) ? data.student.studentCardImage : "";

        bodyEl.innerHTML = `
          <div class="setting-group">
            <h2>プロフィール・学生証認証設定</h2>
            <div>${renderStudentVerifyBadge(data.student)} <span class="muted" style="font-size: 13px; margin-left: 8px;">${escapeHtml(data.student.verificationMethod || "")}</span></div>
            <form id="profileForm" class="form">
              <label>氏名
                <input type="text" id="pName" value="${escapeHtml(data.student.name || "")}" required>
              </label>
              <label>学校名
                <input type="text" id="pSchool" value="${escapeHtml(data.student.school || "")}" required>
              </label>
              <label>学科名
                <input type="text" id="pDept" value="${escapeHtml(data.student.dept || "")}" required>
              </label>
              <label>学籍番号
                <input type="text" id="pStudentId" value="${escapeHtml(data.student.studentId || "")}" placeholder="例：2501001" required>
              </label>
              <label>学生証の提示（表面画像：JPG / PNG / WebP・5MB以下）
                <input type="file" id="pStudentCard" accept="image/*">
              </label>
              <div id="pStudentCardPreview" class="preview">
                ${currentCardDataUrl ? `<img src="${escapeHtml(currentCardDataUrl)}" alt="学生証プレビュー">` : ""}
              </div>
              ${
                currentCardDataUrl
                  ? `<button type="button" id="clearStudentCardBtn" class="action-button secondary" style="width: max-content; padding: 8px 14px;">学生証画像を削除する</button>`
                  : ""
              }
              <label class="setting-row">
                <span>現在在籍中の学生であることを確認・申告します</span>
                <input type="checkbox" id="pStudentConfirm" ${data.student.isStudentVerified ? "checked" : ""}>
              </label>
              <label>スキル・使用技術
                <input type="text" id="pSkills" value="${escapeHtml(data.student.skills || "")}">
              </label>
              <label>自己PR
                <textarea id="pPr" rows="4">${escapeHtml(data.student.pr || "")}</textarea>
              </label>
              <button type="submit" class="ok-button">保存して学生認証を更新する</button>
            </form>
          </div>
        `;

        const pCardInput = $("pStudentCard");
        const pCardPreview = $("pStudentCardPreview");

        pCardInput?.addEventListener("change", async () => {
          const file = pCardInput.files?.[0];
          if (!file) return;
          if (file.size > 5 * 1024 * 1024) {
            alert("学生証画像のサイズは5MB以下にしてください。");
            pCardInput.value = "";
            return;
          }
          try {
            const dataUrl = await readFileAsDataUrl(file);
            if (!isSafeImageSrc(dataUrl)) {
              throw new Error("JPG / PNG / WebP などの画像ファイルを選択してください。");
            }
            currentCardDataUrl = dataUrl;
            if (pCardPreview) {
              pCardPreview.innerHTML = `<img src="${escapeHtml(dataUrl)}" alt="学生証プレビュー">`;
            }
          } catch (err) {
            alert(err.message);
          }
        });

        $("clearStudentCardBtn")?.addEventListener("click", () => {
          currentCardDataUrl = "";
          if (pCardInput) pCardInput.value = "";
          if (pCardPreview) pCardPreview.innerHTML = "";
        });

        $("profileForm")?.addEventListener("submit", e => {
          e.preventDefault();
          const name = $("pName").value.trim();
          const school = $("pSchool").value.trim();
          const dept = $("pDept").value.trim();
          const studentId = $("pStudentId").value.trim();
          const confirmed = $("pStudentConfirm").checked;

          const check = evaluateStudentVerification({
            email: data.student.email,
            school,
            dept,
            studentId,
            studentCardImage: currentCardDataUrl,
            confirmed
          });

          data.student.name = name;
          data.student.school = school;
          data.student.dept = dept;
          data.student.studentId = studentId;
          data.student.studentCardImage = currentCardDataUrl;
          data.student.skills = $("pSkills").value.trim();
          data.student.pr = $("pPr").value.trim();
          data.student.isStudentVerified = check.isVerified;
          data.student.verificationMethod = check.method;

          const acc = data.students.find(s => s.email === data.student.email);
          if (acc) {
            acc.name = name;
            acc.school = school;
            acc.dept = dept;
            acc.studentId = studentId;
            acc.studentCardImage = currentCardDataUrl;
            acc.isStudentVerified = check.isVerified;
            acc.verificationMethod = check.method;
          }

          saveData();
          alert(`プロフィールを保存しました（学生ステータス：${check.isVerified ? "認証済み" : "未確認"}）。`);
          renderSettingTab("profile");
        });
      } else {
        bodyEl.innerHTML = `
          <div class="setting-group">
            <h2>プロフィール・企業実在認証設定</h2>
            <div>${renderCompanyVerifyBadge(data.company)} <span class="muted" style="font-size: 13px; margin-left: 8px;">${escapeHtml(data.company.verificationMethod || "")}</span></div>
            <form id="profileForm" class="form">
              <label>企業名（登記上の正式名称）
                <input type="text" id="cName" value="${escapeHtml(data.company.name || "")}" required>
              </label>
              <label>法人番号（13桁・半角数字${STRICT_CORPORATE_NUMBER_CHECK ? "" : "／現在チェック緩和中"}）
                <input type="text" id="cCorpNum" maxlength="13" inputmode="numeric" value="${escapeHtml(data.company.corporateNumber || "")}" placeholder="例：1000012010001" ${STRICT_CORPORATE_NUMBER_CHECK ? "required" : ""}>
              </label>
              <label>登記上の所在地
                <input type="text" id="cAddress" value="${escapeHtml(data.company.address || "")}" placeholder="例：長野県長野市〇〇1-2-3" ${ENFORCE_COMPANY_VERIFICATION ? "required" : ""}>
              </label>
              <label>企業公式WebサイトURL（ある場合）
                <input type="url" id="cWebsite" value="${escapeHtml(data.company.website || "")}" placeholder="例：https://example.co.jp（ない場合は空欄可）">
              </label>
              <label class="setting-row">
                <span>実在する法人・事業者であり、案件掲載権限を有することを申告します</span>
                <input type="checkbox" id="cConfirm" ${data.company.isCompanyVerified ? "checked" : ""}>
              </label>
              <label>業種
                <input type="text" id="cIndustry" value="${escapeHtml(data.company.industry || "")}">
              </label>
              <label>企業説明
                <textarea id="cDesc" rows="4">${escapeHtml(data.company.description || "")}</textarea>
              </label>
              <label>担当者連絡先
                <input type="text" id="cContact" value="${escapeHtml(data.company.contact || "")}">
              </label>
              <button type="submit" class="ok-button">保存して企業認証を更新する</button>
            </form>
          </div>
        `;

        $("profileForm")?.addEventListener("submit", e => {
          e.preventDefault();
          const name = $("cName").value.trim();
          const corporateNumber = $("cCorpNum").value.trim();
          const address = $("cAddress").value.trim();
          const website = $("cWebsite").value.trim();
          const confirmed = $("cConfirm").checked;

          if (website && !isSafeUrl(website)) {
            alert("企業公式WebサイトURLは http:// または https:// で始まる形式で入力してください（ない場合は空欄にしてください）。");
            return;
          }

          const compCheck = evaluateCompanyVerification({
            email: data.company.email,
            companyName: name,
            corporateNumber,
            website,
            address,
            confirmed
          });

          data.company.name = name;
          data.company.corporateNumber = corporateNumber;
          data.company.address = address;
          data.company.website = website;
          data.company.industry = $("cIndustry").value.trim();
          data.company.description = $("cDesc").value.trim();
          data.company.contact = $("cContact").value.trim();
          data.company.isCompanyVerified = compCheck.isVerified;
          data.company.verificationMethod = compCheck.method;

          const acc = data.companies.find(c => c.email === data.company.email);
          if (acc) {
            acc.name = name;
            acc.corporateNumber = corporateNumber;
            acc.address = address;
            acc.website = website;
            acc.isCompanyVerified = compCheck.isVerified;
            acc.verificationMethod = compCheck.method;
          }

          saveData();
          alert(`企業情報を保存しました（企業ステータス：${compCheck.isVerified ? "認証済み" : "未確認"}）。`);
          renderSettingTab("profile");
        });
      }

    } else if (tabName === "payout") {
      const payout = data.student.payoutAccount || {};
      (async () => {
        const subs = await fetchSubmissionsList();
        const myConfirmedSubs = subs.filter(
          s => s.studentName === data.student.name && (
            s.status === "確認済み" ||
            s.payoutStatus === "報酬確定（本部へ入金待ち）" ||
            s.payoutStatus === "本部へ入金確認中（学生振込待ち）" ||
            s.payoutStatus === "報酬確定（振込待ち）" ||
            s.payoutStatus === "支払済み"
          )
        );
        const totalConfirmedReward = myConfirmedSubs.reduce((sum, s) => sum + Number(s.reward || 0), 0);

        bodyEl.innerHTML = `
          <div class="setting-group">
            <h2>報酬受取口座・受取状況</h2>
            <div class="verify-box" style="margin-bottom: 16px;">
              <div class="verify-box-title">確定済み報酬の合計（学コン本部経由で振込）</div>
              <div style="font-size: 20px; font-weight: bold; color: #c71919;">¥${totalConfirmedReward.toLocaleString()}</div>
              <div class="muted" style="font-size: 12px;">※企業検収および企業から本部への入金確認後に、本部より登録口座へ振り込まれます。</div>
            </div>
            <form id="payoutForm" class="form">
              <label>金融機関名
                <input type="text" id="payBankName" value="${escapeHtml(payout.bankName || "")}" placeholder="例：長野銀行" required>
              </label>
              <label>支店名
                <input type="text" id="payBranchName" value="${escapeHtml(payout.branchName || "")}" placeholder="例：坂城支店" required>
              </label>
              <label>口座種別
                <select id="payAccountType">
                  <option value="普通" ${payout.accountType !== "当座" ? "selected" : ""}>普通</option>
                  <option value="当座" ${payout.accountType === "当座" ? "selected" : ""}>当座</option>
                </select>
              </label>
              <label>口座番号（7桁）
                <input type="text" id="payAccountNumber" maxlength="8" inputmode="numeric" value="${escapeHtml(payout.accountNumber || "")}" placeholder="例：1234567" required>
              </label>
              <label>口座名義（カタカナ）
                <input type="text" id="payAccountHolder" value="${escapeHtml(payout.accountHolder || "")}" placeholder="例：ヤマダ タロウ" required>
              </label>
              <button type="submit" class="ok-button">報酬受取口座を保存する</button>
            </form>
          </div>
        `;

        $("payoutForm")?.addEventListener("submit", e => {
          e.preventDefault();
          const bankName = $("payBankName").value.trim();
          const branchName = $("payBranchName").value.trim();
          const accountType = $("payAccountType").value;
          const accountNumber = $("payAccountNumber").value.trim();
          const accountHolder = $("payAccountHolder").value.trim();

          if (!/^\d{4,8}$/.test(accountNumber)) {
            alert("口座番号は4〜8桁の半角数字で入力してください。");
            return;
          }

          data.student.payoutAccount = {
            bankName,
            branchName,
            accountType,
            accountNumber,
            accountHolder
          };
          saveData();
          alert("報酬受取口座を保存しました！");
          renderSettingTab("payout");
        });
      })();

    } else if (tabName === "notice") {
      const noticeSettings = data.settings?.notice || { email: true, push: false };
      bodyEl.innerHTML = `
        <div class="setting-group">
          <h2>通知設定</h2>
          <form id="noticeForm" class="form">
            <label class="setting-row">
              <span>メール通知を受け取る</span>
              <input type="checkbox" id="noticeEmail" ${noticeSettings.email ? "checked" : ""}>
            </label>
            <label class="setting-row">
              <span>ブラウザプッシュ通知</span>
              <input type="checkbox" id="noticePush" ${noticeSettings.push ? "checked" : ""}>
            </label>
            <p id="noticeError" class="error hidden"></p>
            <button type="submit" class="ok-button">保存する</button>
          </form>
        </div>
      `;

      $("noticeForm")?.addEventListener("submit", e => {
        e.preventDefault();

        const isEmailChecked = $("noticeEmail").checked;
        const isPushChecked = $("noticePush").checked;
        const errorEl = $("noticeError");

        if (!isEmailChecked && !isPushChecked) {
          if (errorEl) {
            errorEl.textContent = "メール通知またはブラウザプッシュ通知のいずれかに必ずチェックを入れてください。";
            errorEl.classList.remove("hidden");
          }
          return;
        }

        if (errorEl) {
          errorEl.classList.add("hidden");
          errorEl.textContent = "";
        }

        if (!data.settings) data.settings = {};
        data.settings.notice = {
          email: isEmailChecked,
          push: isPushChecked
        };
        saveData();
        alert("通知設定を保存しました。");
      });

    } else if (tabName === "account") {
      bodyEl.innerHTML = `
        <div class="setting-group">
          <h2>アカウント設定</h2>
          <form id="accountForm" class="form">
            <label>現在のパスワード
              <input type="password" id="currentPassword" required>
            </label>
            <label>新しいパスワード（変更する場合）
              <input type="password" id="newPassword">
            </label>
            <button type="submit" class="ok-button">パスワードを更新する</button>
          </form>
        </div>
      `;

      $("accountForm")?.addEventListener("submit", e => {
        e.preventDefault();
        const curPass = $("currentPassword").value;
        const newPass = $("newPassword").value;

        const accounts = data.role === "student" ? data.students : data.companies;
        if (accounts.length > 0) {
          if (accounts[0].password === curPass) {
            if (newPass) {
              if (newPass.length < 4) {
                alert("新しいパスワードは4文字以上で入力してください。");
                return;
              }
              accounts[0].password = newPass;
              saveData();
              alert("パスワードを更新しました。");
              $("accountForm").reset();
            } else {
              alert("新しいパスワードが入力されていません。");
            }
          } else {
            alert("現在のパスワードが間違っています。");
          }
        }
      });

    } else if (tabName === "privacy") {
      const isPublic = data.settings?.privacy ?? true;
      bodyEl.innerHTML = `
        <div class="setting-group">
          <h2>公開設定</h2>
          <form id="privacyForm" class="form">
            <label class="setting-row">
              <span>企業検索にプロフィールを表示する</span>
              <input type="checkbox" id="profilePublic" ${isPublic ? "checked" : ""}>
            </label>
            <button type="submit" class="ok-button">保存する</button>
          </form>
        </div>
      `;

      $("privacyForm")?.addEventListener("submit", e => {
        e.preventDefault();
        if (!data.settings) data.settings = {};
        data.settings.privacy = $("profilePublic").checked;
        saveData();
        alert("公開設定を保存しました。");
      });
    }
  }

  document.querySelectorAll(".setting-tab[data-setting]").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".setting-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      renderSettingTab(tab.dataset.setting);
    });
  });

  $("settingsLogout")?.addEventListener("click", () => {
    if (confirm("本当にログアウトしますか？")) {
      logout();
    }
  });

  const params = new URLSearchParams(location.search);
  const requestedTab = params.get("tab");
  const initialTab =
    requestedTab === "payout" && data.role === "student" ? "payout" : "profile";

  document.querySelectorAll(".setting-tab[data-setting]").forEach(t => {
    t.classList.toggle("active", t.dataset.setting === initialTab);
  });

  renderSettingTab(initialTab);
}

async function setupApplicants() {
  if (!requireRole("company")) return;

  const target = $("applicantBody") || document.querySelector(".simple-page");
  if (!target) return;

  const myCompanyName = data.company.name;
  const myApplications = await fetchApplicationsList({ company: myCompanyName });

  const contentArea = target.querySelector(".simple-box") || target;

  if (myApplications.length === 0) {
    contentArea.innerHTML = `
      <h2>現在の応募</h2>
      <p class="muted">現在、学生からの応募はありません。</p>
    `;
    return;
  }

  contentArea.innerHTML = `
    <h2>現在の応募 (${myApplications.length}件)</h2>
    <div class="job-list" style="margin-top: 16px;">
      ${myApplications.map(app => `
        <article class="job-card" style="cursor: default;">
          <span class="tag">応募受付</span>
          <h3>${escapeHtml(app.jobTitle)}</h3>
          <div class="job-company" style="margin-top: 8px;"><strong>応募者:</strong> ${escapeHtml(app.studentName)} (${escapeHtml(app.studentSchool)}${escapeHtml(app.studentDept)})</div>
          <div class="muted" style="font-size: 0.9rem; margin-top: 4px;"><strong>スキル:</strong> ${escapeHtml(app.studentSkills)}</div>
          <div class="deadline" style="margin-top: 8px;">応募日：${escapeHtml(app.appliedAt)}</div>
        </article>
      `).join("")}
    </div>
  `;
}

// ========================================
// 修正依頼専用画面 (revision-request.html)
// ========================================
async function setupRevisionRequest() {
  if (!requireRole("company")) return;

  const params = new URLSearchParams(location.search);
  const subId = params.get("id") || "";
  const infoEl = $("revisionTargetInfo");
  const form = $("revisionForm");
  const errorEl = $("revisionError");
  const submitBtn = $("revisionSubmitBtn");

  if (!form || !subId) {
    if (infoEl) infoEl.textContent = "対象の制作物が見つかりません。";
    form?.classList.add("hidden");
    return;
  }

  let submissions = Array.isArray(data.submissions) ? [...data.submissions] : [];
  let targetSub = submissions.find(s => String(s.id) === String(subId));
  if (!targetSub && USE_DB_SUBMISSIONS) {
    submissions = await fetchSubmissionsList(data.company.name);
    targetSub = submissions.find(s => String(s.id) === String(subId));
  }

  if (!targetSub) {
    if (infoEl) infoEl.textContent = "対象の制作物が見つかりません。制作物確認画面からやり直してください。";
    form.classList.add("hidden");
    return;
  }

  if (infoEl) {
    infoEl.textContent = `案件：${targetSub.jobTitle} ／ 提出者：${targetSub.studentName}（提出日：${targetSub.submittedAt || "-"}）`;
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const category = $("revisionCategory")?.value || "その他";
    const deadline = $("revisionDeadline")?.value || "";
    const comment = ($("revisionComment")?.value || "").trim();

    if (!comment) {
      if (errorEl) {
        errorEl.textContent = "修正指示・コメントを入力してください。";
        errorEl.classList.remove("hidden");
      }
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "送信中...";
    }

    const nextStatus = "修正依頼";
    const nextPayoutStatus = "未確定（修正対応中）";

    if (!Array.isArray(data.submissions)) data.submissions = [];
    const idx = data.submissions.findIndex(s => String(s.id) === String(subId));
    const updated = {
      ...(idx >= 0 ? data.submissions[idx] : targetSub),
      status: nextStatus,
      payoutStatus: nextPayoutStatus,
      revisionCategory: category,
      revisionDeadline: deadline,
      revisionComment: comment
    };
    if (idx >= 0) data.submissions[idx] = updated;
    else data.submissions.unshift(updated);
    saveData();

    if (USE_DB_SUBMISSIONS) {
      try {
        await fetchWithTimeout("update_submission_status.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: subId,
            status: nextStatus,
            payoutStatus: nextPayoutStatus,
            revisionComment: `[${category}${deadline ? ` / 期限:${deadline}` : ""}] ${comment}`,
            revisionDeadline: deadline || null
          })
        }, 5000);
      } catch (err) {
        console.warn("修正依頼DB更新失敗:", err);
      }
    }

    try {
      await addNotification({
        targetRole: "student",
        targetName: targetSub.studentName,
        text: `【修正依頼】案件「${targetSub.jobTitle}」に修正依頼が届きました（${category}${deadline ? `・期限:${deadline}` : ""}）：${comment}`
      });
    } catch (err) {
      console.warn("修正依頼通知送信失敗:", err);
    }

    alert("修正依頼を送信しました。");
    location.href = "seisaku-kakunin.html";
  });
}

// ========================================
// 管理者向け：学生への報酬振込完了処理
// ========================================
async function completeStudentPayoutByAdmin(submissionOrId) {
  data = loadData();
  const subId = typeof submissionOrId === "object" && submissionOrId !== null
    ? submissionOrId.id
    : submissionOrId;

  if (!subId) {
    return { success: false, message: "対象の提出物IDが指定されていません。" };
  }

  let item = (Array.isArray(data.submissions) ? data.submissions : []).find(
    s => String(s.id) === String(subId)
  );

  if (!item && USE_DB_SUBMISSIONS) {
    const dbSubs = await fetchSubmissionsList();
    item = dbSubs.find(s => String(s.id) === String(subId));
  }

  if (!item && typeof submissionOrId === "object" && submissionOrId !== null) {
    item = { ...submissionOrId };
  }

  if (!item) {
    return { success: false, message: "対象の提出物が見つかりません。" };
  }

  const nextStatus = item.status || "確認済み";
  const nextPayoutStatus = "支払済み";
  const rewardAmount = Number(item.reward || 0);
  const acc = data.student?.name === item.studentName ? data.student?.payoutAccount : null;
  const accSummary = acc && acc.bankName
    ? `（振込先：${acc.bankName} ${acc.branchName} ${acc.accountType}）`
    : "";

  if (!Array.isArray(data.submissions)) data.submissions = [];
  const storedIndex = data.submissions.findIndex(s => String(s.id) === String(subId));
  const updatedItem = {
    ...item,
    status: nextStatus,
    payoutStatus: nextPayoutStatus
  };
  if (storedIndex >= 0) {
    data.submissions[storedIndex] = updatedItem;
  } else {
    data.submissions.unshift(updatedItem);
  }
  saveData();

  let dbUpdated = false;
  let dbMessage = "";
  if (USE_DB_SUBMISSIONS) {
    try {
      const res = await fetchWithTimeout("update_submission_status.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: subId,
          status: nextStatus,
          payoutStatus: nextPayoutStatus
        })
      }, 5000);
      const result = await res.json();
      dbUpdated = Boolean(res.ok && result.success);
      dbMessage = result.message || "";
    } catch (err) {
      console.error("管理者振込完了DB更新エラー:", err);
      dbMessage = "DB通信に失敗しました。";
    }
  }

  await addNotification({
    targetRole: "student",
    targetName: item.studentName,
    text: `【報酬振込完了】案件「${item.jobTitle}」の報酬 ¥${rewardAmount.toLocaleString()} が学コン本部から振り込まれました${accSummary}。`
  });

  if (item.company) {
    await addNotification({
      targetRole: "company",
      targetName: item.company,
      text: `【取引完了】案件「${item.jobTitle}」の報酬（¥${rewardAmount.toLocaleString()}）の学生への振込が完了しました。お取引ありがとうございました。`
    });
  }

  return {
    success: true,
    dbUpdated,
    dbMessage,
    submission: updatedItem
  };
}

window.GakuconAdminPayout = {
  completeStudentPayout: completeStudentPayoutByAdmin
};

// ========================================
// 制作物確認・報酬確定画面（企業：銀行振込による本部仲介＋報酬通知）
// ========================================
function setupSubmissions() {
  if (!requireRole("company")) return;

  const target = $("submissionsList");
  if (!target) return;

  const searchInput = $("submissionSearch");
  let submissionsCache = Array.isArray(data.submissions) ? [...data.submissions] : [];
  let isUpdatingSubmission = false;

  function notifyStudentWithAccountCheck(studentName, text) {
    addNotification({
      targetRole: "student",
      targetName: studentName,
      text
    }).catch(() => {});

    const isSameStudent = data.student && data.student.name === studentName;
    const accountReady = isSameStudent ? hasPayoutAccountRegistered(data.student) : true;
    if (isSameStudent && !accountReady) {
      addNotification({
        targetRole: "student",
        targetName: studentName,
        text: "【口座登録のお願い】報酬を受け取るため、設定画面の「報酬受取口座」から振込先口座を登録してください。"
      }).catch(() => {});
    }
  }

  function saveLocalSubmission(subId, nextStatus, nextPayoutStatus) {
    const item = submissionsCache.find(s => String(s.id) === String(subId));
    if (item) {
      item.status = nextStatus;
      item.payoutStatus = nextPayoutStatus;
    }
    if (!Array.isArray(data.submissions)) data.submissions = [];
    const stored = data.submissions.find(s => String(s.id) === String(subId));
    if (stored) {
      stored.status = nextStatus;
      stored.payoutStatus = nextPayoutStatus;
    } else if (item) {
      data.submissions.unshift({ ...item });
    }
    saveData();
  }

  async function updateSubmissionPayment(subId, { status, payoutStatus, alertMsg, notifyText, studentName }, triggerBtn = null) {
    if (isUpdatingSubmission) return;
    const item = submissionsCache.find(s => String(s.id) === String(subId));
    if (!item) return;

    const nextStatus = status ?? item.status;
    const nextPayoutStatus = payoutStatus ?? item.payoutStatus;
    const targetStudent = studentName || item.studentName;
    const prevBtnText = triggerBtn ? triggerBtn.textContent : "";

    isUpdatingSubmission = true;
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = "処理中...";
    }

    try {
      saveLocalSubmission(subId, nextStatus, nextPayoutStatus);
      render();

      if (USE_DB_SUBMISSIONS) {
        try {
          const res = await fetchWithTimeout("update_submission_status.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: subId, status: nextStatus, payoutStatus: nextPayoutStatus })
          }, 5000);
          const result = await res.json();
          if (!res.ok || !result.success) {
            if (notifyText) notifyStudentWithAccountCheck(targetStudent, notifyText);
            alert(`${result.message || "DB更新に失敗しました"}。画面・ブラウザ側には反映しました。`);
            return;
          }
          if (notifyText) notifyStudentWithAccountCheck(targetStudent, notifyText);
          if (alertMsg) alert(alertMsg);
          return;
        } catch (err) {
          if (notifyText) notifyStudentWithAccountCheck(targetStudent, notifyText);
          alert("DB通信に失敗したため、画面・ブラウザ側のみ更新しました。");
          return;
        }
      }

      if (notifyText) notifyStudentWithAccountCheck(targetStudent, notifyText);
      if (alertMsg) alert(alertMsg);
    } finally {
      isUpdatingSubmission = false;
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = prevBtnText;
      }
    }
  }

  function render() {
    const q = (searchInput?.value || "").trim().toLowerCase();

    const list = submissionsCache.filter(sub => {
      const ownCompany = sub.company === data.company.name;
      const searchable = [
        sub.jobTitle,
        sub.studentName,
        sub.studentSchool,
        sub.studentDept,
        sub.note
      ].join(" ").toLowerCase();

      return ownCompany && (!q || searchable.includes(q));
    });

    if (list.length === 0) {
      target.innerHTML = `<div class="empty">確認対象の制作物はありません。</div>`;
      return;
    }

    target.innerHTML = list.map(sub => {
      const safeUrl = isSafeUrl(sub.workUrl) ? escapeHtml(sub.workUrl) : "";
      const safeImg = isSafeImageSrc(sub.workImage) ? escapeHtml(sub.workImage) : "";
      const matchedJob = (data.jobs || []).find(j => String(j.id) === String(sub.jobId));
      const { reward: rewardAmount, fee, companyTotal } = calculatePaymentBreakdown(
        sub.reward ?? matchedJob?.reward ?? 0
      );
      const payoutStatus = sub.payoutStatus || (sub.status === "確認済み" ? "報酬確定（本部へ入金待ち）" : "未確定（企業検収後に確定）");

      const badgeStyle =
        sub.status === "確認済み"
          ? "background: #e6f4ea; color: #137333;"
          : sub.status === "修正依頼"
          ? "background: #fce8e6; color: #c5221f;"
          : "";

      const bankGuideHtml = sub.status === "確認済み"
        ? `
          <div class="verify-box" style="margin-top: 8px; background: #fffdf9; border: 1px solid #f0d9b5; padding: 10px 12px; border-radius: 8px; font-size: 13px; line-height: 1.65;">
            <div style="font-weight: bold; color: #8a4b08; margin-bottom: 4px;">🏦 学コン本部へのお振込案内</div>
            <div><strong>お振込合計金額：</strong>¥${companyTotal.toLocaleString()}（報酬 ¥${rewardAmount.toLocaleString()} ＋ 手数料 ¥${fee.toLocaleString()}）</div>
            <div><strong>振込先：</strong>${escapeHtml(HEADQUARTERS_BANK_INFO.bankName)} ${escapeHtml(HEADQUARTERS_BANK_INFO.branchName)}（${escapeHtml(HEADQUARTERS_BANK_INFO.accountType)}）${escapeHtml(HEADQUARTERS_BANK_INFO.accountNumber)}</div>
            <div><strong>口座名義：</strong>${escapeHtml(HEADQUARTERS_BANK_INFO.accountHolder)}</div>
            <div><strong>振込メモ目安：</strong>${escapeHtml(data.company.name)} ／ ${escapeHtml(sub.jobTitle)}</div>
            <div class="muted" style="font-size: 12px; margin-top: 4px;">${escapeHtml(HEADQUARTERS_BANK_INFO.transferFeeNote)}</div>
          </div>
        `
        : "";

      let paymentActionButtons = "";
      if (sub.status === "確認済み") {
        if (payoutStatus === "報酬確定（本部へ入金待ち）" || payoutStatus === "報酬確定（振込待ち）") {
          paymentActionButtons = `
            <button type="button" class="detail-button" style="background-color: #b06000;" data-report-transfer="${escapeHtml(sub.id)}">本部へ振込報告する</button>
          `;
        } else if (payoutStatus === "本部へ入金確認中（学生振込待ち）") {
          paymentActionButtons = `
            <span class="muted" style="display: inline-flex; align-items: center; padding: 8px 12px; border-radius: 8px; background: #fef7e0; color: #9a5b00; font-size: 13px; font-weight: 600;">本部にて入金確認・学生振込待ち</span>
          `;
        }
      }

      return `
        <article class="job-card" style="cursor: default;">
          <span class="tag" style="${badgeStyle}">${escapeHtml(sub.status || "確認待ち")}</span>
          <h3>${escapeHtml(sub.jobTitle)}</h3>
          <div class="job-company"><strong>提出者：</strong>${escapeHtml(sub.studentName)}（${escapeHtml(sub.studentSchool)} ${escapeHtml(sub.studentDept)}）</div>
          <div class="reward" style="margin-top: 6px;">学生報酬：¥${rewardAmount.toLocaleString()}</div>
          <div class="muted" style="font-size: 13px; margin-top: 2px;">本部手数料(${getFeePercentLabel()})：¥${fee.toLocaleString()} ／ <strong>企業支払合計：¥${companyTotal.toLocaleString()}</strong></div>
          <div class="muted" style="font-size: 13px; margin-top: 4px;"><strong>支払状況：</strong>${escapeHtml(payoutStatus)}</div>
          <div class="deadline">提出日：${escapeHtml(sub.submittedAt)}</div>

          ${bankGuideHtml}

          ${
            safeImg
              ? `<div style="margin-top: 4px;">
                   <img src="${safeImg}" alt="提出された制作物画像" style="width: 100%; max-height: 220px; object-fit: contain; border-radius: 8px; border: 1px solid #eee; background: #fafafa;">
                 </div>`
              : ""
          }

          <div style="font-size: 14px; color: #444; white-space: pre-wrap; background: #f9f9fb; padding: 10px; border-radius: 8px;">
            ${escapeHtml(sub.note || "コメントはありません。")}
          </div>

          ${
            safeUrl
              ? `<div style="font-size: 13px; word-break: break-all;">
                   <strong>制作物・Figma URL：</strong>
                   <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color: #c71919; text-decoration: underline;">${safeUrl}</a>
                 </div>`
              : (!safeImg ? `<div class="muted" style="font-size: 13px;">URL・画像の登録なし</div>` : "")
          }

          <div class="card-actions" style="flex-wrap: wrap;">
            <button type="button" class="detail-button" data-sub-status="${escapeHtml(sub.id)}" data-status="確認済み">確認済み（報酬確定）</button>
            <a class="hold-button" href="revision-request.html?id=${encodeURIComponent(sub.id)}" style="text-decoration: none; display: inline-flex; align-items: center;">修正依頼</a>
            ${paymentActionButtons}
          </div>
        </article>
      `;
    }).join("");

    target.querySelectorAll("[data-sub-status]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const subId = btn.dataset.subStatus;
        const nextStatus = btn.dataset.status;
        const item = submissionsCache.find(s => String(s.id) === String(subId));
        if (!item) return;

        const { reward: rewardAmount, fee, companyTotal } = calculatePaymentBreakdown(item.reward ?? 0);
        const nextPayoutStatus =
          nextStatus === "確認済み"
            ? (
                item.payoutStatus === "支払済み" || item.payoutStatus === "本部へ入金確認中（学生振込待ち）"
                  ? item.payoutStatus
                  : "報酬確定（本部へ入金待ち）"
              )
            : "未確定（修正対応中）";

        const notifyText = nextStatus === "確認済み"
          ? `【報酬確定】案件「${item.jobTitle}」の制作物が確認済みとなり、報酬 ¥${rewardAmount.toLocaleString()} が確定しました（企業から本部へ合計 ¥${companyTotal.toLocaleString()}／手数料 ${getFeePercentLabel()} ¥${fee.toLocaleString()} の入金手続きへ進みます）。`
          : `【修正依頼】案件「${item.jobTitle}」の提出物について修正依頼がありました。内容を確認のうえ再提出してください。`;

        await updateSubmissionPayment(subId, {
          status: nextStatus,
          payoutStatus: nextPayoutStatus,
          studentName: item.studentName,
          notifyText
        }, btn);
      });
    });

    target.querySelectorAll("[data-report-transfer]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const subId = btn.dataset.reportTransfer;
        const item = submissionsCache.find(s => String(s.id) === String(subId));
        if (!item) return;

        const { reward: rewardAmount, companyTotal } = calculatePaymentBreakdown(item.reward ?? 0);
        await updateSubmissionPayment(subId, {
          status: item.status,
          payoutStatus: "本部へ入金確認中（学生振込待ち）",
          studentName: item.studentName,
          alertMsg: `学コン本部への振込報告（合計 ¥${companyTotal.toLocaleString()}）を記録しました。`,
          notifyText: `【本部入金確認中】案件「${item.jobTitle}」について企業から本部への振込報告（合計 ¥${companyTotal.toLocaleString()}）がありました。本部での着金確認後、報酬 ¥${rewardAmount.toLocaleString()} が学生口座へ振り込まれます。`
        }, btn);

        await addNotification({
          targetRole: "admin",
          targetName: "",
          text: `【入金報告】${data.company.name} から案件「${item.jobTitle}」の振込報告（合計 ¥${companyTotal.toLocaleString()}）がありました。着金を確認し、学生（${item.studentName}）への振込手続きを行ってください。`
        });
      });
    });
  }

  searchInput?.addEventListener("input", render);

  (async () => {
    submissionsCache = await fetchSubmissionsList(data.company.name);
    render();
  })();
}

//通報機能
async function setupReports() {
  if (!requireRole()) return;

  const isStudent = data.role === "student";
  document.body.classList.remove("student-theme", "company-theme", "admin-theme");
  document.body.classList.add(isStudent ? "student-theme" : "company-theme");

  const homePage = isStudent ? "student.html" : "company.html";
  if ($("reportsHome")) $("reportsHome").href = homePage;
  if ($("reportsBack")) $("reportsBack").href = homePage;

  const params = new URLSearchParams(location.search);
  const presetTarget = params.get("target");
  const presetType = params.get("type");
  if (presetTarget && $("reportTargetName")) $("reportTargetName").value = presetTarget;
  if (presetType && $("reportTargetType")) $("reportTargetType").value = presetType;

  const currentUserName = isStudent ? (data.student?.name || "") : (data.company?.name || "");
  if ($("reportReporterName") && !$("reportReporterName").value) {
    $("reportReporterName").placeholder = currentUserName ? `未入力時は「${currentUserName}」` : "未入力時は匿名";
  }

  let activeFilter = "all";

  function getMyReports() {
    const list = Array.isArray(data.reports) ? data.reports : [];
    return list.filter(r => r.reporterRole === data.role && (!currentUserName || r.reporter === currentUserName));
  }

  function renderMyReports() {
    const listEl = $("reportsList");
    if (!listEl) return;

    const q = ($("reportSearchInput")?.value || "").trim().toLowerCase();
    const allMine = getMyReports();

    if ($("reportCountAll")) $("reportCountAll").textContent = String(allMine.length);
    if ($("reportCountOpen")) $("reportCountOpen").textContent = String(allMine.filter(r => r.status === "未対応").length);
    if ($("reportCountReviewing")) $("reportCountReviewing").textContent = String(allMine.filter(r => r.status === "確認中").length);
    if ($("reportCountClosed")) {
      $("reportCountClosed").textContent = String(allMine.filter(r => r.status === "対応完了" || r.status === "却下").length);
    }

    const filtered = allMine.filter(r => {
      const statusOk = activeFilter === "all" || (r.status || "未対応") === activeFilter;
      const text = `${r.target || ""} ${r.reason || ""} ${r.description || ""} ${r.status || ""}`.toLowerCase();
      return statusOk && (!q || text.includes(q));
    });

    if (!filtered.length) {
      listEl.innerHTML = `<div class="empty">送信した通報はありません。</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(r => `
      <article class="job-card" style="cursor: default;">
        <span class="tag">${escapeHtml(r.status || "未対応")}</span>
        <h3>${escapeHtml(r.target || "")}</h3>
        <div class="job-company">種別：${escapeHtml(r.reason || "")} ／ 送信日：${escapeHtml(r.createdAt || "")}</div>
        <p class="detail-description" style="margin: 8px 0;">${escapeHtml(r.description || "")}</p>
      </article>
    `).join("");
  }

  $("reportCreateForm")?.addEventListener("submit", async e => {
    e.preventDefault();

    const payload = {
      reporterRole: data.role,
      reporterName: ($("reportReporterName")?.value || "").trim() || currentUserName || "匿名",
      targetType: $("reportTargetType")?.value || "案件",
      targetName: ($("reportTargetName")?.value || "").trim(),
      reason: ($("reportReason")?.value || "").trim(),
      description: ($("reportDescription")?.value || "").trim()
    };
    if (!payload.targetName || !payload.description) return;

    if (USE_DB_REPORTS) {
      const res = await fetchWithTimeout("report.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }, 5000);
      const result = await res.json();
      if (!res.ok || !result.success) {
        alert(result.message || "通報の送信に失敗しました。");
        return;
      }
    }

    if (!Array.isArray(data.reports)) data.reports = [];
    data.reports.unshift({
      id: `rep-${Date.now()}`,
      ...payload,
      target: `[${payload.targetType}] ${payload.targetName}`,
      status: "未対応",
      createdAt: new Date().toISOString().slice(0, 10)
    });
    saveData();

    $("reportCreateForm").reset();
    alert("通報を送信しました。運営事務局で確認します。");
    renderMyReports();
  });

  document.querySelectorAll("[data-report-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.reportFilter || "all";
      document.querySelectorAll("[data-report-filter]").forEach(b => b.classList.toggle("active", b === btn));
      renderMyReports();
    });
  });

  $("reportSearchInput")?.addEventListener("input", renderMyReports);
  $("reportResetSampleBtn")?.addEventListener("click", () => {
    if ($("reportSearchInput")) $("reportSearchInput").value = "";
    activeFilter = "all";
    renderMyReports();
  });

  renderMyReports();
}

// ========================================
// 管理者用：振込確認・学生振込完了画面 (admin-payout.html)
// ========================================
async function setupAdminPayout() {
  document.body.classList.remove("student-theme", "company-theme");
  document.body.classList.add("admin-theme");

  data = loadData();

  const listEl = $("adminPayoutList");
  const noticeEl = $("adminNotificationsList");
  const searchEl = $("adminPayoutSearch");
  if (!listEl) return;

  let activeFilter = "waiting";
  let submissionsCache = [];

  async function renderAdminNotifications() {
    if (!noticeEl) return;
    const latestData = loadData();
    let items = [];

    if (USE_DB_NOTIFICATIONS) {
      try {
        const res = await fetchWithTimeout("notifications.php?role=admin&name=", {}, 4000);
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list)) items = list;
        }
      } catch (err) {
        console.error("管理者通知取得エラー:", err);
      }
    }

    const localList = Array.isArray(latestData.notifications) ? latestData.notifications : [];
    const localAdmin = localList.filter(n => n.targetRole === "admin");
    if (localAdmin.length) {
      const merged = [...items];
      localAdmin.forEach(item => {
        if (!merged.some(m => m.text === item.text && m.date === item.date)) {
          merged.unshift(item);
        }
      });
      items = merged;
    }

    if (!items.length) {
      noticeEl.innerHTML = `<div class="muted">現在、管理者宛ての通知はありません。</div>`;
      return;
    }

    noticeEl.innerHTML = items.slice(0, 10).map(n => `
      <div class="admin-notice-item">
        <div class="admin-notice-text">${escapeHtml(n.text || "")}</div>
        <div class="muted admin-notice-date">${escapeHtml(n.date || "")}</div>
      </div>
    `).join("");
  }

  function renderPayoutList() {
    const latestData = loadData();
    const q = (searchEl?.value || "").trim().toLowerCase();

    const filtered = submissionsCache.filter(sub => {
      const ps = sub.payoutStatus || "";
      const filterOk =
        activeFilter === "all" ||
        (activeFilter === "waiting" && ps === "本部へ入金確認中（学生振込待ち）") ||
        (activeFilter === "done" && ps === "支払済み");

      const text = `${sub.jobTitle || ""} ${sub.company || ""} ${sub.studentName || ""}`.toLowerCase();
      return filterOk && (!q || text.includes(q));
    });

    if (!filtered.length) {
      listEl.innerHTML = `<div class="empty">該当する案件はありません。</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(sub => {
      const { reward, fee, companyTotal } = calculatePaymentBreakdown(sub.reward ?? 0);
      const ps = sub.payoutStatus || "未確定";
      const isWaiting = ps === "本部へ入金確認中（学生振込待ち）";
      const isDone = ps === "支払済み";
      const pillClass = isDone ? "status-done" : (isWaiting ? "status-waiting" : "status-other");

      const acc = latestData.student?.name === sub.studentName ? latestData.student?.payoutAccount : null;
      const accText = acc && acc.bankName
        ? `${escapeHtml(acc.bankName)} ${escapeHtml(acc.branchName)}（${escapeHtml(acc.accountType)}）${escapeHtml(acc.accountNumber)} ／ ${escapeHtml(acc.accountHolder)}`
        : "DBまたは学生プロフィールから振込先口座を確認してください";

      return `
        <article class="admin-card">
          <div class="admin-card-head">
            <div>
              <h3 class="admin-card-title">${escapeHtml(sub.jobTitle || "")}</h3>
              <div class="muted admin-card-sub">企業：${escapeHtml(sub.company || "")} ／ 学生：${escapeHtml(sub.studentName || "")}</div>
            </div>
            <span class="status-pill ${pillClass}">${escapeHtml(ps)}</span>
          </div>

          <div class="admin-grid">
            <div><strong>企業からの振込合計：</strong><br>¥${companyTotal.toLocaleString()}（報酬 ¥${reward.toLocaleString()} ＋ 手数料 ¥${fee.toLocaleString()}）</div>
            <div><strong>学生への振込額：</strong><br>¥${reward.toLocaleString()}</div>
            <div><strong>学生の振込先口座：</strong><br>${accText}</div>
            <div><strong>提出日：</strong><br>${escapeHtml(sub.submittedAt || "-")}</div>
          </div>

          <div class="admin-card-actions">
            ${
              isWaiting
                ? `<button type="button" class="admin-btn-complete" data-admin-complete="${escapeHtml(sub.id)}">着金確認済み・学生へ振込完了にする</button>`
                : isDone
                ? `<span class="muted admin-status-note-done">✓ 振込・通知完了済み</span>`
                : `<span class="muted admin-status-note-other">※企業の振込報告後にボタンが有効になります</span>`
            }
          </div>
        </article>
      `;
    }).join("");

    listEl.querySelectorAll("[data-admin-complete]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const subId = btn.dataset.adminComplete;
        const item = submissionsCache.find(s => String(s.id) === String(subId));
        if (!item) return;

        if (!confirm(`企業からの着金を確認し、「${item.studentName}」さんへ報酬振込完了（＋学生・企業へ通知）にしますか？`)) {
          return;
        }

        btn.disabled = true;
        btn.textContent = "処理中...";

        const result = await window.GakuconAdminPayout.completeStudentPayout(item);
        if (result.success) {
          item.payoutStatus = "支払済み";
          alert("学生への振込完了処理を行い、学生・企業へ通知を送信しました。");
          renderPayoutList();
          renderAdminNotifications();
        } else {
          alert(result.message || "処理に失敗しました。");
          btn.disabled = false;
          btn.textContent = "着金確認済み・学生へ振込完了にする";
        }
      });
    });
  }

  document.querySelectorAll("[data-admin-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.adminFilter || "waiting";
      document.querySelectorAll("[data-admin-filter]").forEach(b => b.classList.toggle("active", b === btn));
      renderPayoutList();
    });
  });

  searchEl?.addEventListener("input", renderPayoutList);

  const dbSubs = await fetchSubmissionsList();
  const localSubs = Array.isArray(data.submissions) ? data.submissions : [];
  const mergedMap = new Map();
  localSubs.forEach(s => mergedMap.set(String(s.id), { ...s }));
  dbSubs.forEach(s => {
    const prev = mergedMap.get(String(s.id));
    mergedMap.set(String(s.id), prev ? { ...prev, ...s } : { ...s });
  });
  submissionsCache = Array.from(mergedMap.values());
  renderPayoutList();
  await renderAdminNotifications();
}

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

function recordLoginHistory(roleLabel, name, email) {
  const now = new Date();
  const formatted = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  const d = loadData();
  d.loginLogs = Array.isArray(d.loginLogs) ? d.loginLogs : [];

  // 同じユーザーがいれば更新、いなければ先頭に追加
  const idx = d.loginLogs.findIndex(item => item.email === email && item.roleLabel === roleLabel);
  const entry = {
    roleLabel,
    name: name || roleLabel,
    email: email || "未登録",
    lastLoginAt: formatted,
    status: "正常"
  };

  if (idx >= 0) {
    d.loginLogs[idx] = entry;
  } else {
    d.loginLogs.unshift(entry);
  }

  // students / companies 側の lastLoginAt もあわせて更新
  const targetList = roleLabel === "学生" ? d.students : d.companies;
  if (Array.isArray(targetList)) {
    const user = targetList.find(u => u.email === email);
    if (user) user.lastLoginAt = formatted;
  }

  data = d;
  saveData();
}