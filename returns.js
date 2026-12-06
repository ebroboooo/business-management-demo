'use strict';

/* =========================================================
   الشاشات: المرتجعات وإشعارات الدائن
   ========================================================= */

/* ======================= returns list ======================= */
VIEWS.returns = {
  cap: 'view_returns',
  render() {
    const list = (db.returns || []).slice().sort((a, b) => String(b.date + b.no).localeCompare(String(a.date + a.no)));
    const mStart = monthStart(0);
    const monthList = list.filter(r => r.date >= mStart);
    const monthAmount = returnsTotal(monthList);
    const monthSales = round2(db.invoices.filter(i => i.status !== 'cancelled' && i.date >= mStart)
      .reduce((s, i) => s + invoiceTotals(i).total, 0));
    const rate = monthSales ? (monthAmount / monthSales * 100) : 0;
    const cashTotal = returnsTotal(list.filter(r => r.refundMethod === 'cash'));

    const rows = list.length ? list.map(r => {
      const inv = invoiceById(r.invoiceId);
      return `<tr>
        <td><a href="#/creditnote/${r.id}">${r.no}</a><span class="sub">${esc(userOf(r.user).name)}</span></td>
        <td class="mono">${dmy(r.date)}</td>
        <td>${inv ? `<a href="#/invoice/${inv.id}">${inv.no}</a>` : '—'}</td>
        <td>${esc(customer(r.customerId).name)}</td>
        <td>${esc((r.lines || []).map(l => l.name + ' × ' + num(l.qty)).join('، '))}</td>
        <td>${esc(r.reason)}</td>
        <td>${r.refundMethod === 'cash' ? '<span class="badge b-orange">رد نقدي</span>' : '<span class="badge b-blue">خصم من الرصيد</span>'}</td>
        <td class="mono">${money(r.amount)}</td>
      </tr>`;
    }).join('') : emptyRow(8, 'لا توجد مرتجعات مسجلة');

    return `
    <div class="page-head">
      <div><h2>المرتجعات وإشعارات الدائن</h2><p>${num(list.length)} مرتجع — بإجمالي ${money0(returnsTotal(list))}</p></div>
      <div class="head-actions">
        ${can('create_returns') ? '<button class="btn btn-accent" onclick="returnModal()">+ مرتجع جديد</button>' : ''}
      </div>
    </div>

    <div class="cards">
      <div class="kpi teal"><div class="k-label">مرتجعات الشهر</div><div class="k-value">${money0(monthAmount)}</div><div class="k-sub">${num(monthList.length)} مرتجع من ${num(db.invoices.filter(i => i.status !== 'cancelled' && i.date >= mStart).length)} فاتورة</div></div>
      <div class="kpi"><div class="k-label">نسبة المرتجعات من مبيعات الشهر</div><div class="k-value">${rate.toFixed(1)}%</div><div class="k-sub">مبيعات الشهر ${money0(monthSales)}</div></div>
      <div class="kpi orange"><div class="k-label">رد نقدي للعملاء</div><div class="k-value">${money0(cashTotal)}</div><div class="k-sub">إجمالي ما خرج نقداً كمرتجعات</div></div>
      <div class="kpi"><div class="k-label">إجمالي المرتجعات المسجلة</div><div class="k-value">${money0(returnsTotal(list))}</div><div class="k-sub">${num(list.length)} إشعار دائن</div></div>
    </div>

    <div class="panel">
      <div class="tbl-scroll"><table class="tbl">
        <thead><tr><th>الإشعار</th><th>التاريخ</th><th>الفاتورة</th><th>العميل</th><th>الأصناف المرتجعة</th><th>السبب</th><th>التسوية</th><th>القيمة</th></tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr><td colspan="7">إجمالي المرتجعات</td><td class="mono">${money(returnsTotal(list))}</td></tr></tfoot>
      </table></div>
    </div>
    <div class="note">المرتجع يخصم من رصيد العميل على الفاتورة تلقائياً، ويعيد الأصناف إلى المخزون إذا اخترت ذلك. إشعار الدائن قابل للطباعة وللتنزيل كملف.</div>`;
  }
};

