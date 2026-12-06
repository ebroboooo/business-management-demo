'use strict';

/* =========================================================
   النواة: الحالة، الجلسة، الصلاحيات، التوجيه، الهيكل، الأوامر
   ========================================================= */

let db = null;
let ui = { modal: null };

const PERMS = {
  manager: {
    view_reports: 1, view_sales: 1, create_sales: 1, view_purchase: 1, create_purchase: 1,
    view_stock: 1, edit_stock: 1, edit_products: 1, view_customers: 1, edit_customers: 1,
    view_suppliers: 1, view_payments: 1, create_receipt: 1, create_payment: 1,
    view_returns: 1, create_returns: 1,
    cancel_invoice: 1, see_cost: 1, manage_users: 1, discount: 1
  },
  cashier: {
    view_sales: 1, create_sales: 1, view_stock: 1, view_customers: 1, edit_customers: 1,
    view_payments: 1, create_receipt: 1, discount: 1, view_returns: 1, create_returns: 1
  },
  accountant: {
    view_reports: 1, view_sales: 1, view_purchase: 1, create_purchase: 1, view_stock: 1,
    view_customers: 1, view_suppliers: 1, view_payments: 1, create_receipt: 1,
    create_payment: 1, view_returns: 1, see_cost: 1
  }
};

const ICO = {
  dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7.2" height="7.2" rx="1.6"/><rect x="13.3" y="3.5" width="7.2" height="7.2" rx="1.6"/><rect x="3.5" y="13.3" width="7.2" height="7.2" rx="1.6"/><rect x="13.3" y="13.3" width="7.2" height="7.2" rx="1.6"/></svg>',
  reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v16h16"/><path d="M7.5 15.5l3.6-4.6 3.1 2.6 4.6-6.2"/></svg>',
  sales: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6"/></svg>',
  returns: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  purchases: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg>',
  inventory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5v9L12 21 4 16.5v-9L12 3z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/></svg>',
  customers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.5a3 3 0 0 1 0 5.8M18.5 20c0-2.4-.9-4.2-2.4-5.2"/></svg>',
  suppliers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V8l6-3v16M9 21V11l6 3v7M21 21V13l-6-2"/><path d="M2 21h20"/></svg>',
  payments: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6l7-3z"/><path d="M9.5 12l1.8 1.8L15 10"/></svg>',
  store: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16v11H4z"/><path d="M3 9l1.5-5h15L21 9"/><path d="M9 20v-6h6v6"/></svg>'
};

const CAP_LABEL = [
  ['view_reports', 'لوحة التحكم والتقارير'],
  ['view_sales', 'عرض فواتير البيع'],
  ['create_sales', 'إنشاء فاتورة بيع'],
  ['discount', 'منح خصم على الفاتورة'],
  ['cancel_invoice', 'إلغاء فاتورة بيع'],
  ['view_returns', 'عرض المرتجعات وإشعارات الدائن'],
  ['create_returns', 'تسجيل مرتجع من عميل'],
  ['view_purchase', 'عرض المشتريات'],
  ['create_purchase', 'تسجيل فاتورة مشتريات'],
  ['view_stock', 'عرض المخزون'],
  ['edit_stock', 'تعديل الكميات وحركات المخزون'],
  ['edit_products', 'إضافة أصناف جديدة'],
  ['see_cost', 'رؤية التكلفة والأرباح'],
  ['view_customers', 'عرض العملاء وكشوف الحساب'],
  ['edit_customers', 'إضافة عميل جديد'],
  ['view_suppliers', 'عرض الموردين'],
  ['view_payments', 'عرض التحصيلات والمدفوعات'],
  ['create_receipt', 'تحصيل دفعة من عميل'],
  ['create_payment', 'صرف دفعة لمورد'],
  ['manage_users', 'إدارة المستخدمين']
];

