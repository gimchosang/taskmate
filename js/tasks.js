/* =========================================================
   tasks.js  (핵심 도메인 — PRD 3-3)
   - 과제 등록 / 조회 / 필터 / 정렬 / 완료 상태 제어 / 수정 / 삭제
   ========================================================= */

TM.tasks = (function () {
  const $ = s => document.querySelector(s);
  const esc = TM.util.esc;
  const U = TM.util;

  /* ---------- 과목 필터 select 채우기 ---------- */
  function fillSubjectFilter() {
    const sel = $('#filter-subject');
    const cur = sel.value || 'all';
    const subs = TM.store.getSubjects();
    sel.innerHTML = '<option value="all">전체 과목</option>'
      + subs.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')
      + '<option value="none">미분류</option>';
    sel.value = [...sel.options].some(o => o.value === cur) ? cur : 'all';
  }

  /* ---------- 정렬 + 필터된 과제 목록 ---------- */
  function getFiltered() {
    let list = TM.store.getTasks();
    const subj = $('#filter-subject').value;
    const status = $('#filter-status').value;
    const sort = $('#sort-tasks').value;

    if (subj === 'none') list = list.filter(t => !t.subjectId);
    else if (subj !== 'all') list = list.filter(t => t.subjectId === subj);

    if (status === 'todo') list = list.filter(t => !t.done);
    else if (status === 'done') list = list.filter(t => t.done);

    list = list.slice();
    if (sort === 'due') {
      // 마감 임박순: 미완료 우선 → 마감일 빠른 순
      list.sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return new Date(a.due || '9999') - new Date(b.due || '9999');
      });
    } else if (sort === 'priority') {
      list.sort((a, b) => (U.PRI[b.priority]?.weight || 0) - (U.PRI[a.priority]?.weight || 0));
    } else { // created
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }
    return list;
  }

  /* ---------- 과제 한 장(카드) HTML ---------- */
  function cardHTML(t) {
    const sub = t.subjectId ? TM.store.getSubject(t.subjectId) : null;
    const status = U.statusOf(t);           // red | yellow | green
    const ddNum = U.ddayNum(t.due);
    const ddCls = t.done ? 'dday-green' : (status === 'red' ? 'dday-red' : 'dday-yellow');
    const overdue = !t.done && ddNum !== null && ddNum < 0;
    const pri = U.PRI[t.priority] || U.PRI.mid;

    const subTag = sub
      ? `<span class="subject-tag" style="background:${sub.color}">${esc(sub.name)}</span>`
      : `<span class="subject-tag" style="background:#9aa1ad">미분류</span>`;

    return `<div class="task-card s-${status} ${t.done ? 'done' : ''}" data-id="${t.id}">
      <div class="task-check ${t.done ? 'done' : ''}" data-toggle="${t.id}" title="완료 체크">${t.done ? '✓' : ''}</div>
      <div class="task-main">
        <div class="task-title-row">
          <span class="task-title">${esc(t.title)}</span>
          ${subTag}
          <span class="badge ${pri.cls}">${pri.label}</span>
        </div>
        <div class="task-sub">
          <span>📅 ${U.fmtDateTime(t.due)}</span>
          ${t.due ? `<span class="badge ${ddCls}">${overdue ? '마감 지남 · ' : ''}${U.ddayLabel(t.due)}</span>` : ''}
        </div>
        ${t.desc ? `<div class="task-desc">${esc(t.desc)}</div>` : ''}
      </div>
      <div class="task-actions">
        <button class="btn-icon" data-edit="${t.id}" title="수정">✏️</button>
        <button class="btn-icon" data-del="${t.id}" title="삭제">🗑️</button>
      </div>
    </div>`;
  }

  /* ---------- 목록 렌더링 ---------- */
  function render() {
    fillSubjectFilter();
    const list = getFiltered();
    const box = $('#task-list');

    if (!list.length) {
      box.innerHTML = `<div class="empty">
        <div class="em-ico">✅</div>
        <p>표시할 과제가 없습니다.<br><b>+ 과제 등록</b> 버튼으로 할 일을 추가해 보세요.</p>
      </div>`;
      return;
    }
    box.innerHTML = list.map(cardHTML).join('');

    box.querySelectorAll('[data-toggle]').forEach(el =>
      el.addEventListener('click', () => {
        TM.store.toggleTask(el.dataset.toggle);
        TM.refreshAll();
      }));
    box.querySelectorAll('[data-edit]').forEach(el =>
      el.addEventListener('click', () => openForm(el.dataset.edit)));
    box.querySelectorAll('[data-del]').forEach(el =>
      el.addEventListener('click', () => confirmDelete(el.dataset.del)));
  }

  /* ---------- 등록/수정 폼 ---------- */
  function openForm(id, presetDate) {
    const task = id ? TM.store.getTask(id) : null;
    const subs = TM.store.getSubjects();
    const cur = task || {
      subjectId: subs[0]?.id || '', title: '', desc: '',
      due: presetDate || defaultDue(), priority: 'mid', done: false
    };

    const subOpts = subs.length
      ? subs.map(s => `<option value="${s.id}" ${cur.subjectId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')
      : '';
    const noSubOpt = `<option value="" ${!cur.subjectId ? 'selected' : ''}>미분류</option>`;

    TM.modal.open({
      title: task ? '과제 수정' : '과제 등록',
      bodyHTML: `
        <div class="form-grid">
          <label>과목
            <select id="t-subject">${subOpts}${noSubOpt}</select>
          </label>
          <label>과제명 *
            <input type="text" id="t-title" value="${esc(cur.title)}" placeholder="예: 3장 연습문제 풀이" />
          </label>
          <label>설명 / 요구사항
            <textarea id="t-desc" placeholder="과제 상세 내용을 적어두면 좋아요.">${esc(cur.desc)}</textarea>
          </label>
          <label>마감일시 *
            <input type="datetime-local" id="t-due" value="${esc(cur.due)}" />
          </label>
          <div>
            <label style="margin-bottom:6px">중요도</label>
            <div class="pri-options">
              <label><input type="radio" name="t-pri" value="high" ${cur.priority === 'high' ? 'checked' : ''}><span>상</span></label>
              <label><input type="radio" name="t-pri" value="mid" ${cur.priority === 'mid' ? 'checked' : ''}><span>중</span></label>
              <label><input type="radio" name="t-pri" value="low" ${cur.priority === 'low' ? 'checked' : ''}><span>하</span></label>
            </div>
          </div>
          <p class="auth-error" id="t-err"></p>
          <div class="modal-actions">
            <button class="btn btn-ghost" id="t-cancel">취소</button>
            <button class="btn btn-primary" id="t-save">${task ? '수정' : '등록'}</button>
          </div>
        </div>`,
      onMount(body) {
        body.querySelector('#t-cancel').addEventListener('click', TM.modal.close);
        body.querySelector('#t-save').addEventListener('click', () => {
          const title = body.querySelector('#t-title').value.trim();
          const dueVal = body.querySelector('#t-due').value;
          const err = body.querySelector('#t-err');
          if (!title) { err.textContent = '과제명을 입력해 주세요.'; return; }
          if (!dueVal) { err.textContent = '마감일시를 설정해 주세요.'; return; }
          TM.store.saveTask({
            id: task ? task.id : null,
            createdAt: task ? task.createdAt : null,
            subjectId: body.querySelector('#t-subject').value || null,
            title,
            desc: body.querySelector('#t-desc').value.trim(),
            due: dueVal,
            priority: body.querySelector('input[name="t-pri"]:checked').value,
            done: task ? task.done : false
          });
          TM.modal.close();
          TM.toast(task ? '과제를 수정했어요.' : '과제를 등록했어요. 화이팅! 💪', 'ok');
          TM.refreshAll();
        });
      }
    });
  }

  // 기본 마감일: 내일 23:59
  function defaultDue() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T23:59`;
  }

  /* ---------- 삭제 ---------- */
  function confirmDelete(id) {
    const t = TM.store.getTask(id);
    if (!t) return;
    TM.confirm(`'${t.title}' 과제를 삭제할까요?`, () => {
      TM.store.deleteTask(id);
      TM.toast('과제를 삭제했어요.', 'warn');
      TM.refreshAll();
    });
  }

  return { render, openForm, fillSubjectFilter };
})();