/* ======================= credit note document ======================= */
function creditNoteDocHtml(ret) {
  const inv = invoiceById(ret.invoiceId);
  const cust = customer(ret.customerId);
  const lines = (ret.lines || []).map((l, i) => `
      <tr>
        <td class="mono">${i + 1}</td>
        <td>${esc(l.name)}<span class="sub">${esc((product(l.productId).code) || '')}</span></td>
        <td class="mono">${num(l.qty)} ${esc(l.unit || product(l.productId).unit || '')}</td>
        <td class="mono">${money(l.price)}</td>
        <td class="mono">${money(l.qty * l.price)}</td>
      </tr>`).join('');
  const sub = round2((ret.lines || []).reduce((s, l) => s + l.qty * l.price, 0));
  const invT = inv ? invoiceTotals(inv) : { sub: 0, disc: 0 };
  const discPct = invT.sub ? invT.disc / invT.sub : 0;
  const discPart = round2(sub * discPct);
  const taxPart = round2((sub - discPart) * (inv ? (inv.taxRate || 0) : 0));
  return `
    <div class="doc">
      <div class="doc-head">
        <div class="co">
          <b>${esc(COMPANY.name)}</b>
          <span>${esc(COMPANY.activity)}</span>
          <span>${esc(COMPANY.address)}</span>
          <span>هاتف ${esc(COMPANY.phone)} — سجل تجاري ${esc(COMPANY.taxId)}</span>
        </div>
        <div class="doc-title">
          <h3>إشعار دائن — مرتجع بيع</h3>
          <div class="no">${ret.no}</div>
          <span class="stamp void">مرتجع</span>
        </div>
      </div>

      <div class="doc-meta">
        <div><span>العميل</span><b>${esc(cust.name)}</b><span style="margin-top:2px">${esc(cust.phone || '')} ${cust.area ? '— ' + esc(cust.area) : ''}</span></div>
        <div><span>الفاتورة الأصلية</span><b>${inv ? inv.no : '—'}</b><span style="margin-top:2px">${inv ? dmy(inv.date) : ''} — ${esc(ret.reason || '')}</span></div>
      </div>

      <table class="tbl">
        <thead><tr><th>#</th><th>الصنف</th><th>الكمية المرتجعة</th><th>سعر الفاتورة</th><th>القيمة</th></tr></thead>
        <tbody>${lines}</tbody>
      </table>

      <div class="totals">
        <div><span>قيمة الأصناف قبل الخصم</span><span class="mono">${money(sub)}</span></div>
        ${discPart > 0.01 ? `<div><span>خصم الفاتورة</span><span class="mono">- ${money(discPart)}</span></div>` : ''}
        ${taxPart > 0.01 ? `<div><span>ضريبة مستردة</span><span class="mono">${money(taxPart)}</span></div>` : ''}
        <div class="total"><span>قيمة المرتجع</span><span class="mono">${money(ret.amount)}</span></div>
        <div><span>طريقة التسوية</span><span class="mono">${ret.refundMethod === 'cash' ? 'رد نقدي للعميل' : 'خصم من رصيد العميل'}</span></div>
        <div><span>حالة المخزون</span><span class="mono">${ret.restock ? 'أُعيدت الأصناف للمخزون' : 'لم تُعد للمخزون'}</span></div>
      </div>

      <div class="sign">
        <div>توقيع العميل</div>
        <div>تسجيل — ${esc(userOf(ret.user).name)}</div>
      </div>
      <div class="doc-foot">
        <span>إشعار تجريبي — بيانات وهمية لا تُستخدم لأي غرض محاسبي حقيقي</span>
        <span>${esc(COMPANY.name)}</span>
      </div>
    </div>`;
}

VIEWS.creditnote = {
  cap: 'view_returns',
  render(params) {
    const ret = (db.returns || []).find(r => r.id === params[0]);
    if (!ret) return '<div class="panel"><div class="panel-body"><p class="empty">الإشعار غير موجود</p></div></div>';
    const inv = invoiceById(ret.invoiceId);
    return `
    <div class="page-head no-print">
      <div><h2>إشعار دائن ${ret.no}</h2><p>${esc(customer(ret.customerId).name)} — ${dmy(ret.date)}${inv ? ' — على الفاتورة ' + inv.no : ''}</p></div>
      <div class="head-actions">
        <button class="btn btn-ghost" onclick="printDoc()">طباعة / PDF</button>
        <button class="btn btn-ghost" onclick="downloadCreditNote('${ret.id}')">تنزيل الإشعار</button>
        ${inv ? `<a class="btn btn-ghost" href="#/invoice/${inv.id}">الفاتورة الأصلية</a>` : ''}
        <a class="btn btn-ghost" href="#/returns">رجوع</a>
      </div>
    </div>
    ${creditNoteDocHtml(ret)}`;
  }
};

function downloadCreditNote(id) {
  const ret = (db.returns || []).find(r => r.id === id);
  if (!ret) return;
  downloadFile(ret.no + '.html', standaloneDoc('إشعار دائن ' + ret.no, creditNoteDocHtml(ret)));
  logOp('تنزيل إشعار دائن', ret.no + ' — ' + customer(ret.customerId).name);
  save();
}

/* ======================= new return form ======================= */
let retForm = null;

function eligibleReturnInvoices() {
  return db.invoices.filter(i => i.status !== 'cancelled' && invoiceReturnable(i).length)
    .sort((a, b) => String(b.date + b.no).localeCompare(String(a.date + a.no)));
}