const NAV = [
  { key: 'dashboard', label: 'لوحة التحكم', ico: ICO.dashboard, cap: 'view_reports' },
  { key: 'sales', label: 'المبيعات', ico: ICO.sales, cap: 'view_sales' },
  { key: 'returns', label: 'المرتجعات', ico: ICO.returns, cap: 'view_returns' },
  { key: 'purchases', label: 'المشتريات', ico: ICO.purchases, cap: 'view_purchase' },
  { key: 'inventory', label: 'المخزون', ico: ICO.inventory, cap: 'view_stock' },
  { key: 'customers', label: 'العملاء', ico: ICO.customers, cap: 'view_customers' },
  { key: 'suppliers', label: 'الموردون', ico: ICO.suppliers, cap: 'view_suppliers' },
  { key: 'payments', label: 'التحصيلات والمدفوعات', ico: ICO.payments, cap: 'view_payments' },
  { key: 'users', label: 'المستخدمون والسجل', ico: ICO.users, cap: 'manage_users' }
];

/* ---------- state ---------- */
function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(db)); } catch (e) { /* التخزين غير متاح */ }
}
function load() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && parsed.products) return parsed;
    }
  } catch (e) { /* تجاهل */ }
  return seedData();
}
function resetDemo() {
  if (!confirm('سيتم استرجاع البيانات التجريبية الأصلية ومسح أي تعديلات. هل تريد المتابعة؟')) return;
  const who = db && db.session ? db.session.userId : 'u1';
  db = seedData();
  db.session = { userId: who };
  save(); render();
}

/* ---------- session / perms ---------- */
function me() { return db.session ? userOf(db.session.userId) : null; }
function currentRole() { const u = me(); return u ? u.role : null; }
function can(cap) {
  const r = currentRole();
  return !!(r && PERMS[r] && PERMS[r][cap]);
}
function requireCap(cap) {
  if (can(cap)) return true;
  openModal('<h3>لا تملك صلاحية</h3>', `<p class="note warn">دورك الحالي (${esc(ROLE_NAME[currentRole()] || '—')}) لا يسمح بهذا الإجراء. جرّب الدخول بدور آخر من شاشة الدخول.</p>`);
  return false;
}
function logOp(action, details) {
  const u = me() || { id: 'u1', role: 'manager' };
  db.log.unshift({
    id: uid('lg'), ts: new Date().toISOString(), userId: u.id, role: u.role,
    action, details
  });
  if (db.log.length > 400) db.log.length = 400;
}

