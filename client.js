window.__ModuleLoader__.load({
  id: 'dsh-goals-alignment',
  factory(require) {
    const { createElement: h, Fragment, useState, useMemo, useEffect, useRef } = require('react')
    const ns = 'dsh-goals-alignment'
    const labels = {
      tab: ['Goals', '目标'],
      goal: ['Goal', '目标'],
      locate: ['Review in Goals (under More on narrow screens)', '在「目标」中审阅（窄屏请打开「更多」）'],
      unavailable: ['Text renderer unavailable; see Chat', '文本组件不可用，请在 Chat 中查看'],
      loading: ['Waiting for goal records…', '正在等待目标记录…'],
      empty: ['No top-level goals recorded in this session.', '本会话还没有顶层目标记录。'],
      local: [
        'Your decisions and notes stay in this browser only. They do not change the goal or notify the agent.',
        '人工审阅决定和备注仅保存在当前浏览器。它们不会更改目标，也不会发送给 Agent。',
      ],
      status: ['DSH status', 'DSH 状态'],
      active: ['Active', '进行中'],
      paused: ['Paused', '已暂停'],
      complete: ['Marked complete', '已标记完成'],
      blocked: ['Blocked', '受阻'],
      cleared: ['Cleared', '已清除'],
      request: ['User input when the goal was created', '创建目标时的用户输入'],
      noInput: ['No user input recorded for this turn', '该轮未记录用户输入'],
      commitment: ['Original commitment', '最初承诺'],
      outcome: ['Agent review outcome', '模型复核结果'],
      unreported: ['No rating recorded', '无自评记录'],
      noOutcome: [
        'No agent assessment was recorded for this stop. DSH status alone cannot establish whether the commitment was met.',
        '本次停止没有模型复核记录。仅凭 DSH 状态无法判断承诺是否兑现。',
      ],
      notFinal: ['No final assessment at this revision.', '此版本尚无最终复核。'],
      interim: ['Interim statement', '阶段性说明'],
      lastReview: ['View last recorded review', '查看最近一次有记录的复核'],
      deliveryExcerpt: ['Delivery excerpt · not a rating', '交付摘录 · 非自评'],
      showAll: ['Read full text', '展开全文'],
      collapseText: ['Collapse', '收起'],
      newest: ['Newest first', '最新在上'],
      stopReason: ['DSH stop reason', 'DSH 停止原因'],
      reviewBasis: ['Review evidence', '复核依据'],
      feasibility: ['Feasibility statement', '可行性声明'],
      history: ['Goal timeline', '目标时间线'],
      all: ['Goals', '全部目标'],
      overview: ['Session overview', '会话概览'],
      matrix: ['Goal alignment', '目标履约矩阵'],
      pendingCount: ['awaiting review', '份声明待审阅'],
      missingCount: ['without a marked self-review', '份缺复核说明'],
      caughtUp: ['No reports awaiting review', '当前没有待审阅的声明'],
      noStops: ['No completion or block recorded yet', '尚无完成或受阻记录'],
      errors: ['Local reviews unavailable', '本地审阅记录不可读'],
      noResults: ['No reports match this filter.', '没有符合筛选条件的声明。'],
      filterHint: [
        'One row per goal · filters count individual reports',
        '每行一个目标 · 人工审阅按每次声明计数',
      ],
      filtered: [
        'Showing individual reports · select Goals to see current states',
        '按声明显示 · 点击「全部目标」查看当前状态',
      ],
      feasibilityShort: ['Feasibility', '可行性'],
      changes: ['Text edits', '目标变更'],
      provided: ['Provided', '已提供'],
      notRecorded: ['Not recorded', '无记录'],
      none: ['None', '无'],
      writing: ['Finalizing', '收尾中'],
      interrupted: ['Interrupted', '收尾中断'],
      assessment: ['Agent rating', 'Agent 自评'],
      achieved: ['Achieved', '已达成'],
      partial: ['Partial', '部分达成'],
      notAchieved: ['Not achieved', '未达成'],
      uncertain: ['Uncertain', '无法确认'],
      conflictStatus: ['DSH status and agent rating differ', 'DSH 状态与 Agent 自评不一致'],
      differs: ['Mismatch', '不一致'],
      conclusion: ['Agent conclusion', 'Agent 复核结论'],
      noConclusion: ['No explicit conclusion', '未提供明确结论'],
      snippet: ['Self-review excerpt', '复核说明摘录'],
      report: ['Self-review', '复核说明'],
      previous: ['Previous', '上一条'],
      next: ['Next', '下一条'],
      reviewDetails: ['Review & delivery', '复核与交付原文'],
      sources: ['Request & commitment', '用户要求与目标契约'],
      compare: ['Compare edits', '查看目标差异'],
      before: ['Before', '变更前'],
      after: ['After', '变更后'],
      clipped: [
        'Displayed excerpts are identical. Check the original records.',
        '可见摘录相同，请查阅原始记录。',
      ],
      editsHint: [
        'Only objective text changes are counted. No judgment about approval.',
        '只统计目标文本变更，不判断是否获得授权。',
      ],
      historical: ['Earlier revision', '历史版本'],
      latest: ['Latest revision', '最新版本'],
      viewLatest: ['Back to latest', '返回最新版本'],
      notes: ['Note', '审阅备注'],
      unsaved: ['Unsaved', '未保存'],
      unreadable: ['Unavailable', '无法读取'],
      unavailableStage: ['Not applicable', '不适用'],
      start: ['Use /goal in Chat to set a session goal.', '在 Chat 中使用 /goal 创建会话目标。'],
      create: ['Created', '已创建'],
      edit: ['Edited', '已编辑'],
      resume: ['Resumed', '已恢复'],
      pause: ['Paused', '已暂停'],
      block: ['Blocked', '受阻'],
      clear: ['Cleared', '已清除'],
      revision: ['Revision', '版本'],
      limit: ['Round limit', '轮次上限'],
      objective: ['Objective at this revision', '当时的目标'],
      reminder: ['Pre-check reminder', '停止前复核提醒'],
      recorded: ['Recorded', '有记录'],
      noRecord: ['No record this turn', '该轮无记录'],
      reason: ['Blocking reason', '阻塞原因'],
      review: ['Agent self-review', 'Agent 复核说明'],
      hasReview: ['Self-review recorded', '已记录复核说明'],
      noReview: ['No explicitly marked self-review', '未提供明确标记的复核说明'],
      cutShort: ['Closing interrupted or superseded; check Chat', '收尾中断或有新输入，请核对 Chat'],
      notAttributed: ['No message could be attributed to this claim', '无法确认哪条消息属于本次声明'],
      awaiting: ['Waiting for the closing response…', '正在等待 Agent 的交付回复…'],
      delivery: ['Delivery message', '交付消息'],
      missing: ['Not provided', '未提供'],
      human: ['Human review', '人工审阅'],
      reviewStop: ['Review this blocked report', '审阅本次受阻说明'],
      reviewClaim: ['Review this completion claim', '审阅本次完成声明'],
      pending: ['Pending', '待审阅'],
      accepted: ['Accepted', '已认可'],
      rejected: ['Rejected', '未认可'],
      accept: ['Accept', '认可'],
      reject: ['Reject', '不认可'],
      reset: ['Clear decision and note', '清除决定和备注'],
      note: ['Note (optional)', '备注（可选）'],
      save: ['Save note', '保存备注'],
      saved: ['Saved in this browser', '已在当前浏览器保存'],
      reload: ['Reload review', '重新读取审阅'],
      conflict: [
        'Another tab changed this review. Your change was not saved. Check the latest decision before saving again.',
        '其他标签页已更改此记录。本次未保存，请核对最新决定后再保存。',
      ],
      readError: ['Could not read the local review.', '无法读取本地审阅记录。'],
      writeError: ['Could not save this change in the browser.', '无法将本次更改保存到浏览器。'],
    }
    const dicts = Object.fromEntries(
      ['en', 'zh'].map((lang, i) => [
        lang,
        Object.fromEntries(Object.entries(labels).map(([key, pair]) => [key, pair[i]])),
      ]),
    )

    const css = `
      .dsh-ga {--ink:var(--dsw-alias-label-primary);--muted:var(--dsw-alias-label-secondary);
        --line:var(--dsw-alias-border-l1);--edge:var(--dsw-alias-border-l2);--paper:var(--dsw-alias-bg-layer-1);
        --soft:var(--dsw-alias-bg-layer-2);--blue:var(--dsw-alias-brand-primary);--red:var(--dsw-alias-state-error-primary);
        --green:var(--dsw-alias-state-success-primary);--amber:var(--dsw-alias-state-warn-primary);
        --wash:color-mix(in srgb,var(--blue) 6%,var(--paper));--accent:var(--muted);
        height:100%;min-height:0;overflow:auto;isolation:isolate;container-type:inline-size;
        color:var(--ink);font:inherit;font-size:13px;line-height:1.5;overflow-wrap:anywhere;font-variant-numeric:tabular-nums;
        scroll-padding-bottom:calc(var(--dsh-composer-height,152px) + 20px)}
      .dsh-ga * {box-sizing:border-box;min-width:0}
      .dsh-ga .body {margin:auto;max-width:1440px;padding:20px 28px calc(var(--dsh-composer-height,152px) + 30px)}
      .dsh-ga :is(h2,h3,p,dl,dd) {margin:0}
      .dsh-ga h2 {font-size:19px;letter-spacing:-.4px;font-weight:650}
      .dsh-ga h3 {font-size:14px;font-weight:600}
      .dsh-ga :is(.muted,dt,time,small) {color:var(--muted);font-size:12px}
      .dsh-ga button,.dsh-ga textarea {font:inherit;color:inherit;line-height:1.4;background:var(--paper);border:1px solid var(--edge);border-radius:7px;padding:6px 12px}
      .dsh-ga button {cursor:pointer;min-height:32px}
      .dsh-ga :is(button,summary):hover {background:var(--soft)}
      .dsh-ga button:disabled {cursor:default;opacity:.55}
      .dsh-ga :focus-visible {outline:2px solid var(--blue);outline-offset:-2px}
      .dsh-ga :is(.rail,.wrap,.buttons,.identity,.metrics) {display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .dsh-ga .rail {justify-content:space-between;gap:12px}
      .dsh-ga .identity {gap:10px}
      .dsh-ga .identity svg {color:var(--blue)}
      .dsh-ga .metrics {display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
      .dsh-ga .metric {display:flex;align-items:center;justify-content:center;gap:9px;font-size:12px;padding:5px 13px}
      .dsh-ga .metric strong {color:var(--accent);font-size:19px;line-height:1.35}
      .dsh-ga :is(.metric,.buttons button)[aria-pressed=true] {border-color:var(--accent);background:color-mix(in srgb,var(--accent) 8%,var(--paper))}
      .dsh-ga .pair {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));user-select:text}
      .dsh-ga .side {padding:14px 18px 16px;box-shadow:inset 0 2px var(--accent);background:linear-gradient(180deg,color-mix(in srgb,var(--accent) 5%,var(--paper)),var(--paper) 135px)}
      .dsh-ga .side+.side {border-inline-start:1px solid var(--line)}
      .dsh-ga .side h3 {font-size:15px;letter-spacing:-.2px}
      .dsh-ga .side .badge {font-size:14px;font-weight:650}
      .dsh-ga .side .copy {font-size:14px;line-height:1.55;white-space:pre-wrap;margin:8px 0 0}
      .dsh-ga .side .primary {font-size:16px;font-weight:570;letter-spacing:-.2px}
      .dsh-ga .side .short {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden;max-height:6.2em}
      .dsh-ga .side .minor {border-top:1px solid var(--line);margin-top:12px;padding-top:8px}
      .dsh-ga .minor .short {margin-top:3px;-webkit-line-clamp:2;max-height:3.1em}
      .dsh-ga button.link {padding:2px 0;font-size:12px;min-height:24px;color:var(--blue);background:none;border:0;text-decoration:underline;text-underline-offset:3px}
      .dsh-ga .stop {display:flex;align-items:baseline;gap:10px;padding:8px 16px;border-top:1px solid var(--line);background:var(--soft)}
      .dsh-ga .stop small {flex:none}
      .dsh-ga .body>.panel:first-of-type {margin-top:12px}
      .dsh-ga .stepper {display:flex;gap:4px;flex:none}
      .dsh-ga .stepper button {padding:4px 10px;font-size:16px}
      .dsh-ga .panel {border:1px solid var(--edge);border-radius:12px;background:var(--paper);margin:0 0 14px;overflow:hidden}
      .dsh-ga .bar {padding:10px 16px;border-bottom:1px solid var(--line);font-size:12px}
      .dsh-ga .table {max-height:clamp(210px,37vh,440px);overflow:auto;scroll-padding-top:42px}
      .dsh-ga .grid {display:grid;grid-template-columns:minmax(178px,2.1fr) repeat(4,minmax(78px,1fr)) repeat(2,minmax(82px,1.08fr));width:100%;padding:0 10px}
      .dsh-ga .head {position:sticky;top:0;z-index:1;background:var(--soft);color:var(--muted);font-size:12px;align-items:center;text-align:center;padding-block:8px}
      .dsh-ga .head span:first-child {text-align:left;padding-left:6px}
      .dsh-ga .row {border:0;border-bottom:1px solid var(--line);border-radius:0;text-align:left;align-items:stretch;padding-block:0;--row:var(--paper);background:var(--row)}
      .dsh-ga .row:last-child {border-bottom:0}
      .dsh-ga .row:hover {--row:var(--soft);background:var(--row)}
      .dsh-ga .row[aria-pressed=true] {--row:var(--wash);background:var(--row);box-shadow:inset 3px 0 var(--blue)}
      .dsh-ga .name {display:flex;align-items:center;gap:9px;padding:12px 6px;font-weight:550}
      .dsh-ga .num {font-size:12px;font-weight:600;color:var(--blue);flex:none}
      .dsh-ga .clip {display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;line-height:1.45;max-height:2.9em}
      .dsh-ga .stage {display:flex;flex-direction:column;align-items:center;position:relative;gap:5px;text-align:center;justify-content:flex-start;padding:12px 2px 9px;font-size:12px}
      .dsh-ga .stage:not(:last-child)::after {content:'';position:absolute;top:20px;left:calc(50% + 13px);width:calc(100% - 26px);height:1px;background:var(--edge)}
      .dsh-ga .stage:last-child {font-weight:650;background:color-mix(in srgb,var(--accent) 5%,transparent);border-inline-start:1px solid var(--line)}
      .dsh-ga .stage small {display:none}
      .dsh-ga .stage .badge {padding:2px 6px;font-size:11px}
      .dsh-ga .stage .badge svg {display:none}
      .dsh-ga .icon {display:inline-flex;flex:none;vertical-align:middle;color:var(--accent)}
      .dsh-ga .badge {display:inline-flex;gap:5px;align-items:center;padding:3px 8px;font-size:12px;font-weight:520;border-radius:6px;background:color-mix(in srgb,var(--accent) 9%,var(--paper))}
      .dsh-ga .inspect {display:grid;grid-template-columns:minmax(265px,28%) minmax(0,1fr);align-items:start;gap:14px}
      .dsh-ga .inspect>nav {grid-area:1/1}
      .dsh-ga .inspect>section {grid-area:1/2}
      .dsh-ga .track {max-height:clamp(260px,45vh,500px);overflow-y:auto;overflow-x:hidden;padding:5px 8px;overscroll-behavior:contain}
      .dsh-ga .event {position:relative;display:grid;grid-template-columns:18px 1fr;gap:3px 10px;width:100%;border:1px solid transparent;padding:9px 10px;font-size:12px;background:none;text-align:left}
      .dsh-ga .event .icon {grid-row:1/3}
      .dsh-ga .event .muted {grid-column:2}
      .dsh-ga .event:not(:last-child)::after {content:'';position:absolute;top:30px;left:18px;width:1px;height:calc(100% - 22px);background:var(--edge)}
      .dsh-ga .event .rail {gap:3px 8px}
      .dsh-ga .event[aria-pressed=true] {background:var(--wash);border-color:var(--blue)}
      .dsh-ga .event:hover {background:var(--soft)}
      .dsh-ga .evidence {border-top:1px solid var(--line)}
      .dsh-ga .evidence summary {display:flex;align-items:center;gap:9px;min-height:42px;cursor:pointer;padding:9px 16px;font-weight:530;list-style:none}
      .dsh-ga summary::-webkit-details-marker {display:none}
      .dsh-ga summary::before {content:'';width:6px;height:6px;border:solid var(--muted);border-width:0 1.5px 1.5px 0;transform:rotate(-45deg);margin-right:3px;flex:none}
      .dsh-ga details[open]>summary::before {transform:rotate(45deg)}
      .dsh-ga .evidence summary small {margin-left:auto;text-align:right;font-weight:400}
      .dsh-ga .inside {padding:4px 18px 16px;user-select:text}
      .dsh-ga dl {display:grid;grid-template-columns:minmax(120px,20%) 1fr;gap:12px 18px}
      .dsh-ga dd,.dsh-ga .diff {white-space:pre-wrap;line-height:1.65}
      .dsh-ga .diff {padding:9px 12px;background:color-mix(in srgb,var(--accent) 6%,var(--paper));border-left:3px solid var(--accent);margin-top:5px}
      .dsh-ga .diff b {margin-right:10px;font-size:12px}
      .dsh-ga mark {background:color-mix(in srgb,var(--accent) 22%,transparent);color:inherit;border-radius:2px}
      .dsh-ga fieldset {margin:0;padding:14px 16px;border:0;border-top:1px solid var(--line)}
      .dsh-ga .buttons {gap:6px}
      .dsh-ga textarea {display:block;resize:vertical;width:100%;margin:8px 0}
      .dsh-ga [role=alert] {color:var(--red);margin-top:6px}
      .dsh-ga .center {padding:18px;text-align:center}
      .dsh-ga .foot {display:block;margin-top:8px}
      @container (max-width:880px) {
        .dsh-ga .body {padding:14px 14px calc(var(--dsh-composer-height,152px) + 24px)}
        .dsh-ga .metrics {width:100%}
        .dsh-ga .metric {padding-inline:6px;gap:5px}
        .dsh-ga .grid {grid-template-columns:repeat(6,1fr);padding-inline:6px}
        .dsh-ga .head {display:none}
        .dsh-ga .stage small {display:block;font-size:11px}
        .dsh-ga .name {grid-column:1/-1;padding-bottom:4px}
        .dsh-ga .table {max-height:46vh;scroll-padding-top:0}
      }
      @container (max-width:570px) {
        .dsh-ga .grid {grid-template-columns:repeat(3,1fr)}
        .dsh-ga .stage:nth-child(4)::after {display:none}
        .dsh-ga .stage {gap:2px}
        .dsh-ga .metrics {grid-template-columns:repeat(2,1fr)}
        .dsh-ga .metric {justify-content:space-between;padding-inline:12px}
        .dsh-ga .side,.dsh-ga .bar,.dsh-ga .evidence summary,.dsh-ga fieldset {padding-inline:12px}
        .dsh-ga dl {grid-template-columns:1fr;gap:3px}
        .dsh-ga dd {margin-bottom:9px}
        .dsh-ga textarea {font-size:16px}
      }
      @container (max-width:720px) {
        .dsh-ga .pair,.dsh-ga .inspect {grid-template-columns:minmax(0,1fr)}
        .dsh-ga .side+.side {border:0}
        .dsh-ga .stop {display:block}
        .dsh-ga .inspect {gap:0}
        .dsh-ga .inspect>nav,.dsh-ga .inspect>section {grid-area:auto}
        .dsh-ga .side .primary {font-size:15px}
      }`

    function decodeDecision(raw) {
      try {
        if (raw === null) return { verdict: 'pending', note: '' }
        const { verdict, note } = JSON.parse(raw)
        if (['pending', 'accepted', 'rejected'].includes(verdict) && typeof note === 'string') {
          return { verdict, note }
        }
      } catch {
        /* A damaged record is not an empty review. */
      }
      return { verdict: null, note: '' }
    }

    function readDecision(key) {
      try {
        return decodeDecision(window.localStorage.getItem(key))
      } catch {
        return { verdict: null, note: '' }
      }
    }

    function canSave(saved, current) {
      return !!saved.verdict && saved.verdict === current.verdict && saved.note === current.note
    }

    const isClaim = (c) => c.operation === 'complete' || c.operation === 'block'
    const reportStatus = (c) => (c.review ? 'hasReview' : c.cutShort ? 'cutShort' : 'noReview')
    const mismatch = (c) =>
      isClaim(c) &&
      !c.awaitingDelivery &&
      !!c.assessment &&
      (c.phase === 'complete' ? c.assessment !== 'achieved' : c.assessment === 'achieved')
    const changed = (c, prior) =>
      c.objectiveChanged ?? (c.operation === 'edit' && c.objective !== prior?.objective)
    const keyOf = (sessionId, goalId, seq) => `${ns}:${JSON.stringify([sessionId, goalId, seq])}`
    const muted = (text) => h('span', { className: 'muted' }, text)
    const accent = (color) => ({ '--accent': `var(--${color})` })
    const colors = {
      all: 'blue',
      active: 'blue',
      complete: 'blue',
      achieved: 'blue',
      create: 'blue',
      resume: 'blue',
      writing: 'blue',
      pending: 'amber',
      partial: 'amber',
      uncertain: 'amber',
      edit: 'amber',
      interrupted: 'amber',
      missing: 'amber',
      rejected: 'red',
      blocked: 'red',
      notAchieved: 'red',
      unreadable: 'red',
      accepted: 'green',
      provided: 'green',
    }
    const icons = {
      check: 'M6 10l3 3 5-6',
      minus: 'M6 10h8',
      warn: 'M10 5.5v5M10 14h.01',
      clock: 'M10 5.5V10l3 2',
      pause: 'M8 7v6m4-6v6',
      arrow: 'M6 10h8m-3-3 3 3-3 3',
      cross: 'M7 7l6 6m0-6-6 6',
      edit: 'M6 14l1-3 6-6 2 2-6 6z',
    }
    function icon(status) {
      const shape =
        {
          accepted: 'check',
          provided: 'check',
          achieved: 'check',
          complete: 'check',
          rejected: 'cross',
          notAchieved: 'cross',
          blocked: 'minus',
          pending: 'clock',
          paused: 'pause',
          active: 'arrow',
          resume: 'arrow',
          edit: 'edit',
          none: 'minus',
          cleared: 'minus',
          unavailableStage: 'minus',
          writing: 'clock',
          create: 'arrow',
        }[status] || 'warn'
      return h(
        'svg',
        { className: 'icon', width: 18, height: 18, viewBox: '0 0 20 20', 'aria-hidden': true },
        h('circle', { cx: 10, cy: 10, r: 9, fill: 'currentColor', opacity: 0.14 }),
        h('circle', { cx: 10, cy: 10, r: 8.3, fill: 'none', stroke: 'currentColor', strokeWidth: 1.3 }),
        h('path', {
          d: icons[shape],
          stroke: 'currentColor',
          strokeWidth: 1.85,
          fill: 'none',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )
    }
    const badge = (status, label) =>
      h('span', { className: 'badge', style: accent(colors[status] || 'muted') }, icon(status), label)

    // Counts describe reviews of individual stops, not a success rate. A resumed
    // goal has a fresh current row and may still have a report in the queue.
    function overview(goals, sessionId, read = readDecision) {
      const rows = [],
        claims = [],
        bySeq = new Map()
      const counts = { all: goals.length, pending: 0, accepted: 0, rejected: 0, unreadable: 0 }
      let missing = 0
      goals.forEach((goal, i) => {
        let edits = 0
        goal.history.forEach((change, index) => {
          if (changed(change, goal.history[index - 1])) edits++
          const key = keyOf(sessionId, goal.id, change.seq)
          const row = { goal, number: i + 1, index, change, key, edits }
          if (isClaim(change) && !change.awaitingDelivery) {
            row.saved = read(key)
            const status = row.saved.verdict || 'unreadable'
            counts[status]++
            if (status === 'pending' && !change.review && !change.cutShort) missing++
            claims.push(row)
          }
          bySeq.set(change.seq, row)
          if (change === goal.history.at(-1)) rows.push(row)
        })
      })
      return { rows: rows.reverse(), claims: claims.reverse(), bySeq, counts, missing }
    }

    function selection(model, filter, target) {
      const rows =
        filter === 'all' ? model.rows : model.claims.filter((r) => (r.saved.verdict || 'unreadable') === filter)
      const choice = typeof target === 'string' ? rows.find((r) => r.goal.id === target) : model.bySeq.get(target)
      const selected =
        choice && (filter === 'all' || rows.includes(choice))
          ? choice
          : rows.find((r) => r.saved?.verdict === 'pending') || rows[0]
      return { rows, selected }
    }

    function reportFacts(row) {
      const c = row.change
      const absent = isClaim(c) ? 'missing' : 'unavailableStage'
      return {
        rating: c.awaitingDelivery ? 'writing' : c.assessment || absent,
        review: c.awaitingDelivery ? 'writing' : c.review ? 'provided' : c.cutShort ? 'interrupted' : absent,
        human: row.saved ? row.saved.verdict || 'unreadable' : 'unavailableStage',
      }
    }

    function headline(c) {
      if (c.awaitingDelivery) return ['status', null, 'awaiting']
      if (c.conclusion) return ['conclusion', c.conclusion]
      if (c.review) return ['snippet', c.review]
      if (c.cutShort) return ['interrupted', null, 'cutShort']
      if (c.assessment) return ['assessment', null, 'noConclusion']
      return ['outcome', null, isClaim(c) ? 'noOutcome' : 'notFinal']
    }

    function compareOutcome(row) {
      const { goal, change: c, index } = row
      const original = goal.history[0]
      const [source, text, fallback] = headline(c)
      const previous = goal.history
        .slice(0, index)
        .findLast((v) => isClaim(v) && !v.awaitingDelivery && (v.assessment || v.conclusion || v.review))
      return {
        original,
        source,
        text,
        fallback,
        rating: c.awaitingDelivery ? 'writing' : c.assessment || (isClaim(c) ? 'unreported' : 'notRecorded'),
        previous: !c.awaitingDelivery && !c.assessment && !text ? previous : null,
        evidence: c.conclusion && c.review !== c.conclusion ? c.review : null,
        delivery: !c.awaitingDelivery && !text && !c.cutShort ? c.delivery : null,
      }
    }

    function Preview({ value, ui, primary = false }) {
      const [expanded, setExpanded] = useState(false)
      const [overflow, setOverflow] = useState(false)
      const ref = useRef(null)
      useEffect(() => {
        const element = ref.current
        if (!element || expanded) return
        const measure = () => setOverflow(element.scrollHeight > element.clientHeight + 1)
        measure()
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        return () => observer.disconnect()
      }, [expanded, value])
      return h(
        Fragment,
        null,
        h(
          'div',
          { ref, className: `copy ${primary ? 'primary' : ''} ${expanded ? '' : 'short'}`, dir: 'auto' },
          ui.renderText(value),
        ),
        (overflow || expanded) &&
          h(
            'button',
            {
              type: 'button',
              className: 'link',
              'aria-expanded': expanded,
              onClick: () => setExpanded(!expanded),
            },
            ui.t(expanded ? 'collapseText' : 'showAll'),
          ),
      )
    }

    function Outcome({ row, model, ui, pick, children }) {
      const { goal, change: c, number } = row
      const { t } = ui
      const { original, source, text, fallback, rating, evidence, delivery, previous } = compareOutcome(row)
      const latest = goal.history.at(-1)
      const secondary = (label, value) =>
        value && h('div', { className: 'minor' }, muted(t(label)), h(Preview, { value, ui }))
      const color = colors[rating] || 'muted'
      return h(
        'section',
        { className: 'panel' },
        h(
          'div',
          { className: 'bar rail' },
          h(
            'div',
            { className: 'wrap' },
            h('strong', { className: 'num' }, `${t('goal')} #${number} · v${c.revision}`),
            muted(t(latest === c ? 'latest' : 'historical')),
            muted(t('status')),
            badge(c.phase, t(c.phase)),
            mismatch(c) && badge('partial', t('conflictStatus')),
            c.cutShort && badge('interrupted', t('cutShort')),
          ),
          h(
            'div',
            { className: 'wrap' },
            row.saved && muted(t('human')),
            row.saved && badge(row.saved.verdict || 'unreadable', t(row.saved.verdict || 'unreadable')),
            latest !== c &&
              h('button', { type: 'button', onClick: () => pick(model.bySeq.get(latest.seq)) }, t('viewLatest')),
            children,
          ),
        ),
        h(
          'div',
          { key: row.key, className: 'pair', 'aria-live': 'polite' },
          h(
            'section',
            { className: 'side', style: accent('blue') },
            h(
              'div',
              { className: 'rail' },
              h('h3', null, t('commitment'), ` · v${original.revision}`),
              row.edits > 0 && badge('edit', `${t('changes')} · ${row.edits}`),
            ),
            h(Preview, { value: original.objective, ui, primary: true }),
            c.objective !== original.objective && secondary('objective', c.objective),
          ),
          h(
            'section',
            { className: 'side', style: accent(color) },
            h(
              'div',
              { className: 'rail' },
              h('h3', null, t(isClaim(c) ? 'outcome' : 'interim'), ` · v${c.revision}`),
              badge(rating, t(rating)),
            ),
            text
              ? h(
                  Fragment,
                  null,
                  source === 'snippet' && muted(t('snippet')),
                  h(Preview, { value: text, ui, primary: true }),
                )
              : h('p', { className: 'copy' }, t(fallback)),
            secondary('reviewBasis', evidence),
            secondary('deliveryExcerpt', delivery),
            previous &&
              h(
                'button',
                { type: 'button', className: 'link', onClick: () => pick(model.bySeq.get(previous.seq)) },
                `${t('lastReview')} · v${previous.revision}`,
              ),
          ),
        ),
        c.reason &&
          h(
            'div',
            { className: 'stop' },
            muted(t('stopReason')),
            h('span', { className: 'clip' }, ui.renderText(c.reason)),
          ),
      )
    }

    // Evaluate the whole document *before* splitting either side into spans.
    // Never hand the credential scanner a fragment cut in the middle of a token.
    function maskedText(text, registry) {
      if (!registry) return null
      try {
        const nodes = registry.createEvaluator()({ text, facts: {} })
        return nodes
          .map((n) => {
            if (n.id !== 'secret') return text.slice(n.start, n.end)
            if (typeof n.data.masked !== 'string') throw new Error('Missing mask')
            return n.data.masked
          })
          .join('')
      } catch {
        return null
      }
    }

    // A word/character diff for short goals. Cap the LCS table for long pastes.
    function diff(before, after) {
      const split = (text) =>
        text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|[\p{Script=Latin}\p{N}_]+|\s+|./gu) ||
        []
      const a = split(before),
        b = split(after)
      let start = 0,
        end = 0
      while (start < a.length && start < b.length && a[start] === b[start]) start++
      while (end < Math.min(a.length, b.length) - start && a.at(-1 - end) === b.at(-1 - end)) end++
      const left = a.slice(start, a.length - end),
        right = b.slice(start, b.length - end)
      const chunks = []
      function add(kind, text) {
        if (!text) return
        if (chunks.at(-1)?.kind === kind) chunks.at(-1).text += text
        else chunks.push({ kind, text })
      }
      add('same', a.slice(0, start).join(''))
      const m = left.length,
        n = right.length,
        w = n + 1
      if (!m || !n || (m + 1) * w > 240000) {
        add('remove', left.join(''))
        add('add', right.join(''))
      } else {
        const table = new Uint16Array((m + 1) * w)
        for (let i = m - 1; i >= 0; i--)
          for (let j = n - 1; j >= 0; j--) {
            const p = i * w + j
            table[p] = left[i] === right[j] ? 1 + table[p + w + 1] : Math.max(table[p + w], table[p + 1])
          }
        let i = 0,
          j = 0
        while (i < m || j < n) {
          const p = i * w + j
          if (i < m && j < n && left[i] === right[j]) {
            add('same', left[i++])
            j++
          } else if (j === n || (i < m && table[p + w] >= table[p + 1])) add('remove', left[i++])
          else add('add', right[j++])
        }
      }
      if (end) add('same', a.slice(-end).join(''))
      return chunks
    }

    function Comparison({ prior, change, ui }) {
      const { t, renderText, registry } = ui
      const a = maskedText(prior.objective, registry),
        b = maskedText(change.objective, registry)
      const spans = a === null || b === null ? null : diff(a, b)
      function side(c, old) {
        const kind = old ? 'remove' : 'add'
        return h(
          'div',
          { className: 'diff', style: accent(old ? 'red' : 'green') },
          h('b', null, old ? '− ' : '+ ', t(old ? 'before' : 'after'), ' · v', c.revision),
          spans
            ? spans.map((part, i) =>
                part.kind === 'same' ? part.text : part.kind === kind ? h('mark', { key: i }, part.text) : null,
              )
            : renderText(c.objective),
        )
      }
      return h(
        Fragment,
        null,
        side(prior, true),
        side(change, false),
        muted(spans && a === b ? t('clipped') : t('editsHint')),
      )
    }

    function Fold({ label, hint, content }) {
      const [open, setOpen] = useState(false)
      return h(
        'details',
        { className: 'evidence', onToggle: (e) => setOpen(e.currentTarget.open) },
        h('summary', null, label, hint && h('small', null, hint)),
        open && h('div', { className: 'inside' }, content()),
      )
    }

    function reviewDraft(draft, saved) {
      if (draft == null) return { note: saved.note, dirty: false, stale: false }
      return { note: draft.text, dirty: true, stale: !canSave(draft.base, saved) }
    }

    function HumanReview({ row, draft, changeDraft, refresh, t }) {
      const { key, saved, change } = row
      const [message, setMessage] = useState(null)
      const { note, dirty, stale } = reviewDraft(draft, saved)
      function save(verdict, text) {
        const current = readDecision(key)
        if (!canSave(saved, current) || stale) {
          refresh()
          setMessage('conflict')
          return
        }
        try {
          if (verdict === 'pending' && !text) window.localStorage.removeItem(key)
          else window.localStorage.setItem(key, JSON.stringify({ verdict, note: text }))
          changeDraft(null)
          setMessage('saved')
          refresh(verdict)
        } catch {
          setMessage('writeError')
        }
      }
      const button = (label, action, props) =>
        h('button', { type: 'button', onClick: action, ...props }, t(label))
      const title = t(change.operation === 'block' ? 'reviewStop' : 'reviewClaim')
      return h(
        'fieldset',
        { 'aria-label': title },
        h(
          'div',
          { className: 'rail' },
          h('strong', null, title),
          saved.verdict &&
            h(
              'div',
              { className: 'buttons' },
              button('accept', () => save('accepted', note), {
                style: accent('green'),
                'aria-pressed': saved.verdict === 'accepted',
              }),
              button('reject', () => save('rejected', note), {
                style: accent('red'),
                'aria-pressed': saved.verdict === 'rejected',
              }),
            ),
        ),
        !saved.verdict &&
          h(
            'div',
            { role: 'alert' },
            t('readError'),
            ' ',
            button('reload', () => refresh()),
          ),
        h(
          'details',
          { className: 'evidence', style: { border: 0 } },
          h(
            'summary',
            { style: { paddingInline: 2 } },
            t('notes'),
            dirty ? muted(t('unsaved')) : saved.note && muted(t('saved')),
          ),
          h('textarea', {
            rows: 2,
            value: note,
            'aria-label': t('note'),
            placeholder: t('note'),
            onChange: (e) => {
              changeDraft({ text: e.target.value, base: draft?.base ?? saved })
              setMessage(null)
            },
          }),
          saved.verdict &&
            h(
              'div',
              { className: 'buttons' },
              button('save', () => save(saved.verdict, note), { disabled: !dirty || stale }),
              button('reset', () => save('pending', ''), { disabled: stale }),
            ),
        ),
        stale
          ? h(
              'div',
              { role: 'alert' },
              t('conflict'),
              ' ',
              button('reload', () => {
                changeDraft(null)
                setMessage(null)
              }),
            )
          : message && h('div', { role: message === 'saved' ? 'status' : 'alert' }, t(message)),
        h('small', null, t('local')),
      )
    }

    const columns = ['goal', 'feasibilityShort', 'changes', 'status', 'assessment', 'report', 'human']
    function Matrix({ rows, selected, pick, ui, filter }) {
      const { t, renderText } = ui
      const list = useRef(null)
      useEffect(() => {
        const target = list.current?.querySelector('[aria-pressed=true]')
        if (!target) return
        const frame = list.current.getBoundingClientRect()
        const rect = target.getBoundingClientRect()
        const top = frame.top + list.current.firstElementChild.offsetHeight
        if (rect.top < top) list.current.scrollTop += rect.top - top
        else if (rect.bottom > frame.bottom) list.current.scrollTop += rect.bottom - frame.bottom
      }, [selected?.key, rows.length])
      if (!rows.length) return h('p', { className: 'center' }, t('noResults'))
      return h(
        'div',
        { className: 'table', ref: list },
        h(
          'div',
          { className: 'grid head', 'aria-hidden': true },
          columns.map((k) => h('span', { key: k }, t(k))),
        ),
        rows.map((row) => {
          const { goal, number, change: c, edits } = row
          const { rating, review, human } = reportFacts(row)
          const facts = [
            goal.feasibility ? 'provided' : 'missing',
            edits ? 'edit' : 'none',
            c.phase,
            rating,
            review,
            human,
          ]
          const description = facts.map((status, i) => `${t(columns[i + 1])}: ${i === 1 ? edits : t(status)}`)
          return h(
            'button',
            {
              key: row.key,
              type: 'button',
              className: 'grid row',
              onClick: () => pick(row),
              'aria-label': `${t('goal')} ${number}, v${c.revision}. ${description.join('; ')}${mismatch(c) ? '. ' + t('conflictStatus') : ''}`,
              'aria-pressed': filter === 'all' ? selected?.goal.id === goal.id : selected === row,
            },
            h(
              'span',
              { className: 'name' },
              h('span', { className: 'num' }, `#${number}`, h('br'), `v${c.revision}`),
              h('span', { className: 'clip', dir: 'auto' }, renderText(goal.history[0].objective)),
            ),
            facts.map((status, i) => {
              const col = columns[i + 1]
              const label = i === 1 && edits ? `${edits}` : status === 'unavailableStage' ? '—' : t(status)
              return h(
                'span',
                {
                  key: col,
                  className: 'stage',
                  style: accent(colors[status] || 'muted'),
                  'aria-label': `${t(col)}: ${status === 'unavailableStage' ? t(status) : label}`,
                },
                icon(status),
                h('small', null, t(col)),
                label,
                i === 3 && mismatch(c) && badge('partial', t('differs')),
              )
            }),
          )
        }),
      )
    }

    function Timeline({ row, model, pick, t }) {
      const rail = useRef(null)
      function move(e) {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
        const node = e.currentTarget
        const target = {
          ArrowUp: node.previousElementSibling,
          ArrowDown: node.nextElementSibling,
          Home: rail.current.firstElementChild,
          End: rail.current.lastElementChild,
        }[e.key]
        if (!target || target === node) return
        e.preventDefault()
        target.focus({ preventScroll: true })
        target.click()
      }
      useEffect(() => {
        const target = rail.current?.querySelector('[aria-pressed=true]')
        if (!target) return
        const box = rail.current.getBoundingClientRect()
        const rect = target.getBoundingClientRect()
        if (rect.top < box.top) rail.current.scrollTop += rect.top - box.top
        else if (rect.bottom > box.bottom) rail.current.scrollTop += rect.bottom - box.bottom
      }, [row.key])
      return h(
        'nav',
        { 'aria-label': t('history'), className: 'panel' },
        h(
          'div',
          { className: 'bar rail' },
          h('h3', null, t('history'), ` · ${row.goal.history.length}`),
          muted(t('newest')),
        ),
        h(
          'div',
          { ref: rail, className: 'track' },
          row.goal.history
            .slice()
            .reverse()
            .map((c) => {
              const item = model.bySeq.get(c.seq)
              const label = item.saved?.verdict
              const time = new Date(c.time)
              const state = { block: 'blocked', pause: 'paused', clear: 'cleared' }[c.operation] || c.operation
              return h(
                'button',
                {
                  type: 'button',
                  className: 'event',
                  key: c.seq,
                  tabIndex: c === row.change ? 0 : -1,
                  onKeyDown: move,
                  'aria-pressed': c === row.change,
                  style: accent(colors[state] || 'muted'),
                  onClick: () => pick(item),
                },
                icon(state),
                h(
                  'span',
                  { className: 'rail' },
                  h('strong', null, `v${c.revision} · ${t(c.operation)}`),
                  Number.isFinite(time.getTime()) &&
                    h(
                      'time',
                      { dateTime: time.toISOString() },
                      time.toLocaleString(undefined, {
                        month: 'numeric',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      }),
                    ),
                ),
                (label || c.assessment) &&
                  muted(
                    [c.assessment ? t(c.assessment) : label && t('unreported'), label && `${t('human')}: ${t(label)}`]
                      .filter(Boolean)
                      .join(' · '),
                  ),
              )
            }),
        ),
      )
    }

    function Focus({ row, model, pick, ui, ...reviewProps }) {
      const { change: c, goal, index } = row
      const { t, renderText } = ui
      const edits = goal.history.slice(0, index + 1).filter((entry, i) => changed(entry, goal.history[i - 1]))
      const field = (label, value, fallback = 'missing') =>
        h(
          Fragment,
          { key: label },
          h('dt', null, t(label)),
          h('dd', { dir: 'auto' }, value ? renderText(value) : muted(t(fallback))),
        )
      return h(
        'div',
        { className: 'inspect' },
        h(
          'section',
          { className: 'panel', key: row.key },
          h(
            'div',
            { className: 'bar rail' },
            h('h3', null, `${t('goal')} #${row.number} · v${c.revision}`),
            muted(t(c.operation)),
          ),
          h(Fold, {
            label: t('sources'),
            hint: t(goal.feasibility ? 'provided' : 'missing') + ' · ' + t('feasibilityShort'),
            content: () =>
              h(
                'dl',
                null,
                field('request', goal.request, 'noInput'),
                field('commitment', goal.history[0].objective),
                field('feasibility', goal.feasibility),
                field('objective', c.objective),
                field('limit', String(c.maxGoalRounds)),
              ),
          }),
          edits.length > 0 &&
            h(Fold, {
              label: t('compare'),
              hint: `${t('changes')} · ${edits.length}`,
              content: () =>
                edits
                  .slice()
                  .reverse()
                  .map((change) =>
                    h(Comparison, {
                      key: change.seq,
                      change,
                      ui,
                      prior: goal.history[model.bySeq.get(change.seq).index - 1],
                    }),
                  ),
            }),
          !c.awaitingDelivery &&
            (isClaim(c) || c.conclusion || c.reason || c.review || c.delivery || c.assessment) &&
            h(Fold, {
              label: t('reviewDetails'),
              hint: t(reportStatus(c)),
              content: () =>
                h(
                  'dl',
                  null,
                  isClaim(c) && field('reminder', t(c.reminded ? 'recorded' : 'noRecord')),
                  field('assessment', c.assessment && t(c.assessment)),
                  field('conclusion', c.conclusion),
                  c.reason && field('reason', c.reason),
                  field('review', c.review, reportStatus(c)),
                  field('delivery', c.delivery, c.cutShort ? 'notAttributed' : 'missing'),
                ),
            }),
          row.saved && h(HumanReview, { row, t, ...reviewProps }),
        ),
        h(Timeline, { row, model, pick, t }),
      )
    }

    function Dashboard({ sessionId, goals, ui }) {
      const { t } = ui
      const [filter, setFilter] = useState('all')
      const [target, setTarget] = useState(null)
      const heading = useRef(null)
      const [revision, bump] = useState(0)
      const [drafts, setDrafts] = useState({})
      const [feedback, setFeedback] = useState(null)
      const model = useMemo(() => overview(goals, sessionId), [goals, sessionId, revision])
      const { rows, selected } = selection(model, filter, target)
      const { counts, missing } = model
      const position = rows.findIndex((r) => r === selected || (filter === 'all' && r.goal === selected?.goal))
      useEffect(() => {
        function sync(e) {
          if (e.key === null || e.key.startsWith(ns + ':')) bump((n) => n + 1)
        }
        window.addEventListener('storage', sync)
        return () => window.removeEventListener('storage', sync)
      }, [])
      function choose(filter, target = null) {
        setFilter(filter)
        setTarget(target)
        setFeedback(null)
      }
      function selectRow(row) {
        choose(filter, filter === 'all' ? row.goal.id : row.change.seq)
        heading.current?.scrollIntoView({ block: 'nearest' })
      }
      function refresh(verdict) {
        if (verdict) {
          // Do not advance to the next pending item under a second click.
          choose(filter === verdict ? filter : 'all', selected.change.seq)
          setFeedback(`#${selected.number} · v${selected.change.revision} · ${t('saved')}`)
        }
        bump((n) => n + 1)
      }
      function pick(row) {
        choose('all', row.change === row.goal.history.at(-1) ? row.goal.id : row.change.seq)
        heading.current?.scrollIntoView({ block: 'nearest' })
      }
      const metrics = ['all', 'pending', 'accepted', 'rejected']
      if (counts.unreadable) metrics.push('unreadable')
      return h(
        Fragment,
        null,
        h(
          'div',
          { className: 'rail' },
          h(
            'div',
            { className: 'identity' },
            h(
              'svg',
              {
                width: 22,
                height: 22,
                viewBox: '0 0 24 24',
                fill: 'none',
                stroke: 'currentColor',
                strokeWidth: 1.8,
                strokeLinecap: 'round',
                'aria-hidden': true,
              },
              h('path', { d: 'M15 3a9.5 9.5 0 1 0 6 6M12 7a5 5 0 1 0 5 5M12 12l9-9m-4 4V3m0 4h4' }),
            ),
            h('h2', null, t('tab')),
            muted(t('overview')),
          ),
          h(
            'div',
            { className: 'metrics' },
            metrics.map((k) =>
              h(
                'button',
                {
                  key: k,
                  className: 'metric',
                  type: 'button',
                  style: accent(colors[k]),
                  'aria-pressed': filter === k,
                  onClick: () => choose(k),
                },
                t(k),
                h('strong', null, counts[k]),
              ),
            ),
          ),
        ),
        h('div', { ref: heading, style: { marginTop: 14 } }),
        selected &&
          h(
            Outcome,
            { row: selected, model, ui, pick },
            rows.length > 1 &&
              h(
                'div',
                { className: 'stepper' },
                [-1, 1].map((n) =>
                  h(
                    'button',
                    {
                      type: 'button',
                      key: n,
                      disabled: !rows[position + n],
                      'aria-label': t(n < 0 ? 'previous' : 'next'),
                      onClick: () => selectRow(rows[position + n]),
                    },
                    n < 0 ? '‹' : '›',
                  ),
                ),
              ),
          ),
        h(
          'section',
          { className: 'panel' },
          h(
            'div',
            { className: 'bar rail' },
            h(
              'div',
              { className: 'wrap' },
              h('h3', null, t('matrix')),
              counts.pending
                ? muted(`${counts.pending} ${t('pendingCount')}`)
                : !counts.unreadable &&
                    muted(
                      t(
                        model.rows.some((r) => r.change.awaitingDelivery)
                          ? 'awaiting'
                          : model.claims.length
                            ? 'caughtUp'
                            : 'noStops',
                      ),
                    ),
              missing > 0 && badge('missing', `${missing} ${t('missingCount')}`),
              counts.unreadable > 0 && badge('unreadable', t('errors')),
            ),
            muted(t(filter === 'all' ? 'filterHint' : 'filtered')),
          ),
          h(Matrix, { key: filter, filter, rows, selected, pick: selectRow, ui }),
        ),
        feedback && h('p', { role: 'status' }, muted(feedback)),
        selected &&
          h(Focus, {
            key: selected.goal.id,
            row: selected,
            model,
            pick,
            ui,
            refresh,
            draft: drafts[selected.key],
            changeDraft: (draft) => setDrafts((old) => ({ ...old, [selected.key]: draft })),
          }),
      )
    }

    function GoalsView({ sessionId, useProjection, renderFactorySlot, t, registry }) {
      const goals = useProjection('goalsAlignment')
      const renderText = (text) =>
        renderFactorySlot(
          'conversation.user.text',
          { text, interactive: false },
          { fallback: muted(t('unavailable')) },
        )
      return h(
        'section',
        { className: 'dsh-ga', 'aria-label': t('tab') },
        h('style', null, css),
        h(
          'div',
          { className: 'body' },
          !goals
            ? h('div', { role: 'status' }, h('progress', { 'aria-label': t('loading') }), ' ', t('loading'))
            : !goals.length
              ? h(
                  'div',
                  { className: 'panel center' },
                  h('h2', null, t('tab')),
                  h('p', null, t('empty')),
                  muted(t('start')),
                )
              : h(Dashboard, { key: sessionId, sessionId, goals, ui: { t, renderText, registry } }),
        ),
      )
    }

    // All visible turn tails share one index per immutable projection snapshot.
    const byTail = new WeakMap()
    function claimsAt(goals, seq) {
      if (!goals) return
      if (!byTail.has(goals)) {
        const index = new Map()
        goals.forEach(({ history }, i) => {
          for (const change of history) {
            if (!isClaim(change)) continue
            // The Chat owner prefers the closing assistant node over turn/end.
            for (const key of new Set([change.deliverySeq, change.tailSeq])) {
              if (key == null) continue
              if (!index.has(key)) index.set(key, [])
              index.get(key).push({ number: i + 1, change })
            }
          }
        })
        byTail.set(goals, index)
      }
      return byTail.get(goals).get(seq)
    }

    function TurnTail({ seq, useProjection, t }) {
      const claims = useProjection('goalsAlignment', (goals) => claimsAt(goals, seq))
      if (!claims) return null
      return h(
        'div',
        { style: { fontSize: 13, lineHeight: 1.55, color: 'var(--dsw-alias-label-secondary)' } },
        claims.map(({ number, change }) =>
          h(
            'div',
            { key: change.seq },
            `${t('goal')} ${number} · ${t(change.operation)} · ${t(reportStatus(change))} · ${t('locate')}`,
          ),
        ),
      )
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(ns, dicts))
      const t = ctx.locale.bind(ns)
      ctx.slots.inject('conversation.view', () =>
        ctx.slots.register(
          {
            name: 'conversation.view',
            id: 'goals-alignment',
            order: 60,
            locale: ns,
            label: () => t('tab'),
          },
          (props) => h(GoalsView, { ...props, registry: ctx.get('uiConversation')?.userText }),
        ),
      )
      ctx.slots.inject('conversation.chat.turnTail', () =>
        ctx.slots.register(
          {
            name: 'conversation.chat.turnTail',
            id: 'goals-alignment',
            order: 60,
            locale: ns,
          },
          TurnTail,
        ),
      )
    }
    return {
      inject: ['slots', 'locale', 'uiConversation'],
      apply,
      decodeDecision,
      canSave,
      reviewDraft,
      overview,
      selection,
      reportFacts,
      mismatch,
      maskedText,
      diff,
      headline,
      compareOutcome,
    }
  },
})
