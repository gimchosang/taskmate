/* =========================================================
   storage.js
   - 데이터 계층: 브라우저 localStorage에 모든 데이터를 저장한다.
   - 서버/DB가 없는 정적 웹앱이므로, PRD의 SQLite 역할을 localStorage가 대신한다.
   - 공통 유틸(날짜, D-Day 계산, ID 생성 등)도 여기에 모은다.

   데이터 구조 (PRD 4-2 반영):
     db = {
       users: [ { studentId, name, email, password } ],   // User
       session: studentId | null,                          // 로그인 세션
       data: {                                             // 사용자별 데이터
         [studentId]: {
           subjects: [ { id, name, professor, day, period, color } ],  // Subject
           tasks:    [ { id, subjectId, title, desc, due, priority, done, createdAt } ] // Task
         }
       }
     }
   ========================================================= */

window.TM = window.TM || {};

TM.store = (function () {
  const KEY = 'taskmate_db_v1';

  // 색상 팔레트 (과목 색상 선택용)
  const PALETTE = ['#8b1a2b', '#2563eb', '#059669', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#4b5563'];

  function emptyDb() {
    return { users: [], session: null, data: {} };
  }

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return emptyDb();
      const db = JSON.parse(raw);
      // 안전장치: 누락된 키 보정
      db.users = db.users || [];
      db.data = db.data || {};
      if (!('session' in db)) db.session = null;
      return db;
    } catch (e) {
      console.error('DB 읽기 실패, 초기화합니다.', e);
      return emptyDb();
    }
  }

  function write(db) {
    localStorage.setItem(KEY, JSON.stringify(db));
  }

  // ----- 사용자 -----
  function getUsers() { return read().users; }

  function findUser(idOrEmail) {
    const u = idOrEmail.trim().toLowerCase();
    return read().users.find(
      x => x.studentId.toLowerCase() === u || x.email.toLowerCase() === u
    );
  }

  function addUser(user) {
    const db = read();
    db.users.push(user);
    db.data[user.studentId] = { subjects: [], tasks: [] };
    write(db);
  }

  // ----- 세션 -----
  function getSession() { return read().session; }
  function setSession(studentId) { const db = read(); db.session = studentId; write(db); }
  function clearSession() { const db = read(); db.session = null; write(db); }
  function currentUser() {
    const db = read();
    if (!db.session) return null;
    return db.users.find(u => u.studentId === db.session) || null;
  }

  // ----- 사용자별 데이터 헬퍼 -----
  function bucket(db) {
    const sid = db.session;
    if (!sid) return null;
    if (!db.data[sid]) db.data[sid] = { subjects: [], tasks: [] };
    return db.data[sid];
  }

  // ----- 과목(Subject) CRUD -----
  function getSubjects() { const db = read(); const b = bucket(db); return b ? b.subjects : []; }
  function getSubject(id) { return getSubjects().find(s => s.id === id) || null; }

  function saveSubject(sub) {
    const db = read(); const b = bucket(db); if (!b) return;
    if (sub.id) {
      const i = b.subjects.findIndex(s => s.id === sub.id);
      if (i > -1) b.subjects[i] = sub;
    } else {
      sub.id = TM.util.uid();
      b.subjects.push(sub);
    }
    write(db);
    return sub;
  }

  function deleteSubject(id) {
    const db = read(); const b = bucket(db); if (!b) return;
    b.subjects = b.subjects.filter(s => s.id !== id);
    // 과목 삭제 시 해당 과목의 과제는 '미분류'로 남긴다(과제 자체는 보존).
    b.tasks.forEach(t => { if (t.subjectId === id) t.subjectId = null; });
    write(db);
  }

  // ----- 과제(Task) CRUD -----
  function getTasks() { const db = read(); const b = bucket(db); return b ? b.tasks : []; }
  function getTask(id) { return getTasks().find(t => t.id === id) || null; }

  function saveTask(task) {
    const db = read(); const b = bucket(db); if (!b) return;
    if (task.id) {
      const i = b.tasks.findIndex(t => t.id === task.id);
      if (i > -1) b.tasks[i] = task;
    } else {
      task.id = TM.util.uid();
      task.createdAt = new Date().toISOString();
      b.tasks.push(task);
    }
    write(db);
    return task;
  }

  function toggleTask(id) {
    const db = read(); const b = bucket(db); if (!b) return;
    const t = b.tasks.find(x => x.id === id);
    if (t) { t.done = !t.done; write(db); }
    return t;
  }

  function deleteTask(id) {
    const db = read(); const b = bucket(db); if (!b) return;
    b.tasks = b.tasks.filter(t => t.id !== id);
    write(db);
  }

  return {
    PALETTE,
    getUsers, findUser, addUser,
    getSession, setSession, clearSession, currentUser,
    getSubjects, getSubject, saveSubject, deleteSubject,
    getTasks, getTask, saveTask, toggleTask, deleteTask,
    _read: read, _write: write, _key: KEY
  };
})();