/* ---------- routing ---------- */
function parseHash() {
  const raw = (location.hash || '').replace(/^#\/?/, '');
  const parts = raw.split('/').filter(Boolean);
  return { route: parts[0] || 'dashboard', params: parts.slice(1) };
}

function render() {
  const app = document.getElementById('app');
  if (!db.session) { app.innerHTML = loginView(); return; }
  const { route, params } = parseHash();
  if (route === 'dashboard' && !can('view_reports')) { location.hash = landingRoute(); return; }
  let content;
  const view = VIEWS[route];
  if (!view) {
    content = `<div class="panel"><div class="panel-body"><p class="empty">الصفحة غير موجودة. <a href="#/dashboard">العودة للوحة التحكم</a></p></div></div>`;
  } else if (view.cap && !can(view.cap)) {
    content = `<div class="panel"><div class="panel-body">
      <h3 style="margin-bottom:8px">لا تملك صلاحية الوصول</h3>
      <p class="note warn">دورك الحالي (${esc(ROLE_NAME[currentRole()])}) لا يملك صلاحية هذه الشاشة. الشاشات المتاحة لك تظهر في القائمة الجانبية.</p>
      <a class="btn btn-ghost btn-sm" href="#/dashboard">لوحة التحكم</a>
    </div></div>`;
  } else {
    content = view.render(params);
  }
  app.innerHTML = shell(content, route);
  if (view && view.after) view.after(params);
}

function shell(content, route) {
  const u = me();
  const navHtml = NAV.filter(n => can(n.cap)).map(n =>
    `<a class="navlink ${route === n.key ? 'active' : ''}" href="#/${n.key}"><span class="ico">${n.ico}</span>${n.label}</a>`
  ).join('');
  const initials = (u.name || 'م').trim().charAt(0);
  return `
  <div class="ribbon">نسخة تجريبية — بيانات وهمية بالكامل للعرض فقط</div>
  <header class="topbar">
    <div class="brand">
      <span class="mark">${ICO.store}</span>
      <div>النخبة للتجارة<small>نظام إدارة المبيعات والمخزون — عرض تجريبي</small></div>
    </div>
    <div class="userbox">
      <div class="who"><b>${esc(u.name)}</b><span>${esc(ROLE_NAME[u.role])}</span></div>
      <div class="avatar">${esc(initials)}</div>
      <button class="logout" onclick="doLogout()">خروج</button>
    </div>
  </header>
  <div class="layout">
    <aside class="sidebar">
      ${navHtml}
      <div class="side-foot">
        بيانات تجريبية محفوظة داخل المتصفح فقط<br>لا يوجد اتصال بأي نظام حقيقي
        <div style="margin-top:10px"><a href="#" onclick="resetDemo();return false;" style="color:#8fb0c7">إعادة تعيين البيانات</a></div>
      </div>
    </aside>
    <main class="main">${content}</main>
  </div>`;
}

/* ---------- login ---------- */
function loginView() {
  const users = db.users || [];
  const icons = { manager: ICO.users, cashier: ICO.sales, accountant: ICO.reports };
  const cards = users.map(u => `
    <button class="acct" onclick="quickLogin('${u.id}')">
      <span class="acct-ico">${icons[u.role] || ICO.users}</span>
      <b>${esc(u.name)}</b>
      <span class="acct-role">${esc(ROLE_NAME[u.role] || u.role)}</span>
      <span class="acct-desc">${esc(ROLE_DESC[u.role] || '')}</span>
      <span class="acct-go">دخول سريع ←</span>
    </button>`).join('');
  return `
  <div class="login-wrap">
    <div class="login-card wide">
      <div class="login-mark">${ICO.store}</div>
      <h1>نظام إدارة المبيعات والفواتير والمخزون</h1>
      <p class="login-sub">عرض تجريبي تفاعلي — فواتير بيع ومرتجعات ومخزون وعملاء وموردون وصلاحيات مستخدمين. كل البيانات وهمية وتُحفظ داخل متصفحك.</p>
      <div class="acct-grid">${cards}</div>
      <div class="or-line"><span>أو الدخول بالحساب وكلمة المرور</span></div>
      <div class="field">
        <label for="login-user">المستخدم</label>
        <select id="login-user">
          ${users.map(u => `<option value="${u.id}">${esc(u.name)} — ${esc(ROLE_NAME[u.role])}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="login-pass">كلمة المرور</label>
        <input id="login-pass" type="password" placeholder="أدخل كلمة المرور" onkeydown="if(event.key==='Enter')doLogin()">
      </div>
      <div class="hint">كلمة المرور التجريبية لكل الحسابات: <b>demo1234</b></div>
      <div class="form-error" id="login-err"></div>
      <button class="btn btn-block" onclick="doLogin()">دخول</button>
      <div class="login-roles">
        <b>مدير:</b> كل الشاشات — مبيعات ومرتجعات ومشتريات ومخزون وتقارير وصلاحيات.<br>
        <b>كاشير:</b> بيع وتحصيل ومرتجعات وعملاء فقط — بلا تكاليف ولا أرباح ولا تقارير.<br>
        <b>محاسب:</b> مشتريات ومدفوعات وتقارير ومرتجعات — بلا تعديل مخزون.
      </div>
    </div>
  </div>`;
}

function quickLogin(userId) {
  const sel = document.getElementById('login-user');
  const pass = document.getElementById('login-pass');
  if (sel) sel.value = userId;
  if (pass) pass.value = DEMO_PASSWORD;
  doLogin();
}

function doLogin() {
  const userId = document.getElementById('login-user').value;
  const pass = document.getElementById('login-pass').value;
  if (pass !== DEMO_PASSWORD) {
    document.getElementById('login-err').textContent = 'كلمة المرور غير صحيحة. استخدم كلمة المرور التجريبية: demo1234';
    return;
  }
  db.session = { userId };
  const u = userOf(userId);
  db.log.unshift({ id: uid('lg'), ts: new Date().toISOString(), userId: u.id, role: u.role, action: 'دخول للنظام', details: 'تسجيل دخول — ' + ROLE_NAME[u.role] });
  save();
  location.hash = landingRoute();
  render();
}
function doLogout() {
  logOp('خروج من النظام', 'تسجيل خروج');
  db.session = null; save();
  location.hash = '#/login';
  render();
}

/* ---------- modal ---------- */
function openModal(title, body, footer, opts) {
  const wide = opts && opts.wide ? ' wide' : '';
  ui.modal = true;
  document.getElementById('modal-root').innerHTML = `
  <div class="modal-back" onclick="if(event.target===this)closeModal()">
    <div class="modal${wide}">
      <div class="modal-head"><h3>${title}</h3><button class="modal-close" onclick="closeModal()">×</button></div>
      <div class="modal-body" id="modal-body">${body}</div>
      ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
    </div>
  </div>`;
  document.body.style.overflow = 'hidden';
  const first = document.querySelector('#modal-root input,#modal-root select');
  if (first) setTimeout(() => first.focus(), 30);
}
function closeModal() {
  ui.modal = null;
  document.getElementById('modal-root').innerHTML = '';
  document.body.style.overflow = '';
}
function modalBody(html) { const el = document.getElementById('modal-body'); if (el) el.innerHTML = html; }
function modalError(msg) {
  let el = document.getElementById('modal-err');
  if (!el) {
    el = document.createElement('div');
    el.id = 'modal-err'; el.className = 'form-error';
    const body = document.getElementById('modal-body');
    if (body) body.appendChild(el);
  }
  el.textContent = msg || '';
}

/* ---------- shared bits ---------- */
function stateBadge(inv) {
  const st = invoiceState(inv);
  const ret = invoiceReturned(inv) > 0.01;
  const retTag = ret ? ' <span class="badge b-teal">مرتجع</span>' : '';
  if (st === 'paid') return '<span class="badge b-green">مسددة</span>' + retTag;
  if (st === 'partial') return '<span class="badge b-orange">سداد جزئي</span>' + retTag;
  if (st === 'cancelled') return '<span class="badge b-grey">ملغاة</span>';
  if (st === 'returned') return '<span class="badge b-teal">مرتجعة بالكامل</span>';
  return '<span class="badge b-red">غير مسددة</span>' + retTag;
}
function stockBadge(p) {
  if (p.qty <= 0) return '<span class="badge b-red">نفد</span>';
  if (p.qty <= p.min) return '<span class="badge b-orange">تحت الحد الأدنى</span>';
  return '<span class="badge b-green">متوفر</span>';
}
function roleBadge(role) { return `<span class="badge ${ROLE_COLOR[role] || 'b-grey'}">${esc(ROLE_NAME[role] || role)}</span>`; }
function emptyRow(cols, text) { return `<tr><td colspan="${cols}" class="empty">${text}</td></tr>`; }

function printDoc() { window.print(); }

/* ---------- تنزيل المستندات (فاتورة / إشعار دائن) ---------- */
function docStyles() {
  let out = '';
  try {
    for (const sheet of document.styleSheets) {
      try { for (const rule of sheet.cssRules) out += rule.cssText + '\n'; } catch (e) { /* ورقة من نطاق آخر */ }
    }
  } catch (e) { /* تجاهل */ }
  return out;
}
function standaloneDoc(title, bodyHtml) {
  return '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="utf-8">\n' +
    '<title>' + esc(title) + '</title>\n<style>\n' + docStyles() +
    '\nbody{background:#eef2f6;padding:18px;margin:0}\n.doc{max-width:820px;margin:0 auto;box-shadow:0 6px 24px rgba(0,0,0,.12);border:1px solid #dfe6ec;border-radius:10px;background:#fff}\n</style>\n</head>\n<body>' +
    bodyHtml + '\n</body>\n</html>';
}
function downloadFile(filename, html) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function downloadInvoice(id) {
  const inv = invoiceById(id);
  if (!inv) return;
  downloadFile(inv.no + '.html', standaloneDoc('فاتورة بيع ' + inv.no, invoiceDocHtml(inv)));
  logOp('تنزيل فاتورة بيع', inv.no + ' — ' + customer(inv.customerId).name);
  save();
}

function landingRoute() {
  if (can('view_reports')) return '#/dashboard';
  if (can('create_sales')) return '#/sales';
  if (can('view_payments')) return '#/payments';
  return '#/sales';
}

/* ---------- actions: customers / suppliers / users ---------- */
function newCustomerModal() {
  if (!requireCap('edit_customers')) return;
  openModal('عميل جديد', `
    <div class="field"><label>اسم العميل <span class="req">*</span></label><input id="nc-name" placeholder="مثال: شركة النور للمقاولات"></div>
    <div class="form-row">
      <div class="field"><label>الهاتف</label><input id="nc-phone" placeholder="01xxxxxxxxx"></div>
      <div class="field"><label>المنطقة</label><input id="nc-area" placeholder="المهندسين"></div>
    </div>
    <div class="field"><label>حد الائتمان (اختياري)</label><input id="nc-limit" type="number" min="0" step="100" placeholder="0"></div>`,
    `<button class="btn" onclick="saveCustomer()">حفظ العميل</button>
     <button class="btn btn-ghost" onclick="closeModal()">إلغاء</button>`);
}
function saveCustomer() {
  const name = document.getElementById('nc-name').value.trim();
  if (!name) { modalError('اسم العميل مطلوب'); return; }
  const c = {
    id: uid('c'), name,
    phone: document.getElementById('nc-phone').value.trim(),
    area: document.getElementById('nc-area').value.trim(),
    creditLimit: Number(document.getElementById('nc-limit').value || 0)
  };
  db.customers.push(c);
  logOp('إضافة عميل', name);
  save(); closeModal(); render();
}

function newSupplierModal() {
  if (!requireCap('view_suppliers')) return;
  openModal('مورد جديد', `
    <div class="field"><label>اسم المورد <span class="req">*</span></label><input id="ns-name" placeholder="مثال: شركة الشرق للتوريدات"></div>
    <div class="form-row">
      <div class="field"><label>الهاتف</label><input id="ns-phone" placeholder="01xxxxxxxxx"></div>
      <div class="field"><label>شروط السداد</label><input id="ns-terms" placeholder="٣٠ يوم"></div>
    </div>`,
    `<button class="btn" onclick="saveSupplier()">حفظ المورد</button>
     <button class="btn btn-ghost" onclick="closeModal()">إلغاء</button>`);
}
function saveSupplier() {
  const name = document.getElementById('ns-name').value.trim();
  if (!name) { modalError('اسم المورد مطلوب'); return; }
  db.suppliers.push({
    id: uid('s'), name,
    phone: document.getElementById('ns-phone').value.trim(),
    terms: document.getElementById('ns-terms').value.trim()
  });
  logOp('إضافة مورد', name);
  save(); closeModal(); render();
}

function newUserModal() {
  if (!requireCap('manage_users')) return;
  openModal('مستخدم جديد', `
    <div class="field"><label>الاسم <span class="req">*</span></label><input id="nu-name" placeholder="اسم المستخدم"></div>
    <div class="form-row">
      <div class="field"><label>الدور</label>
        <select id="nu-role">
          <option value="cashier">كاشير</option>
          <option value="accountant">محاسب</option>
          <option value="manager">مدير</option>
        </select>
      </div>
      <div class="field"><label>الهاتف</label><input id="nu-phone" placeholder="01xxxxxxxxx"></div>
    </div>
    <div class="note">كل المستخدمين في النسخة التجريبية يستخدمون نفس كلمة المرور demo1234.</div>`,
    `<button class="btn" onclick="saveUser()">إضافة المستخدم</button>
     <button class="btn btn-ghost" onclick="closeModal()">إلغاء</button>`);
}
function saveUser() {
  const name = document.getElementById('nu-name').value.trim();
  if (!name) { modalError('اسم المستخدم مطلوب'); return; }
  const role = document.getElementById('nu-role').value;
  db.users.push({ id: uid('u'), name, role, phone: document.getElementById('nu-phone').value.trim() });
  logOp('إضافة مستخدم', name + ' — ' + ROLE_NAME[role]);
  save(); closeModal(); render();
}

/* ---------- actions: products ---------- */
function newProductModal() {
  if (!requireCap('edit_products')) return;
  openModal('صنف جديد', `
    <div class="form-row">
      <div class="field"><label>كود الصنف <span class="req">*</span></label><input id="np-code" placeholder="مثال: EL-1100"></div>
      <div class="field"><label>اسم الصنف <span class="req">*</span></label><input id="np-name" placeholder="مثال: لمبة ليد 12 وات"></div>
    </div>
    <div class="form-row">
      <div class="field"><label>الفئة</label><input id="np-cat" placeholder="إضاءة"></div>
      <div class="field"><label>الوحدة</label><input id="np-unit" placeholder="قطعة"></div>
    </div>
    <div class="form-row-3">
      <div class="field"><label>سعر التكلفة</label><input id="np-cost" type="number" min="0" step="0.5" value="0"></div>
      <div class="field"><label>سعر البيع <span class="req">*</span></label><input id="np-price" type="number" min="0" step="0.5" value="0"></div>
      <div class="field"><label>الكمية الافتتاحية</label><input id="np-qty" type="number" min="0" step="1" value="0"></div>
    </div>
    <div class="field"><label>حد إعادة الطلب</label><input id="np-min" type="number" min="0" step="1" value="5"></div>`,
    `<button class="btn" onclick="saveProduct()">حفظ الصنف</button>
     <button class="btn btn-ghost" onclick="closeModal()">إلغاء</button>`);
}
function saveProduct() {
  const code = document.getElementById('np-code').value.trim();
  const name = document.getElementById('np-name').value.trim();
  const price = Number(document.getElementById('np-price').value || 0);
  if (!name) { modalError('اسم الصنف مطلوب'); return; }
  if (!code) { modalError('كود الصنف مطلوب'); return; }
  if (!(price > 0)) { modalError('أدخل سعر بيع أكبر من صفر'); return; }
  const qty = Math.max(0, Number(document.getElementById('np-qty').value || 0));
  const p = {
    id: uid('p'), code, name,
    cat: document.getElementById('np-cat').value.trim() || 'عام',
    unit: document.getElementById('np-unit').value.trim() || 'قطعة',
    cost: Math.max(0, Number(document.getElementById('np-cost').value || 0)),
    price, opening: qty, min: Math.max(0, Number(document.getElementById('np-min').value || 0)), qty
  };
  db.products.push(p);
  if (qty > 0) {
    db.movements.unshift({
      id: uid('mv'), date: today(), productId: p.id, type: 'in', qty,
      ref: 'NEW-ITEM', reason: 'رصيد افتتاحي لصنف جديد', user: me().id, after: p.qty, at: new Date().toISOString()
    });
  }
  logOp('إضافة صنف', code + ' — ' + name);
  save(); closeModal(); render();
}

/* ---------- actions: stock movement ---------- */
function stockMoveModal(productId) {
  if (!requireCap('edit_stock')) return;
  const opts = db.products.map(p =>
    `<option value="${p.id}" ${p.id === productId ? 'selected' : ''}>${esc(p.code)} — ${esc(p.name)} (متاح ${num(p.qty)})</option>`).join('');
  openModal('حركة مخزون', `
    <div class="field"><label>الصنف</label><select id="sm-product">${opts}</select></div>
    <div class="form-row-3">
      <div class="field"><label>نوع الحركة</label>
        <select id="sm-type">
          <option value="in">إدخال</option>
          <option value="out">إخراج</option>
        </select>
      </div>
      <div class="field"><label>الكمية <span class="req">*</span></label><input id="sm-qty" type="number" min="1" step="1" value="1"></div>
      <div class="field"><label>السبب</label>
        <select id="sm-reason">
          <option>تسوية جرد</option>
          <option>صرف عينات</option>
          <option>تلف / هالك</option>
          <option>مرتجع من عميل</option>
          <option>تحويل بين الفروع</option>
        </select>
      </div>
    </div>
    <div class="field"><label>ملاحظة</label><input id="sm-note" placeholder="اختياري"></div>`,
    `<button class="btn" onclick="saveStockMove()">تسجيل الحركة</button>
     <button class="btn btn-ghost" onclick="closeModal()">إلغاء</button>`);
}
function saveStockMove() {
  const pid = document.getElementById('sm-product').value;
  const type = document.getElementById('sm-type').value;
  const qty = Number(document.getElementById('sm-qty').value);
  const reason = document.getElementById('sm-reason').value;
  const note = document.getElementById('sm-note').value.trim();
  if (!(qty > 0)) { modalError('أدخل كمية أكبر من صفر'); return; }
  const p = product(pid);
  if (type === 'out' && qty > p.qty) { modalError('الكمية المتاحة ' + num(p.qty) + ' فقط'); return; }
  db.counters.stockAdj = (db.counters.stockAdj || 0) + 1;
  const ref = 'ADJ-' + pad(db.counters.stockAdj, 3);
  p.qty += type === 'in' ? qty : -qty;
  db.movements.unshift({
    id: uid('mv'), date: today(), productId: p.id, type, qty,
    ref, reason: reason + (note ? ' — ' + note : ''), user: me().id,
    after: p.qty, at: new Date().toISOString()
  });
  logOp('حركة مخزون', (type === 'in' ? 'إدخال ' : 'إخراج ') + num(qty) + ' ' + p.unit + ' — ' + p.name);
  save(); closeModal(); render();
}

/* ---------- actions: cancel invoice ---------- */
function cancelInvoice(id) {
  const inv = invoiceById(id);
  if (!inv) return;
  if (!requireCap('cancel_invoice')) return;
  if (invoicePaid(inv) > 0.01) {
    openModal('لا يمكن الإلغاء', '<p class="note warn">هذه الفاتورة عليها تحصيلات مسجلة. لا يمكن إلغاء فاتورة مدفوعة جزئياً في النسخة التجريبية.</p>',
      '<button class="btn btn-ghost" onclick="closeModal()">تمام</button>');
    return;
  }
  if (!confirm('إلغاء الفاتورة ' + inv.no + '؟ سيتم إرجاع الكميات للمخزون.')) return;
  if (invoiceReturned(inv) > 0.01) {
    openModal('لا يمكن الإلغاء', '<p class="note warn">على هذه الفاتورة مرتجعات مسجلة. لا يمكن إلغاء فاتورة عليها مرتجعات — سجّل مرتجعاً للأصناف المتبقية بدلاً من الإلغاء.</p>',
      '<button class="btn btn-ghost" onclick="closeModal()">تمام</button>');
    return;
  }
  inv.status = 'cancelled';
  inv.lines.forEach(l => {
    const p = product(l.productId);
    p.qty += l.qty;
    db.movements.unshift({
      id: uid('mv'), date: today(), productId: p.id, type: 'in', qty: l.qty,
      ref: inv.no, reason: 'إلغاء فاتورة بيع', user: me().id, after: p.qty, at: new Date().toISOString()
    });
  });
  logOp('إلغاء فاتورة بيع', inv.no + ' — ' + customer(inv.customerId).name);
  save(); render();
}

/* ---------- boot ---------- */
db = load();
if (!location.hash || location.hash === '#/login') location.hash = db.session ? landingRoute() : '#/login';
window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', render);
