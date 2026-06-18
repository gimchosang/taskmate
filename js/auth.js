/* =========================================================
   auth.js
   - 회원가입 / 로그인 / 로그아웃 / 세션 처리 (PRD 3-1)
   - 데모 계정 + 샘플 데이터 시드(seed)
   - 화면 전환은 TM.app.showApp() / TM.app.showAuth() 사용
   ========================================================= */

TM.auth = (function () {
  const $ = s => document.querySelector(s);

  /* ---------- 로그인/회원가입 탭 전환 ---------- */
  function initTabs() {
    document.querySelectorAll('.auth-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const isLogin = tab.dataset.tab === 'login';
        $('#login-form').classList.toggle('hidden', !isLogin);
        $('#signup-form').classList.toggle('hidden', isLogin);
        $('#login-error').textContent = '';
        $('#signup-error').textContent = '';
      });
    });
  }

  /* ---------- 회원가입 ---------- */
  function initSignup() {
    $('#signup-form').addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target;
      const studentId = f.studentId.value.trim();
      const name = f.name.value.trim();
      const email = f.email.value.trim();
      const pw = f.password.value;
      const pw2 = f.passwordConfirm.value;
      const err = $('#signup-error');
      err.textContent = '';

      // 유효성 검사
      if (!/^\d{6,12}$/.test(studentId)) { err.textContent = '학번은 숫자 6~12자리로 입력해 주세요.'; return; }
      if (pw.length < 6) { err.textContent = '비밀번호는 6자 이상이어야 합니다.'; return; }
      if (pw !== pw2) { err.textContent = '비밀번호가 일치하지 않습니다.'; return; }
      if (TM.store.findUser(studentId)) { err.textContent = '이미 등록된 학번입니다.'; return; }
      if (TM.store.findUser(email)) { err.textContent = '이미 등록된 이메일입니다.'; return; }

      // 저장 (※ 학습용 데모이므로 비밀번호를 단순 저장합니다.
      //   실서비스라면 서버에서 해시(bcrypt 등) 처리가 필요합니다.)
      TM.store.addUser({ studentId, name, email, password: pw });
      TM.store.setSession(studentId);
      TM.toast('회원가입 완료! 환영합니다 🎉', 'ok');
      TM.app.showApp();
      f.reset();
    });
  }

  /* ---------- 로그인 ---------- */
  function initLogin() {
    $('#login-form').addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target;
      const loginId = f.loginId.value.trim();
      const pw = f.password.value;
      const err = $('#login-error');
      err.textContent = '';

      const user = TM.store.findUser(loginId);
      if (!user || user.password !== pw) {
        err.textContent = '학번/이메일 또는 비밀번호가 올바르지 않습니다.';
        return;
      }
      TM.store.setSession(user.studentId);
      TM.toast(`${user.name}님, 환영합니다 👋`, 'ok');
      TM.app.showApp();
      f.reset();
    });
  }

  /* ---------- 데모 로그인 (샘플 데이터 자동 생성) ---------- */
  function initDemo() {
    $('#demo-login').addEventListener('click', () => {
      const DEMO_ID = '2024000000';
      if (!TM.store.findUser(DEMO_ID)) {
        TM.store.addUser({ studentId: DEMO_ID, name: '김데모', email: 'demo@korea.ac.kr', password: 'demo' });
        TM.store.setSession(DEMO_ID);
        seedDemoData();
      } else {
        TM.store.setSession(DEMO_ID);
      }
      TM.toast('데모 계정으로 둘러보는 중이에요 🚀', 'ok');
      TM.app.showApp();
    });
  }

  // datetime-local 형식('YYYY-MM-DDTHH:mm')의 마감일 문자열을 오늘 기준 offset일로 생성
  function due(offsetDays, hh, mm) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + offsetDays);
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(hh)}:${p(mm)}`;
  }

  // 데모용 과목/과제 시드 (현재 세션 사용자에게 저장)
  function seedDemoData() {
    const P = TM.store.PALETTE;
    const subs = [
      { name: 'SW프로그래밍의 기초', professor: '이승은', day: '월', period: '3-4교시', color: P[0] },
      { name: '자료구조', professor: '김교수', day: '화', period: '1-2교시', color: P[1] },
      { name: '운영체제', professor: '박교수', day: '수', period: '5-6교시', color: P[2] },
      { name: '선형대수학', professor: '최교수', day: '목', period: '2-3교시', color: P[3] },
      { name: '대학영어', professor: 'Smith', day: '금', period: '4교시', color: P[4] }
    ].map(s => TM.store.saveSubject(s));

    const id = i => subs[i].id;
    const tasks = [
      { subjectId: id(0), title: '바이브코딩 기말 과제 제출', desc: 'PRD 기반 웹앱 제작 후 GitHub Pages 링크 제출', due: due(3, 23, 59), priority: 'high', done: false },
      { subjectId: id(1), title: '연결 리스트 구현 과제', desc: '단일/이중 연결 리스트 직접 구현', due: due(1, 18, 0), priority: 'high', done: false },
      { subjectId: id(2), title: '프로세스 스케줄링 보고서', desc: 'FCFS, SJF, RR 비교 분석', due: due(0, 21, 0), priority: 'high', done: false },
      { subjectId: id(3), title: '3장 연습문제 풀이', desc: '행렬식과 역행렬 단원', due: due(2, 13, 0), priority: 'mid', done: false },
      { subjectId: id(4), title: 'Essay Writing #4', desc: 'Topic: My Future Career (500 words)', due: due(5, 9, 0), priority: 'mid', done: false },
      { subjectId: id(1), title: '퀴즈 2 대비', desc: '스택/큐 단원 복습', due: due(6, 10, 0), priority: 'low', done: false },
      { subjectId: id(2), title: '실습 1: 쉘 명령어', desc: '기본 리눅스 명령어 실습 제출', due: due(-2, 23, 59), priority: 'mid', done: true },
      { subjectId: id(0), title: '1주차 실습 과제', desc: 'HTML 기초 따라하기', due: due(-5, 23, 59), priority: 'low', done: true },
      { subjectId: id(3), title: '2장 과제', desc: '벡터 공간 기초', due: due(-1, 23, 59), priority: 'mid', done: false }
    ];
    tasks.forEach(t => TM.store.saveTask(t));
  }

  function init() { initTabs(); initSignup(); initLogin(); initDemo(); }

  return { init };
})();