function returnModal(invoiceId) {
  if (!requireCap('create_returns')) return;
  const eligible = eligibleReturnInvoices();
  if (!eligible.length) {
    openModal('لا توجد فواتير قابلة للإرجاع',
      '<p class="note warn">كل الفواتير إما ملغاة أو أُرجعت أصنافها بالكامل.</p>',
      '<button class="btn btn-ghost" onclick="closeModal()">تمام</button>');
    return;
  }
  const inv = (invoiceId && invoiceById(invoiceId)) || eligible[0];
  retForm = { invoiceId: inv.id, qty: {}, reason: 'عيب صناعة في الصنف', refundMethod: 'cash', restock: true, date: today() };
  openModal('تسجيل مرتجع من عميل', returnFormHtml(), returnFooter(), { wide: true });
}

function returnFormHtml() {
  const inv = invoiceById(retForm.invoiceId);
  const opts = eligibleReturnInvoices().map(i =>
    `<option value="${i.id}" ${i.id === inv.id ? 'selected' : ''}>${i.no} — ${esc(customer(i.customerId).name)} — ${dmy(i.date)}</option>`).join('');
  const reasons = ['عيب صناعة في الصنف', 'العميل طلب كمية أقل', 'خطأ في الأصناف المطلوبة', 'تلف أثناء النقل', 'اتفاق على إلغاء جزء من الطلب'];
  return `
    <div class="form-row-3">
      <div class="field"><label>الفاتورة</label><select id="rt-inv" onchange="switchReturnInvoice(this.value)">${opts}</select></div>
      <div class="field"><label>تاريخ المرتجع</label><input id="rt-date" type="date" value="${retForm.date}" onchange="retForm.date=this.value;refreshReturnTotals()"></div>
      <div class="field"><label>السبب</label>
        <select id="rt-reason" onchange="retForm.reason=this.value">
          ${reasons.map(x => `<option ${retForm.reason === x ? 'selected' : ''}>${x}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="line-head">
      <span>الصنف</span><span>الكمية المرتجعة</span><span>سعر الفاتورة</span><span>القيمة</span><span></span>
    </div>
    <div class="lines" id="rt-lines">${returnLinesHtml()}</div>

    <div class="calc">
      <div style="flex:1;min-width:280px">
        <div class="field" style="margin:0 0 12px">
          <label>طريقة التسوية</label>
          <select onchange="retForm.refundMethod=this.value;refreshReturnTotals()">
            <option value="cash" ${retForm.refundMethod === 'cash' ? 'selected' : ''}>رد نقدي للعميل</option>
            <option value="credit" ${retForm.refundMethod === 'credit' ? 'selected' : ''}>خصم من رصيد العميل (بدون رد نقدي)</option>
          </select>
        </div>
        <label style="display:flex;gap:8px;align-items:center;font-size:13.5px">
          <input type="checkbox" id="rt-restock" ${retForm.restock ? 'checked' : ''} onchange="retForm.restock=this.checked;refreshReturnTotals()">
          إعادة الأصناف إلى المخزون
        </label>
      </div>
      <div id="rt-totals" style="min-width:240px">${returnTotalsHtml()}</div>
    </div>

    <div class="note" id="rt-note">${returnNoteHtml()}</div>
    <div id="modal-err" class="form-error"></div>`;
}

function returnLinesHtml() {
  const inv = invoiceById(retForm.invoiceId);
  const lines = invoiceReturnable(inv);
  if (!lines.length) return '<div class="empty" style="padding:14px">لا توجد أصناف قابلة للإرجاع في هذه الفاتورة</div>';
  return lines.map(x => {
    const l = x.line;
    const q = Number(retForm.qty[l.productId] || 0);
    return `<div class="line">
      <span class="lname">${esc(l.name)}<span class="sub">بالفاتورة ${num(l.qty)} ${esc(l.unit || '')} — متاح للإرجاع ${num(x.qty)}</span></span>
      <input id="rt-q-${l.productId}" type="number" min="0" max="${x.qty}" step="1" value="${q}" oninput="setReturnQty('${l.productId}', this.value, ${x.qty})">
      <span class="mono">${money(l.price)}</span>
      <span class="lt" id="rt-lt-${l.productId}">${money(q * l.price)}</span>
      <span></span>
    </div>`;
  }).join('');
}

function setReturnQty(pid, value, max) {
  let q = Number(value || 0);
  if (q < 0) q = 0;
  if (q > max) q = max;
  retForm.qty[pid] = q;
  const inv = invoiceById(retForm.invoiceId);
  const found = invoiceReturnable(inv).find(x => x.line.productId === pid);
  const price = found ? found.line.price : 0;
  const inp = document.getElementById('rt-q-' + pid);
  if (inp && Number(inp.value) !== q) inp.value = q;
  const lt = document.getElementById('rt-lt-' + pid);
  if (lt) lt.innerHTML = money(q * price);
  refreshReturnTotals();
}

function returnDraftLines() {
  const inv = invoiceById(retForm.invoiceId);
  const out = [];
  invoiceReturnable(inv).forEach(x => {
    const q = Number(retForm.qty[x.line.productId] || 0);
    if (q > 0) out.push({ productId: x.line.productId, name: x.line.name, unit: x.line.unit || '', qty: q, price: x.line.price, cost: x.line.cost });
  });
  return out;
}

function returnTotalsHtml() {
  const inv = invoiceById(retForm.invoiceId);
  const t = invoiceTotals(inv);
  const lines = returnDraftLines();
  const sub = round2(lines.reduce((s, l) => s + l.qty * l.price, 0));
  const discPct = t.sub ? t.disc / t.sub : 0;
  const net = sub * (1 - discPct);
  const tax = net * (inv.taxRate || 0);
  const total = round2(net + tax);
  return `
    <div class="totals" style="width:100%">
      <div><span>قيمة الأصناف</span><span class="mono">${money(sub)}</span></div>
      ${discPct ? `<div><span>خصم الفاتورة (${(discPct * 100).toFixed(1)}%)</span><span class="mono">- ${money(sub * discPct)}</span></div>` : ''}
      ${inv.taxRate ? `<div><span>ضريبة مستردة (${Math.round(inv.taxRate * 100)}%)</span><span class="mono">${money(tax)}</span></div>` : ''}
      <div class="total"><span>قيمة المرتجع</span><span class="mono">${money(total)}</span></div>
    </div>`;
}

function returnNoteHtml() {
  const inv = invoiceById(retForm.invoiceId);
  const lines = returnDraftLines();
  const amount = lines.length ? returnAmount(inv, lines) : 0;
  const remNow = invoiceRemaining(inv);
  const remAfter = round2(remNow - amount);
  const units = lines.reduce((s, l) => s + l.qty, 0);
  return `المتبقي على الفاتورة الآن <b>${money(remNow)}</b>، وبعد تسجيل المرتجع يصبح <b>${money(remAfter)}</b>.
    ${retForm.restock && units ? `<br>سيتم إرجاع <b>${num(units)}</b> وحدة إلى المخزون.` : ''}
    ${retForm.refundMethod === 'cash' && amount > 0 ? `<br>سيُسجل <b>${money(amount)}</b> كرد نقدي للعميل.` : ''}`;
}

function returnFooter() {
  return `<button class="btn" onclick="saveReturn()">تسجيل المرتجع</button>
    <button class="btn btn-ghost" onclick="closeModal()">إلغاء</button>`;
}

function switchReturnInvoice(invoiceId) {
  retForm.invoiceId = invoiceId;
  retForm.qty = {};
  const lines = document.getElementById('rt-lines');
  if (lines) lines.innerHTML = returnLinesHtml();
  refreshReturnTotals();
}

function refreshReturnTotals() {
  const el = document.getElementById('rt-totals');
  if (el) el.innerHTML = returnTotalsHtml();
  const note = document.getElementById('rt-note');
  if (note) note.innerHTML = returnNoteHtml();
}

function saveReturn() {
  const inv = invoiceById(retForm.invoiceId);
  if (!inv) { modalError('الفاتورة غير موجودة'); return; }
  const lines = returnDraftLines();
  if (!lines.length) { modalError('حدد كمية أكبر من صفر لصنف واحد على الأقل'); return; }
  const amount = returnAmount(inv, lines);
  db.counters.ret = (db.counters.ret || 0) + 1;
  const ret = {
    id: uid('ret'), no: 'RET-' + pad(db.counters.ret, 4), date: retForm.date || today(),
    invoiceId: inv.id, customerId: inv.customerId, lines,
    reason: retForm.reason, restock: !!retForm.restock, refundMethod: retForm.refundMethod,
    amount, user: me().id, at: new Date().toISOString()
  };
  db.returns.push(ret);
  if (ret.restock) {
    lines.forEach(l => {
      const p = product(l.productId);
      p.qty += l.qty;
      db.movements.unshift({
        id: uid('mv'), date: ret.date, productId: p.id, type: 'in', qty: l.qty,
        ref: ret.no, reason: 'مرتجع من عميل', user: me().id, after: p.qty, at: ret.at
      });
    });
  }
  logOp('تسجيل مرتجع', ret.no + ' — ' + customer(inv.customerId).name + ' — ' + money(amount));
  save(); closeModal();
  location.hash = '#/creditnote/' + ret.id;
  render();
}
