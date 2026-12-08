const STORAGE_KEY = "gakukon-html-site-v1";
const USE_DB_JOBS = true;         // 案件一覧・投稿・削除をMySQL連携 false: localstrage true: DB
const USE_DB_APPLICATIONS = true; // 応募・応募履歴・応募状況をMySQL連携 false: localstrage true: DB
const USE_DB_SUBMISSIONS = true;  // 制作物提出・確認・報酬確定をMySQL連携 false: localstrage true: DB
const USE_DB_AUTH = true;         // ログイン・新規登録をMySQL(login.php / register.php)連携 false: localstrage true: DB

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
      detail: "企業ホームページのトップページを学生目線でデザインしてください。HTML・CSSの知識がある学生を歓迎します。"
    },
    {
      id: "job-002",
      category: "illustration",
      title: "SNS用キャラクターイラスト制作",
      company: "株式会社クリエイト",
      reward: 15000,
      deadline: "2027-01-15",
      detail: "SNS投稿に使用するキャラクターイラストを3点制作してください。"
    },
    {
      id: "job-003",
      category: "web",
      title: "採用ページのデザイン案",
      company: "株式会社ネクスト",
      reward: 30000,
      deadline: "2027-01-20",
      detail: "学生目線を活かした採用ページのデザイン案を募集します。"
    }
  ],

  pending: [],

  applications: [],

  notifications: [
    { text: "新しい案件が公開されました。", date: "2026-10-08" },
    { text: "プロフィールを登録すると企業にPRできます。", date: "2026-10-08" }
  ],

  submissions: []
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return clone(DEFAULT_DATA);

    const initial = clone(DEFAULT_DATA);
    let students = Array.isArray(saved.students) ? saved.students : initial.students;
    let companies = Array.isArray(saved.companies) ? saved.companies : initial.companies;

    if (saved.accountStudent && !students.some(a => a.email === saved.accountStudent.email)) {
      students.push(saved.accountStudent);
    }
    if (saved.accountCompany && !companies.some(a => a.email === saved.accountCompany.email)) {
      companies.push(saved.accountCompany);
    }

    return {
      ...initial,
      ...saved,
      student: {
        ...initial.student,
        ...(saved.student || {}),
        payoutAccount: {
          ...initial.student.payoutAccount,
          ...((saved.student && saved.student.payoutAccount) || {})
        }
      },
      company: { ...initial.company, ...(saved.company || {}) },
      students: students,
      companies: companies,
      jobs: Array.isArray(saved.jobs) ? saved.jobs : initial.jobs,
      pending: Array.isArray(saved.pending) ? saved.pending : [],
      applications: Array.isArray(saved.applications) ? saved.applications : [],
      notifications: Array.isArray(saved.notifications) ? saved.notifications : initial.notifications,
      submissions: Array.isArray(saved.submissions) ? saved.submissions : initial.submissions
    };
  } catch {
    return clone(DEFAULT_DATA);
  }
}

