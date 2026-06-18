/* =========================================================
   app.js
   - 전체 초기화 / 화면 전환(로그인↔앱) / 뷰 라우팅
   - 공통 UI: 모달, 확인창, 토스트
   - 데이터 변경 후 전체 화면 갱신(refreshAll)
   ========================================================= */

(function () {
  const $ = s => document.querySelector(s);

  /* ---------- 토스트 ---------- */
  TM.toast = function (msg, type) {
    const wrap = $('#toast-wrap');
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; }, 2600);
    setTimeout(() => el.remove(), 3000);
  };

  /* ---------- 모달 ---------- */
  TM.modal = {
    open({ title, bodyHTML, onMount }) {
      $('#modal-title').innerHTML = title;
      $('#modal-body').innerHTML = bodyHTML;
      $('#modal-root').classList.remove('hidden');
      if (typeof onMount === 'function') onMount($('#modal-body'));
    },
    close() {
      $('#modal-root').classList.add('hidden');
      $('#modal-body').innerHTML = '';
    }
  };

  /* ---------- 확인창 ---------- */
  TM.confirm = function (message, onYes) {
    TM.modal.open({
      title: '확인',
      bodyHTML: `
        <p class="confirm-text">${message}</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="c-no">취소</button>
          <button class="btn btn-danger" id="c-yes">삭제</button>
        </div>`,
      onMount(body) {
        body.querySelector('#c-no').addEventListener('click', TM.modal.close);
        body.querySelector('#c-yes').addEventListener('click', () => { TM.modal.close(); onYes && onYes(); });
      }
    });
  };

  /* ---------- 전체 화면 갱신 ---------- */
  TM.refreshAll = function () {
    TM.dashboard.render();
    TM.tasks.render();
    TM.subjects.render();
    TM.stats.render();
    TM.calendar.render();
    TM.notify.refreshDot();
  };

  /* ---------- 뷰 라우팅 ---------- */
  const TITLES = { dashboard: '대시보드', tasks: '과제 관리', calendar: '캘린더', subjects: '수강 과목', stats: '학업 통계' };

  function switchView(name) {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.view === name));
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
    $('#page-title').textContent = TITLES[name] || 'TaskMate';
    closeSidebar();
    TM.refreshAll();   // 새로 보이는 뷰(캘린더/통계 등) 렌더 보장
  }

  /* ---------- 모바일 사이드바 ---------- */
  function openSidebar() { $('#sidebar').classList.add('open'); $('#backdrop').classList.add('show'); }
  function closeSidebar() { $('#sidebar').classList.remove('open'); $('#backdrop').classList.remove('show'); }

  /* ---------- 화면 전환: 로그인 ↔ 앱 ---------- */
  TM.app = {
    showApp() {
      const u = TM.store.currentUser();
      if (!u) return TM.app.showAuth();
      $('#auth-screen').classList.add('hidden');
      $('#app-screen').classList.remove('hidden');
      $('#user-name').textContent = u.name;
      $('#user-id').textContent = u.studentId;
      $('#user-avatar').textContent = (u.name || 'U').charAt(0);
      switchView('dashboard');
      TM.notify.onEnter();
    },
    showAuth() {
      TM.store.clearSession();
      $('#app-screen').classList.add('hidden');
      $('#auth-screen').classList.remove('hidden');
    }
  };

  /* ---------- 이벤트 바인딩 ---------- */
  function bindEvents() {
    // 내비게이션
    document.querySelectorAll('.nav-item').forEach(n =>
      n.addEventListener('click', () => switchView(n.dataset.view)));

    // 로그아웃
    $('#logout-btn').addEventListener('click', () => { TM.app.showAuth(); TM.toast('로그아웃 되었습니다.'); });

    // 추가 버튼
    $('#add-task-btn').addEventListener('click', () => TM.tasks.openForm());
    $('#add-subject-btn').addEventListener('click', () => TM.subjects.openForm());

    // 과제 필터/정렬
    ['#filter-subject', '#filter-status', '#sort-tasks'].forEach(sel =>
      $(sel).addEventListener('change', () => TM.tasks.render()));

    // 알림
    $('#notify-btn').addEventListener('click', () => TM.notify.openPanel());

    // 모바일 사이드바
    $('#menu-toggle').addEventListener('click', openSidebar);
    $('#backdrop').addEventListener('click', closeSidebar);

    // 모달 닫기 (X / 배경 / ESC)
    $('#modal-close').addEventListener('click', TM.modal.close);
    $('#modal-backdrop').addEventListener('click', TM.modal.close);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !$('#modal-root').classList.contains('hidden')) TM.modal.close();
    });
  }

  /* ---------- 시작 ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    TM.auth.init();
    bindEvents();
    // 기존 세션이 있으면 바로 앱으로, 없으면 로그인 화면
    if (TM.store.currentUser()) TM.app.showApp();
    else $('#auth-screen').classList.remove('hidden');
  });
})();
