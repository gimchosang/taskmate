/* =========================================================
   stats.js  (PRD 3-7)
   - 학업 통계 및 성실도 피드백
   - 전체 완료율, 과목별 완료율, 중요도 분포, 지연/미제출, 가장 바쁜 주
   - Chart.js로 시각화
   ========================================================= */

TM.stats = (function () {
  const $ = s => document.querySelector(s);
  const U = TM.util;
  let charts = {};   // 차트 인스턴스 보관(재렌더 시 파괴)

  // 통계 수치 집계
  function compute() {
    const tasks = TM.store.getTasks();
    const subs = TM.store.getSubjects();
    const total = tasks.length;
    const done = tasks.filter(t => t.done).length;
    const todo = total - done;
    const overdue = tasks.filter(t => !t.done && U.ddayNum(t.due) !== null && U.ddayNum(t.due) < 0).length;
    const rate = total ? Math.round((done / total) * 100) : 0;

    // 과목별 완료율
    const bySubject = subs.map(s => {
      const arr = tasks.filter(t => t.subjectId === s.id);
      const d = arr.filter(t => t.done).length;
      return { name: s.name, color: s.color, total: arr.length, done: d, rate: arr.length ? Math.round(d / arr.length * 100) : 0 };
    });

    // 중요도 분포
    const pri = {
      high: tasks.filter(t => t.priority === 'high').length,
      mid: tasks.filter(t => t.priority === 'mid').length,
      low: tasks.filter(t => t.priority === 'low').length
    };

    // 가장 바쁜 주 (마감 기준)
    const weekCount = {};
    tasks.forEach(t => { if (t.due) { const k = U.weekKey(t.due); weekCount[k] = (weekCount[k] || 0) + 1; } });
    let busiest = null, max = 0;
    Object.entries(weekCount).forEach(([k, v]) => { if (v > max) { max = v; busiest = k; } });

    return { total, done, todo, overdue, rate, bySubject, pri, busiest, busiestCount: max };
  }

  /* ---------- 통계 카드 ---------- */
  function renderCards(c) {
    $('#stats-cards').innerHTML = `
      <div class="stat-card accent-crimson"><div class="num">${c.rate}%</div><div class="lbl">전체 완료율</div></div>
      <div class="stat-card"><div class="num">${c.total}</div><div class="lbl">전체 과제</div></div>
      <div class="stat-card accent-green"><div class="num">${c.done}</div><div class="lbl">완료</div></div>
      <div class="stat-card accent-red"><div class="num">${c.overdue}</div><div class="lbl">지연/미제출</div></div>`;
  }

  /* ---------- 차트 ---------- */
  function destroy() { Object.values(charts).forEach(ch => ch && ch.destroy()); charts = {}; }

  function renderCharts(c) {
    destroy();

    // 1) 전체 진행 현황 (도넛)
    charts.overall = new Chart($('#chart-overall'), {
      type: 'doughnut',
      data: {
        labels: ['완료', '미완료'],
        datasets: [{ data: [c.done, c.todo], backgroundColor: ['#16a34a', '#e6e8ec'], borderWidth: 0 }]
      },
      options: { plugins: { legend: { position: 'bottom' } }, cutout: '65%', maintainAspectRatio: false }
    });

    // 2) 과목별 완료율 (가로 막대)
    charts.subject = new Chart($('#chart-subject'), {
      type: 'bar',
      data: {
        labels: c.bySubject.map(s => s.name),
        datasets: [{ label: '완료율(%)', data: c.bySubject.map(s => s.rate), backgroundColor: c.bySubject.map(s => s.color), borderRadius: 6 }]
      },
      options: {
        indexAxis: 'y', maintainAspectRatio: false,
        scales: { x: { max: 100, ticks: { callback: v => v + '%' } } },
        plugins: { legend: { display: false } }
      }
    });

    // 3) 중요도 분포 (막대)
    charts.priority = new Chart($('#chart-priority'), {
      type: 'bar',
      data: {
        labels: ['상', '중', '하'],
        datasets: [{ label: '과제 수', data: [c.pri.high, c.pri.mid, c.pri.low], backgroundColor: ['#dc2626', '#d97706', '#94a3b8'], borderRadius: 6 }]
      },
      options: { maintainAspectRatio: false, scales: { y: { ticks: { stepSize: 1 } } }, plugins: { legend: { display: false } } }
    });
  }

  /* ---------- 성실도 피드백(문장) ---------- */
  function renderFeedback(c) {
    const items = [];
    if (c.total === 0) {
      items.push(['📭', '아직 등록된 과제가 없어요. 과제를 등록하면 학업 통계가 표시됩니다.']);
    } else {
      if (c.rate >= 80) items.push(['🏆', `완료율 ${c.rate}%! 아주 성실하게 과제를 수행하고 있어요.`]);
      else if (c.rate >= 50) items.push(['👍', `완료율 ${c.rate}%. 절반 이상 해냈어요. 조금만 더 힘내요!`]);
      else items.push(['🔥', `완료율 ${c.rate}%. 미뤄둔 과제부터 하나씩 처리해 볼까요?`]);

      if (c.overdue > 0) items.push(['⚠️', `마감이 지난 미완료 과제가 <b>${c.overdue}개</b> 있어요. 우선 확인이 필요해요.`]);
      else items.push(['✅', '마감을 넘긴 과제가 없어요. 일정 관리를 잘하고 있어요!']);

      const best = c.bySubject.filter(s => s.total > 0).sort((a, b) => b.rate - a.rate)[0];
      if (best) items.push(['📚', `가장 완료율이 높은 과목은 <b>${TM.util.esc(best.name)}</b> (${best.rate}%) 입니다.`]);

      if (c.busiest) items.push(['🗓️', `가장 바쁜 주간은 <b>${c.busiest}</b> 주차로, 마감 ${c.busiestCount}건이 몰려 있어요.`]);
    }
    $('#stats-feedback').innerHTML = items.map(([ico, txt]) =>
      `<div class="fb-item"><span class="fb-ico">${ico}</span><span>${txt}</span></div>`
    ).join('');
  }

  function render() {
    // 통계 뷰가 화면에 보일 때만 차트 렌더(캔버스 크기 0 방지)
    const c = compute();
    renderCards(c);
    renderFeedback(c);
    if (document.getElementById('view-stats').classList.contains('active')) {
      renderCharts(c);
    }
  }

  return { render, compute };
})();
