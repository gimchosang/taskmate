/* =========================================================
   dashboard.js  (PRD 3-6 / 3-7 요약)
   - 대시보드: 요약 카드 + 마감 임박 과제 + 과목별 진행률
   - D-Day 계산 및 마감 임박 알림(TM.notify)
   ========================================================= */

TM.dashboard = (function () {
  const $ = s => document.querySelector(s);
  const U = TM.util;
  const esc = U.esc;

  function render() {
    const tasks = TM.store.getTasks();
    const subs = TM.store.getSubjects();

    const todo = tasks.filter(t => !t.done);
    const dueToday = todo.filter(t => U.ddayNum(t.due) === 0).length;
    const dueWeek = todo.filter(t => { const n = U.ddayNum(t.due); return n !== null && n >= 0 && n <= 7; }).length;
    const overdue = todo.filter(t => { const n = U.ddayNum(t.due); return n !== null && n < 0; }).length;
    const rate = tasks.length ? Math.round((tasks.filter(t => t.done).length / tasks.length) * 100) : 0;

    // 요약 카드
    $('#dash-cards').innerHTML = `
      <div class="stat-card accent-red"><div class="num">${dueToday}</div><div class="lbl">오늘 마감</div></div>
      <div class="stat-card accent-yellow"><div class="num">${dueWeek}</div><div class="lbl">이번 주 마감</div></div>
      <div class="stat-card"><div class="num">${todo.length}</div><div class="lbl">미완료 과제</div></div>
      <div class="stat-card accent-green"><div class="num">${rate}%</div><div class="lbl">전체 완료율</div></div>`;

    // 마감 임박 과제(미완료, 마감일 빠른 순 상위 6개)
    const urgent = todo.filter(t => t.due)
      .sort((a, b) => new Date(a.due) - new Date(b.due))
      .slice(0, 6);
    $('#dash-urgent-count').textContent = `미완료 ${todo.length}건`;

    if (!urgent.length) {
      $('#dash-urgent').innerHTML = `<div class="empty" style="padding:30px 16px"><div class="em-ico">🎉</div><p>마감이 임박한 과제가 없어요!</p></div>`;
    } else {
      $('#dash-urgent').innerHTML = urgent.map(t => {
        const sub = t.subjectId ? TM.store.getSubject(t.subjectId) : null;
        const status = U.statusOf(t);
        const ddCls = status === 'red' ? 'dday-red' : 'dday-yellow';
        const overdueFlag = U.ddayNum(t.due) < 0;
        return `<div class="task-mini">
          <span class="dot ${status}"></span>
          <span class="tm-title" title="${esc(t.title)}">${esc(t.title)}</span>
          ${sub ? `<span class="subject-tag" style="background:${sub.color}">${esc(sub.name)}</span>` : ''}
          <span class="badge ${ddCls}">${overdueFlag ? '지남 ' : ''}${U.ddayLabel(t.due)}</span>
        </div>`;
      }).join('');
    }

    // 과목별 진행률
    if (!subs.length) {
      $('#dash-progress').innerHTML = `<p class="muted">등록된 과목이 없습니다.</p>`;
    } else {
      $('#dash-progress').innerHTML = subs.map(s => {
        const arr = tasks.filter(t => t.subjectId === s.id);
        const d = arr.filter(t => t.done).length;
        const pct = arr.length ? Math.round(d / arr.length * 100) : 0;
        return `<div class="sp-row">
          <div class="sp-head"><span class="sp-name">${esc(s.name)}</span><span class="muted">${d}/${arr.length} · ${pct}%</span></div>
          <div class="bar"><span style="width:${pct}%;background:${s.color}"></span></div>
        </div>`;
      }).join('');
    }
  }

  return { render };
})();


/* =========================================================
   TM.notify : D-Day 알림 (PRD 3-6)
   - 마감 3일 이내 미완료 과제를 '임박'으로 간주
   - 🔔 아이콘에 점 표시 + 클릭 시 임박 목록 패널
   - 브라우저 알림(Notification API) 옵션 제공
   ========================================================= */
TM.notify = (function () {
  const $ = s => document.querySelector(s);
  const U = TM.util;
  const esc = U.esc;

  // 마감 3일 이내(지난 것 포함) 미완료 과제
  function imminent() {
    return TM.store.getTasks()
      .filter(t => !t.done && t.due && U.ddayNum(t.due) <= 3)
      .sort((a, b) => new Date(a.due) - new Date(b.due));
  }

  // 🔔 빨간 점 갱신
  function refreshDot() {
    const has = imminent().length > 0;
    $('#notify-dot').classList.toggle('hidden', !has);
  }

  // 알림 패널(모달)
  function openPanel() {
    const list = imminent();
    const canNotify = 'Notification' in window;
    const perm = canNotify ? Notification.permission : 'unsupported';

    const body = list.length
      ? `<div class="task-mini-list">` + list.map(t => {
          const sub = t.subjectId ? TM.store.getSubject(t.subjectId) : null;
          const status = U.statusOf(t);
          const overdueFlag = U.ddayNum(t.due) < 0;
          return `<div class="task-mini">
            <span class="dot ${status}"></span>
            <span class="tm-title" title="${esc(t.title)}">${esc(t.title)}</span>
            ${sub ? `<span class="subject-tag" style="background:${sub.color}">${esc(sub.name)}</span>` : ''}
            <span class="badge ${status === 'red' ? 'dday-red' : 'dday-yellow'}">${overdueFlag ? '지남 ' : ''}${U.ddayLabel(t.due)}</span>
          </div>`;
        }).join('') + `</div>`
      : `<div class="empty" style="padding:30px"><div class="em-ico">😌</div><p>마감 3일 이내 미완료 과제가 없어요.</p></div>`;

    const permBtn = perm === 'granted'
      ? `<p class="muted" style="margin-top:14px">✅ 브라우저 알림이 켜져 있어요. 앱을 열 때 마감 임박 과제를 알려드려요.</p>`
      : perm === 'denied'
        ? `<p class="muted" style="margin-top:14px">🔕 브라우저 알림이 차단되어 있어요. 브라우저 설정에서 허용할 수 있어요.</p>`
        : canNotify
          ? `<button class="btn btn-ghost btn-block" id="enable-notify" style="margin-top:14px">🔔 브라우저 알림 켜기</button>`
          : '';

    TM.modal.open({
      title: '마감 임박 알림',
      bodyHTML: body + permBtn,
      onMount(el) {
        const b = el.querySelector('#enable-notify');
        if (b) b.addEventListener('click', () => {
          Notification.requestPermission().then(p => {
            if (p === 'granted') { TM.toast('브라우저 알림을 켰어요 🔔', 'ok'); fireBrowserNotice(); }
            TM.modal.close();
          });
        });
      }
    });
  }

  // 브라우저 알림 발송(권한 있을 때)
  function fireBrowserNotice() {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const list = imminent();
    if (!list.length) return;
    const top = list[0];
    new Notification('TaskMate · 마감 임박 과제', {
      body: `${U.ddayLabel(top.due)} ${top.title}` + (list.length > 1 ? ` 외 ${list.length - 1}건` : ''),
      icon: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Ctext y="78" font-size="80"%3E📚%3C/text%3E%3C/svg%3E'
    });
  }

  // 로그인 직후 호출: 점 갱신 + (권한 있으면) 브라우저 알림
  function onEnter() {
    refreshDot();
    fireBrowserNotice();
  }

  return { refreshDot, openPanel, onEnter };
})();