let data = loadData();

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("データ保存に失敗しました:", err);
    alert("ブラウザの保存容量上限に達したため保存できませんでした。画像サイズを小さくしてお試しください。");
  }
}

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
// 企業実在判定ロジック（13桁法人番号チェックデジット ＋ 企業情報）
// ========================================
function isValidCorporateNumber(corpNum) {
  const digits = String(corpNum || "").trim();
  if (!/^\d{13}$/.test(digits)) return false;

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
  const validCorpNum = isValidCorporateNumber(corporateNumber);
  const hasName = Boolean(String(companyName || "").trim());
  const hasAddress = Boolean(String(address || "").trim());
  const trimmedSite = String(website || "").trim();
  const hasWebsite = trimmedSite ? isSafeUrl(trimmedSite) : false;
  const isCorpMail = isCorporateDomainEmail(email);

  if (!validCorpNum) {
    return {
      isVerified: false,
      method: "13桁の正しい法人番号（国税庁チェックデジット一致）の入力が必要です"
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

  if (hasWebsite && isCorpMail) {
    return {
      isVerified: true,
      method: "13桁法人番号検証＋自社ドメインメール＋公式Webサイト確認"
    };
  }
  if (hasWebsite) {
    return {
      isVerified: true,
      method: "13桁法人番号検証＋公式Webサイト・登記情報確認"
    };
  }
  if (isCorpMail) {
    return {
      isVerified: true,
      method: "13桁法人番号検証＋自社ドメインメール・登記情報確認（Webサイトなし）"
    };
  }
  return {
    isVerified: true,
    method: "13桁法人番号検証＋登記情報申告確認（Webサイトなし）"
  };
}

function renderCompanyVerifyBadge(companyObj) {
  const verified = Boolean(companyObj?.isCompanyVerified);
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
    return Array.isArray(data.jobs) ? data.jobs : [];
  }

  try {
    const res = await fetch("get_jobs.php");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const list = await res.json();
    if (!Array.isArray(list)) {
      return Array.isArray(data.jobs) ? data.jobs : [];
    }

    return list.map((job, idx) => ({
      id: String(job.id ?? job.job_id ?? `db-job-${idx}`),
      category: job.category || "other",
      title: job.title || "",
      company: job.company || "",
      reward: Number(job.reward ?? 0),
      deadline: String(job.deadline || "").slice(0, 10),
      detail: job.detail || ""
    }));
  } catch (err) {
    console.error("DBからの案件取得に失敗したためローカルデータを使用します:", err);
    return Array.isArray(data.jobs) ? data.jobs : [];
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
    const res = await fetch(`get_applications.php${query}`);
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
    const res = await fetch(`get_submissions.php${query}`);
    const list = await res.json();
    return Array.isArray(list) ? list : [];
  } catch (err) {
    console.error("制作物一覧の取得に失敗しました:", err);
    return Array.isArray(data.submissions) ? data.submissions : [];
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
  let found = null;
  let fromDb = false;

  if (USE_DB_AUTH) {
    try {
      const res = await fetch("login.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, email, password })
      });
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
    const accounts = role === "student" ? data.students : data.companies;
    found = accounts.find(acc => acc.email === email && acc.password === password) || null;
  }

  if (!found) {
    return false;
  }

  data.role = role;

  if (role === "student") {
    const autoCheck = evaluateStudentVerification({
      email: found.email,
      school: found.school,
      dept: found.dept,
      studentId: found.studentId,
      studentCardImage: found.studentCardImage,
      confirmed: Boolean(found.isStudentVerified)
    });
    const verified = Boolean(found.isStudentVerified) || autoCheck.isVerified;
    data.student = {
      ...data.student,
      email: found.email,
      name: found.name || data.student.name,
      school: found.school || data.student.school,
      dept: found.dept || data.student.dept,
      studentId: found.studentId || "",
      studentCardImage: found.studentCardImage || "",
      skills: found.skills || data.student.skills,
      pr: found.pr || data.student.pr,
      isStudentVerified: verified,
      verificationMethod: found.verificationMethod || (verified ? autoCheck.method : "未確認")
    };
  } else {
    const compCheck = evaluateCompanyVerification({
      email: found.email,
      companyName: found.name || data.company.name,
      corporateNumber: found.corporateNumber || "",
      website: found.website || "",
      address: found.address || "",
      confirmed: Boolean(found.isCompanyVerified)
    });
    const verified = Boolean(found.isCompanyVerified) || compCheck.isVerified;
    data.company = {
      ...data.company,
      email: found.email,
      name: found.name || data.company.name,
      corporateNumber: found.corporateNumber || "",
      website: found.website || "",
      address: found.address || "",
      industry: found.industry || data.company.industry,
      description: found.description || data.company.description,
      contact: found.contactName ? `担当：${found.contactName}` : data.company.contact,
      isCompanyVerified: verified,
      verificationMethod: found.verificationMethod || (verified ? compCheck.method : "未確認")
    };
  }

  if (fromDb) {
    const accounts = role === "student" ? data.students : data.companies;
    const idx = accounts.findIndex(acc => acc.email === found.email);
    const mergedAcc = { ...found, password };
    if (idx >= 0) {
      accounts[idx] = { ...accounts[idx], ...mergedAcc };
    } else {
      accounts.push(mergedAcc);
    }
  }

  saveData();
  location.href = role === "student" ? "student.html" : "company.html";
  return true;
}

async function sendRegisterToDB(payload, errorEl) {
  try {
    const res = await fetch("register.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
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

  return `
    <article class="job-card">
      <span class="tag">${categoryName(job.category)}</span>
      <h3>${escapeHtml(job.title)}</h3>
      <div class="job-company">${escapeHtml(job.company)}</div>
      <div class="reward">¥${Number(job.reward).toLocaleString()}</div>
      <div class="deadline">募集終了：${escapeHtml(job.deadline)}</div>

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
// 学生画面
// ========================================
async function renderStudent(category = "all", keyword = "") {
  const target = $("studentJobs");
  if (!target) return;

  let jobs = await fetchJobsFromDB();

  const today = new Date();
  jobs = jobs.filter(job => {
    if (!job.deadline) return true;
    const deadline = new Date(`${job.deadline}T23:59:59`);
    return deadline >= today;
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
    if (!job.deadline) return true;
    const deadline = new Date(`${job.deadline}T23:59:59`);
    return deadline >= today;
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
          const res = await fetch("post_job.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "delete", id: id })
          });
          const result = await res.json();
          if (!result.success) {
            alert(result.message || "削除に失敗しました。");
            return;
          }
          renderCompany(keyword);
        } catch (err) {
          alert("通信エラーが発生しました。");
        }
        return;
      }

      data.jobs = data.jobs.filter(job => String(job.id) !== String(id));
      saveData();

      renderCompany(keyword);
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
// 案件詳細画面（学生認証チェック付き応募）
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

  const myApplication = data.role === "student"
    ? myApps.find(app => String(app.jobId) === String(job.id) && app.studentName === data.student.name)
    : null;

  target.innerHTML = `
    <section class="detail-card">
      <span class="tag">${categoryName(job.category)}</span>
      <h1>${escapeHtml(job.title)}</h1>
      <p class="job-company">${escapeHtml(job.company)}</p>

      <div class="detail-meta">
        <div class="meta"><small>報酬</small><strong>¥${Number(job.reward).toLocaleString()}</strong></div>
        <div class="meta"><small>募集終了</small><strong>${escapeHtml(job.deadline)}</strong></div>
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
                  : `<button id="applyButton" class="action-button primary">この案件に応募する</button>`
              }
              <button id="holdButton" class="action-button secondary">${isPending ? "保留中（解除する）" : "保留する"}</button>
            </div>`
          : ""
      }
    </section>
  `;

  $("applyButton")?.addEventListener("click", async () => {
    if (!data.student?.isStudentVerified) {
      alert("学生認証が未完了のため応募できません。設定画面から学校名・学科・学籍番号と学生証を提示してください。");
      location.href = "setting.html";
      return;
    }

    const payload = {
      action: "apply",
      jobId: String(job.id),
      jobTitle: job.title,
      company: job.company,
      reward: Number(job.reward || 0),
      studentName: data.student.name,
      studentSchool: data.student.school,
      studentDept: data.student.dept,
      studentSkills: data.student.skills
    };

    if (USE_DB_APPLICATIONS) {
      try {
        const res = await fetch("apply_job.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (!result.success) {
          alert(result.message || "応募に失敗しました。");
          return;
        }
        alert("応募が完了しました！企業からの連絡をお待ちください。");
        location.reload();
      } catch (err) {
        alert("通信エラーが発生しました。");
      }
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
    saveData();
    alert("応募が完了しました！企業からの連絡をお待ちください。");
    location.reload();
  });

  $("cancelApplyButton")?.addEventListener("click", async () => {
    if (!confirm("この案件への応募を取り消しますか？")) return;

    if (USE_DB_APPLICATIONS) {
      try {
        const res = await fetch("apply_job.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "cancel",
            jobId: String(job.id),
            studentName: data.student.name
          })
        });
        const result = await res.json();
        if (!result.success) {
          alert(result.message || "応募の取り消しに失敗しました。");
          return;
        }
        alert("応募を取り消しました。");
        location.reload();
      } catch (err) {
        alert("通信エラーが発生しました。");
      }
      return;
    }

    data.applications = data.applications.filter(
      app => !(String(app.jobId) === String(job.id) && app.studentName === data.student.name)
    );
    saveData();
    alert("応募を取り消しました。");
    location.reload();
  });

  $("holdButton")?.addEventListener("click", () => {
    const isNowPending = togglePending(job.id);
    const holdBtn = $("holdButton");
    if (holdBtn) {
      holdBtn.textContent = isNowPending ? "保留中（解除する）" : "保留する";
    }
    alert(isNowPending ? "案件を保留しました。" : "保留を解除しました。");
  });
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
// 学生の応募履歴・報酬受取状況画面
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
        <div class="verify-box-title">報酬受取ステータス</div>
        <div style="font-size: 14px; color: #333;">
          ${
            accountReady
              ? `受取口座登録済み：<strong>${escapeHtml(data.student.payoutAccount.bankName)} ${escapeHtml(data.student.payoutAccount.branchName)}</strong>（${escapeHtml(data.student.payoutAccount.accountType)}・${escapeHtml(data.student.payoutAccount.accountHolder)}）`
              : `<span style="color: #b06000; font-weight: bold;">⚠ 報酬受取口座が未登録です。</span> 報酬を受け取るには設定画面から口座情報を登録してください。`
          }
        </div>
        <div>
          <a href="setting.html" class="detail-button" style="display: inline-block; padding: 7px 14px; font-size: 13px;">報酬受取口座を確認・設定する</a>
        </div>
      </div>
    `;

    const cardsHtml = myApplications.map(app => {
      const existingSub = submissions.find(
        s => String(s.jobId) === String(app.jobId) && s.studentName === data.student.name
      );
      const matchedJob = jobs.find(j => String(j.id) === String(app.jobId));
      const rewardAmount = Number(existingSub?.reward ?? app.reward ?? matchedJob?.reward ?? 0);

      const statusLabel = existingSub
        ? `提出済み（${existingSub.status || "確認待ち"}）`
        : "応募受付中";

      const payoutLabel = existingSub?.payoutStatus
        ? existingSub.payoutStatus
        : existingSub?.status === "確認済み"
        ? "報酬確定（振込待ち）"
        : "未確定（企業検収後に確定）";

      return `
        <article class="job-card" style="cursor: default;">
          <span class="tag">${escapeHtml(statusLabel)}</span>
          <h3>${escapeHtml(app.jobTitle)}</h3>
          <div class="job-company" style="margin-top: 8px;"><strong>企業名:</strong> ${escapeHtml(app.company)}</div>
          <div class="reward" style="margin-top: 8px;">報酬予定：¥${rewardAmount.toLocaleString()}</div>
          <div class="muted" style="font-size: 13px; margin-top: 4px;"><strong>報酬状況：</strong>${escapeHtml(payoutLabel)}</div>
          <div class="deadline" style="margin-top: 8px;">応募日：${escapeHtml(app.appliedAt)}</div>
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

  const myApps = await fetchApplicationsList({ studentName: data.student.name });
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

  let currentExistingImage = "";
  let currentExistingPayoutStatus = "未確定（企業検収後に確定）";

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
    submissionTargetJob.textContent = `対象案件：${appItem.jobTitle}（${appItem.company}）`;
  }

  const submissions = await fetchSubmissionsList();
  const existingSub = submissions.find(
    s => String(s.jobId) === String(appItem.jobId) && s.studentName === data.student.name
  );
  if (existingSub) {
    $("subWorkUrl").value = existingSub.workUrl || "";
    $("subNote").value = existingSub.note || "";
    currentExistingImage = existingSub.workImage || "";
    currentExistingPayoutStatus = existingSub.payoutStatus || "未確定（企業検収後に確定）";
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
    const allJobs = await fetchJobsFromDB();
    const matchedJob = allJobs.find(j => String(j.id) === String(appItem.jobId));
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
        const res = await fetch("submit_work.php", { method: "POST", body: formData });
        const result = await res.json();
        if (!result.success) {
          if (submissionError) {
            submissionError.textContent = result.message || "提出に失敗しました。";
            submissionError.classList.remove("hidden");
          }
          return;
        }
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
        : "未確定（企業検収後に確定）",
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

    saveData();
    alert("制作物を提出しました！企業側の「制作物確認」画面で確認できます。");
    location.href = "student-applications.html";
  });
}

