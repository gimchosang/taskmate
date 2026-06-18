/* =========================================================
   subjects.js
   - 수강 과목 관리 (PRD 3-2): 등록 / 수정 / 삭제 / 목록
   ========================================================= */

TM.subjects = (function () {
  const $ = s => document.querySelector(s);
  const esc = TM.util.esc;
  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

  /* ---------- 목록 렌더링 ---------- */
  function render() {
    const subs = TM.store.getSubjects();
    const tasks = TM.store.getTasks();
    const box = $('#subject-list');

    if (!subs.length) {
      box.innerHTML = `<div class="empty">
        <div class="em-ico">📖</div>
        <p>등록된 과목이 없습니다.<br>오른쪽 위 <b>+ 과목 등록</b> 버튼으로 수강 과목을 추가해 보세요.</p>
      </div>`;
      return;
    }

    box.innerHTML = subs.map(s => {
      const count = tasks.filter(t => t.subjectId === s.id);
      const doneCount = count.filter(t => t.done).length;
      return `<div class="subject-card" style="border-top-color:${s.color}">
        <h4>${esc(s.name)}</h4>
        <div class="sc-prof">${esc(s.professor) || '교수명 미입력'}</div>
        <div class="sc-time">🕒 ${esc(s.day) || '-'} · ${esc(s.period) || '-'}</div>
        <div class="sc-foot">
          <span class="sc-count">과제 ${count.length}개 · 완료 ${doneCount}개</span>
          <span>
            <button class="btn-icon" data-edit="${s.id}" title="수정">✏️</button>
            <button class="btn-icon" data-del="${s.id}" title="삭제">🗑️</button>
          </span>
        </div>
      </div>`;
    }).join('');

    box.querySelectorAll('[data-edit]').forEach(b =>
      b.addEventListener('click', () => openForm(b.dataset.edit)));
    box.querySelectorAll('[data-del]').forEach(b =>
      b.addEventListener('click', () => confirmDelete(b.dataset.del)));
  }

  /* ---------- 등록/수정 폼 ---------- */
  function openForm(id) {
    const sub = id ? TM.store.getSubject(id) : null;
    const cur = sub || { name: '', professor: '', day: '월', period: '', color: TM.store.PALETTE[0] };

    const dayOpts = DAYS.map(d => `<option value="${d}" ${cur.day === d ? 'selected' : ''}>${d}요일</option>`).join('');
    const swatches = TM.store.PALETTE.map(c =>
      `<span class="color-swatch ${cur.color === c ? 'sel' : ''}" data-color="${c}" style="background:${c}"></span>`
    ).join('');

    TM.modal.open({
      title: sub ? '과목 수정' : '과목 등록',
      bodyHTML: `
        <div class="form-grid">
          <label>과목명 *
            <input type="text" id="f-name" value="${esc(cur.name)}" placeholder="예: 자료구조" />
          </label>
          <label>교수명
            <input type="text" id="f-prof" value="${esc(cur.professor)}" placeholder="예: 김교수" />
          </label>
          <div class="form-row">
            <label>강의 요일
              <select id="f-day">${dayOpts}</select>
            </label>
            <label>강의 시간/교시
              <input type="text" id="f-period" value="${esc(cur.period)}" placeholder="예: 3-4교시" />
            </label>
          </div>
          <div>
            <label style="margin-bottom:2px">과목 색상</label>
            <div class="color-picker" id="f-colors">${swatches}</div>
          </div>
          <p class="auth-error" id="f-err"></p>
          <div class="modal-actions">
            <button class="btn btn-ghost" id="f-cancel">취소</button>
            <button class="btn btn-primary" id="f-save">${sub ? '수정' : '등록'}</button>
          </div>
        </div>`,
      onMount(body) {
        let color = cur.color;
        body.querySelectorAll('.color-swatch').forEach(sw => {
          sw.addEventListener('click', () => {
            body.querySelectorAll('.color-swatch').forEach(x => x.classList.remove('sel'));
            sw.classList.add('sel');
            color = sw.dataset.color;
          });
        });
        body.querySelector('#f-cancel').addEventListener('click', TM.modal.close);
        body.querySelector('#f-save').addEventListener('click', () => {
          const name = body.querySelector('#f-name').value.trim();
          if (!name) { body.querySelector('#f-err').textContent = '과목명을 입력해 주세요.'; return; }
          TM.store.saveSubject({
            id: sub ? sub.id : null,
            name,
            professor: body.querySelector('#f-prof').value.trim(),
            day: body.querySelector('#f-day').value,
            period: body.querySelector('#f-period').value.trim(),
            color
          });
          TM.modal.close();
          TM.toast(sub ? '과목을 수정했어요.' : '과목을 등록했어요.', 'ok');
          TM.refreshAll();
        });
      }
    });
  }

  /* ---------- 삭제 ---------- */
  function confirmDelete(id) {
    const sub = TM.store.getSubject(id);
    if (!sub) return;
    TM.confirm(
      `'${sub.name}' 과목을 삭제할까요?<br><span class="muted">이 과목의 과제는 '미분류'로 보존됩니다.</span>`,
      () => {
        TM.store.deleteSubject(id);
        TM.toast('과목을 삭제했어요.', 'warn');
        TM.refreshAll();
      }
    );
  }

  return { render, openForm };
})();
