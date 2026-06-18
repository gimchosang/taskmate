/* =========================================================
   calendar.js  (PRD 3-5)
   - FullCalendar로 과제/시험 마감 일정을 달력에 시각화
   - 상태별 색상 매핑(임박=빨강 / 진행=노랑 / 완료=초록)
   - 일정 클릭 → 과제 상세, 날짜 클릭 → 해당 날짜로 과제 등록
   ========================================================= */

TM.calendar = (function () {
  let cal = null;

  // 과제 → FullCalendar 이벤트 변환
  function toEvents() {
    return TM.store.getTasks().filter(t => t.due).map(t => {
      const status = TM.util.statusOf(t);          // red | yellow | green
      const color = TM.util.STATUS_COLOR[status];
      const sub = t.subjectId ? TM.store.getSubject(t.subjectId) : null;
      return {
        id: t.id,
        title: (t.done ? '✓ ' : '') + (sub ? `[${sub.name}] ` : '') + t.title,
        start: t.due,
        backgroundColor: color,
        borderColor: color,
        extendedProps: { taskId: t.id }
      };
    });
  }

  function render() {
    const el = document.getElementById('calendar');
    if (!el) return;
    const visible = el.offsetParent !== null;   // 캘린더 뷰가 화면에 보이는가

    if (!cal) {
      // 보이지 않을 때는 생성을 미룬다(크기 0으로 잘못 그려지는 문제 방지)
      if (!visible) return;
      cal = new FullCalendar.Calendar(el, {
        locale: 'ko',
        initialView: 'dayGridMonth',
        height: 'auto',
        headerToolbar: { left: 'prev,next today', center: 'title', right: 'dayGridMonth,listWeek' },
        buttonText: { today: '오늘', month: '월간', list: '주간 목록' },
        dayMaxEvents: 3,
        events: toEvents(),
        // 일정 클릭 → 과제 수정 모달
        eventClick(info) {
          const tid = info.event.extendedProps.taskId;
          if (tid) TM.tasks.openForm(tid);
        },
        // 날짜 클릭 → 그 날짜를 마감일로 과제 등록
        dateClick(info) {
          TM.tasks.openForm(null, info.dateStr + 'T23:59');
        }
      });
      cal.render();
    } else {
      // 데이터 갱신 시 이벤트만 교체
      cal.removeAllEvents();
      toEvents().forEach(e => cal.addEvent(e));
      if (visible) cal.updateSize();   // 보일 때만 크기 재계산
    }
  }

  return { render };
})();