// ========================================
// 案件投稿画面（企業認証チェック付き）
// ========================================
async function setupPostJob() {
  if (!requireRole("company")) return;

  const titleEl = $("postJobTitle");
  if (titleEl) {
    const companyName =
      (data.company && data.company.name) ||
      (typeof currentUser !== "undefined" && currentUser && currentUser.companyName) ||
      "企業";
    titleEl.textContent = `${companyName}の新規登録`;
  }

  const form = $("postForm");
  if (!form) return;

  const category = $("category");
  const price = $("price");
  const deadline = $("deadline");
  const help = $("priceHelp");
  const error = $("postError");
  const image = $("image");
  const preview = $("preview");

  const minimum = {
    web: 20000,
    illustration: 5000,
    other: 0
  };

  function updateMinimum() {
    const min = minimum[category.value];
    if (price) price.min = min;
    if (help) help.textContent = min ? `${categoryName(category.value)}：最低${min.toLocaleString()}円` : "その他：最低金額の指定なし";
  }

  updateMinimum();
  category?.addEventListener("change", updateMinimum);

  if (deadline) {
    deadline.min = new Date().toISOString().slice(0, 10);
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

    if (!data.company?.isCompanyVerified) {
      alert("企業認証が未完了のため案件を投稿できません。設定画面から13桁の法人番号および企業情報を登録してください。");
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
      error.textContent = "募集終了日は今日以降にしてください。";
      error.classList.remove("hidden");
      return;
    }

    const jobPayload = {
      action: "create",
      category: category.value,
      title: $("jobTitle").value.trim(),
      company: data.company.name,
      reward: reward,
      deadline: deadline.value,
      detail: $("detail").value.trim()
    };

    if (USE_DB_JOBS) {
      try {
        const res = await fetch("post_job.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(jobPayload)
        });
        const result = await res.json();
        if (!result.success) {
          error.textContent = result.message || "案件の投稿に失敗しました。";
          error.classList.remove("hidden");
          return;
        }
        alert("案件をデータベースに投稿しました！");
        location.href = "company.html";
      } catch (err) {
        error.textContent = "通信エラーが発生しました。";
        error.classList.remove("hidden");
      }
      return;
    }

    data.jobs.unshift({
      id: `job-${Date.now()}`,
      ...jobPayload
    });
    saveData();

    alert("案件を投稿しました！");
    location.href = "company.html";
  });
}