/* =========================================================
   TM.util : 공통 유틸리티
   ========================================================= */
TM.util = (function () {

  // 고유 ID 생성
  function uid() {
    return 'id-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36);
  }

  // 'YYYY-MM-DDTHH:mm' 형태의 로컬 datetime 문자열을 Date로 변환
  function parseDue(due) { return due ? new Date(due) : null; }

  // 날짜만 비교하기 위해 자정 기준 Date 반환
  function atMidnight(d) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
  }

  // D-Day 계산: 오늘 0시와 마감일 0시의 일수 차 (음수 = 지남)
  function ddayNum(due) {
    if (!due) return null;
    const today = atMidnight(new Date());
    const target = atMidnight(new Date(due));
    return Math.round((target - today) / 86400000);
  }

  // D-Day 라벨 ("D-3", "D-DAY", "D+2")
  function ddayLabel(due) {
    const n = ddayNum(due);
    if (n === null) return '';
    if (n === 0) return 'D-DAY';
    return n > 0 ? `D-${n}` : `D+${Math.abs(n)}`;
  }

  // PRD 색상 규칙에 따른 상태 판정
  //  - 완료            → green
  //  - 미완료 & D-3 이내(지난 것 포함) → red
  //  - 미완료 & D-3 초과 → yellow
  function statusOf(task) {
    if (task.done) return 'green';
    const n = ddayNum(task.due);
    if (n === null) return 'yellow';
    return n <= 3 ? 'red' : 'yellow';
  }

  const STATUS_COLOR = { red: '#dc2626', yellow: '#d97706', green: '#16a34a' };

  // 사람이 읽기 좋은 날짜/시간
  function fmtDateTime(due) {
    if (!due) return '마감일 없음';
    const d = new Date(due);
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${d.getMonth() + 1}월 ${d.getDate()}일(${days[d.getDay()]}) ${hh}:${mm}`;
  }

  // 우선순위 라벨/클래스
  const PRI = {
    high: { label: '중요도 상', cls: 'pri-high', weight: 3 },
    mid: { label: '중요도 중', cls: 'pri-mid', weight: 2 },
    low: { label: '중요도 하', cls: 'pri-low', weight: 1 }
  };

  // HTML 이스케이프 (사용자 입력을 안전하게 표시)
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // ISO 주차 키 (가장 바쁜 주 계산용) -> "2026-W25"
  function weekKey(due) {
    const d = new Date(due);
    d.setHours(0, 0, 0, 0);
    // 목요일 기준 ISO 주차
    d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
    const week1 = new Date(d.getFullYear(), 0, 4);
    const wk = 1 + Math.round(((d - week1) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
    return `${d.getFullYear()}-W${String(wk).padStart(2, '0')}`;
  }

  return { uid, parseDue, atMidnight, ddayNum, ddayLabel, statusOf, STATUS_COLOR, fmtDateTime, PRI, esc, weekKey };
})();