// ========================================
// ログイン・新規登録画面
// ========================================
function setupLoginPages() {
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
  if (page === "notifications" && typeof setupNotifications === "function") setupNotifications();
  if (page === "pending") setupPending();
  if (page === "applicants") setupApplicants();
  if (page === "student-applications") setupStudentApplications();
  if (page === "submissions") setupSubmissions();
  if (page === "submit-work") setupSubmitWork();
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

  function renderSettingTab(tabName) {
    if (!bodyEl) return;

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
              <label>法人番号（13桁・半角数字）
                <input type="text" id="cCorpNum" maxlength="13" inputmode="numeric" value="${escapeHtml(data.company.corporateNumber || "")}" placeholder="例：1000012010001" required>
              </label>
              <label>登記上の所在地
                <input type="text" id="cAddress" value="${escapeHtml(data.company.address || "")}" placeholder="例：長野県長野市〇〇1-2-3" required>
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
      if (data.role !== "student") {
        bodyEl.innerHTML = `
          <div class="setting-group">
            <h2>報酬・決済管理（企業）</h2>
            <p class="muted">企業が投稿した案件の報酬は、制作物の「確認済み（検収完了）」後に報酬確定へ進みます。制作物確認画面から検収・支払ステータスを管理できます。</p>
            <div style="margin-top: 16px;">
              <a href="seisaku-kakunin.html" class="detail-button">制作物確認・検収画面へ</a>
            </div>
          </div>
        `;
        return;
      }

      const payout = data.student.payoutAccount || {};
      (async () => {
        const subs = await fetchSubmissionsList();
        const myConfirmedSubs = subs.filter(
          s => s.studentName === data.student.name && (s.status === "確認済み" || s.payoutStatus === "報酬確定（振込待ち）" || s.payoutStatus === "支払済み")
        );
        const totalConfirmedReward = myConfirmedSubs.reduce((sum, s) => sum + Number(s.reward || 0), 0);

        bodyEl.innerHTML = `
          <div class="setting-group">
            <h2>報酬受取口座・受取状況</h2>
            <div class="verify-box" style="margin-bottom: 16px;">
              <div class="verify-box-title">確定済み報酬の合計</div>
              <div style="font-size: 20px; font-weight: bold; color: #c71919;">¥${totalConfirmedReward.toLocaleString()}</div>
              <div class="muted" style="font-size: 12px;">※企業による制作物検収（「確認済み」）完了後に報酬が確定します。</div>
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

  renderSettingTab("profile");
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
// 制作物確認・報酬確定画面（企業）
// ========================================
function setupSubmissions() {
  if (!requireRole("company")) return;

  const target = $("submissionsList");
  if (!target) return;

  const searchInput = $("submissionSearch");
  let submissionsCache = Array.isArray(data.submissions) ? [...data.submissions] : [];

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
      const rewardAmount = Number(sub.reward ?? matchedJob?.reward ?? 0);
      const payoutStatus = sub.payoutStatus || (sub.status === "確認済み" ? "報酬確定（振込待ち）" : "未確定（企業検収後に確定）");

      const badgeStyle =
        sub.status === "確認済み"
          ? "background: #e6f4ea; color: #137333;"
          : sub.status === "修正依頼"
          ? "background: #fce8e6; color: #c5221f;"
          : "";

      return `
        <article class="job-card" style="cursor: default;">
          <span class="tag" style="${badgeStyle}">${escapeHtml(sub.status || "確認待ち")}</span>
          <h3>${escapeHtml(sub.jobTitle)}</h3>
          <div class="job-company"><strong>提出者：</strong>${escapeHtml(sub.studentName)}（${escapeHtml(sub.studentSchool)} ${escapeHtml(sub.studentDept)}）</div>
          <div class="reward" style="margin-top: 6px;">報酬額：¥${rewardAmount.toLocaleString()}</div>
          <div class="muted" style="font-size: 13px; margin-top: 4px;"><strong>報酬状況：</strong>${escapeHtml(payoutStatus)}</div>
          <div class="deadline">提出日：${escapeHtml(sub.submittedAt)}</div>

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
            <button type="button" class="hold-button" data-sub-status="${escapeHtml(sub.id)}" data-status="修正依頼">修正依頼</button>
            ${
              sub.status === "確認済み" && payoutStatus !== "支払済み"
                ? `<button type="button" class="detail-button" style="background-color: #137333;" data-payout-done="${escapeHtml(sub.id)}">支払済みにする</button>`
                : ""
            }
          </div>
        </article>
      `;
    }).join("");

    target.querySelectorAll("[data-sub-status]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const subId = btn.dataset.subStatus;
        const nextStatus = btn.dataset.status;
        const item = submissionsCache.find(s => s.id === subId);
        if (!item) return;

        const nextPayoutStatus =
          nextStatus === "確認済み"
            ? (item.payoutStatus === "支払済み" ? "支払済み" : "報酬確定（振込待ち）")
            : "未確定（修正対応中）";

        if (USE_DB_SUBMISSIONS) {
          try {
            const res = await fetch("update_submission_status.php", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: subId, status: nextStatus, payoutStatus: nextPayoutStatus })
            });
            const result = await res.json();
            if (!result.success) {
              alert(result.message || "ステータスの更新に失敗しました。");
              return;
            }
            submissionsCache = await fetchSubmissionsList(data.company.name);
            render();
          } catch (err) {
            alert("通信エラーが発生しました。");
          }
          return;
        }

        item.status = nextStatus;
        item.payoutStatus = nextPayoutStatus;
        const stored = (data.submissions || []).find(s => s.id === subId);
        if (stored) {
          stored.status = nextStatus;
          stored.payoutStatus = nextPayoutStatus;
        }
        saveData();
        render();
      });
    });

    target.querySelectorAll("[data-payout-done]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const subId = btn.dataset.payoutDone;
        const item = submissionsCache.find(s => s.id === subId);
        if (!item) return;

        if (USE_DB_SUBMISSIONS) {
          try {
            const res = await fetch("update_submission_status.php", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: subId, status: item.status, payoutStatus: "支払済み" })
            });
            const result = await res.json();
            if (!result.success) {
              alert(result.message || "更新に失敗しました。");
              return;
            }
            alert("報酬ステータスを「支払済み」に更新しました。");
            submissionsCache = await fetchSubmissionsList(data.company.name);
            render();
          } catch (err) {
            alert("通信エラーが発生しました。");
          }
          return;
        }

        item.payoutStatus = "支払済み";
        const stored = (data.submissions || []).find(s => s.id === subId);
        if (stored) stored.payoutStatus = "支払済み";
        saveData();
        alert("報酬ステータスを「支払済み」に更新しました。");
        render();
      });
    });
  }

  searchInput?.addEventListener("input", render);

  (async () => {
    submissionsCache = await fetchSubmissionsList(data.company.name);
    render();
  })();
}