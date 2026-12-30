window.__ModuleLoader__.load({
  id: 'dsh-goals-alignment',
  factory(require) {
    const { createElement: h, Fragment, useState } = require('react')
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
      current: ['Latest objective', '最近一次目标内容'],
      feasibility: ['Feasibility statement', '可行性声明'],
      history: ['Goal history and self-reviews', '目标历史与复核说明'],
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
      more: ['Show full text', '展开全文'],
      less: ['Collapse text', '收起全文'],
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
      conflict: ['Another tab changed this review. Your change was not saved. Check the latest decision before saving again.', '其他标签页已更改此记录。本次未保存，请核对最新决定后再保存。'],
      readError: ['Could not read the local review.', '无法读取本地审阅记录。'],
      writeError: ['Could not save this change in the browser.', '无法将本次更改保存到浏览器。'],
    }
    const dicts = Object.fromEntries(['en', 'zh'].map((lang, i) => [
      lang, Object.fromEntries(Object.entries(labels).map(([key, pair]) => [key, pair[i]])),
    ]))

    const css = `
      .dsh-ga {height:100%; min-height:0; overflow:auto; isolation:isolate; container-type:inline-size;
        color:var(--dsw-alias-label-primary); font-size:14px; line-height:1.55; overflow-wrap:anywhere;
        scroll-padding-bottom:calc(var(--dsh-composer-height,152px) + 20px)}
      .dsh-ga * {box-sizing:border-box; min-width:0}
      .dsh-ga .body {margin:auto; max-width:860px; padding:24px 24px calc(var(--dsh-composer-height,152px) + 32px)}
      .dsh-ga h2 {margin:0 0 4px; font-size:20px; font-weight:600}
      .dsh-ga h3 {margin:20px 0 8px; font-size:14px; font-weight:600}
      .dsh-ga p {margin:0 0 16px}
      .dsh-ga .muted, .dsh-ga dt, .dsh-ga time {color:var(--dsw-alias-label-secondary); font-size:13px}
      .dsh-ga time {font-variant-numeric:tabular-nums}
      .dsh-ga summary {cursor:pointer; padding:10px 0; border-radius:4px; display:list-item; list-style:revert}
      .dsh-ga summary::marker {color:var(--dsw-alias-label-secondary)}
      .dsh-ga .card {border:1px solid var(--dsw-alias-border-l2); border-radius:14px; padding:0 18px; margin-top:14px}
      .dsh-ga .card > summary {padding:14px 0}
      .dsh-ga .card[open] {padding-bottom:12px}
      .dsh-ga .card[open] > summary .preview {display:none}
      .dsh-ga .preview {display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:4px}
      .dsh-ga .change {border-top:1px solid var(--dsw-alias-border-l1)}
      .dsh-ga .change[open] {padding-bottom:12px}
      .dsh-ga dl {display:grid; grid-template-columns: minmax(124px,24%) 1fr; gap:12px 20px; margin:4px 0}
      .dsh-ga dd {white-space:pre-wrap; margin:0; user-select:text}
      .dsh-ga .full > summary {padding:0 0 4px; font-size:13px; color:var(--dsw-alias-brand-primary)}
      .dsh-ga .full[open] .collapsed, .dsh-ga .full:not([open]) .expanded {display:none}
      .dsh-ga .excerpt {display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; color:var(--dsw-alias-label-primary); font-size:14px}
      .dsh-ga fieldset {margin:16px 0 0; padding:14px; background:var(--dsw-alias-bg-layer-2); border:0; border-radius:12px}
      .dsh-ga .buttons {display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:10px}
      .dsh-ga button, .dsh-ga textarea {font:inherit; line-height:22px; color:inherit; background:var(--dsw-alias-bg-layer-1);
        border:1px solid var(--dsw-alias-border-l2); border-radius:8px; padding:0 14px}
      .dsh-ga button {cursor:pointer; min-height:36px}
      .dsh-ga button:disabled {color:var(--dsw-alias-label-secondary); cursor:default; opacity:.65}
      .dsh-ga button[aria-pressed=true] {border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-brand-primary)}
      .dsh-ga button:hover, .dsh-ga summary:hover {background:var(--dsw-alias-bg-layer-2)}
      .dsh-ga :focus-visible {outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px}
      .dsh-ga textarea {display:block; resize:vertical; width:100%; min-height:48px; margin-top:6px; padding:6px 10px}
      .dsh-ga [role=alert] {color:var(--dsw-alias-state-error-primary); margin-top:6px}
      @container (max-width:560px) {
        .dsh-ga .body {padding:16px 12px calc(var(--dsh-composer-height,152px) + 24px)}
        .dsh-ga .card {padding-inline:12px}
        .dsh-ga dl {grid-template-columns:1fr; gap:2px}
        .dsh-ga dd {margin-bottom:8px}
        .dsh-ga textarea {font-size:16px}
      }`

    function decodeDecision(raw) {
      try {
        if (raw === null) return { verdict: 'pending', note: '' }
        const { verdict, note } = JSON.parse(raw)
        if (['pending', 'accepted', 'rejected'].includes(verdict) && typeof note === 'string') {
          return { verdict, note }
        }
      } catch { /* A damaged record is not an empty review. */ }
      return { verdict: null, note: '' }
    }

    function readDecision(key) {
      try { return decodeDecision(window.localStorage.getItem(key)) }
      catch { return { verdict: null, note: '' } }
    }

    function canSave(saved, current) {
      return !!saved.verdict && saved.verdict === current.verdict && saved.note === current.note
    }

    function HumanReview({ storageKey, saved, setSaved, title, t }) {
      const [note, setNote] = useState(saved.note)
      const [message, setMessage] = useState(null)
      function reload(current) {
        if (note === saved.note) setNote(current.note)
        setSaved(current)
        setMessage(null)
      }
      function save(verdict, text) {
        const current = readDecision(storageKey)
        if (!canSave(saved, current)) {
          reload(current)
          if (current.verdict) setMessage('conflict')
          return
        }
        const next = { verdict, note: text }
        try {
          if (verdict === 'pending' && !text) window.localStorage.removeItem(storageKey)
          else window.localStorage.setItem(storageKey, JSON.stringify(next))
          setSaved(next)
          setNote(text)
          setMessage('saved')
        } catch {
          setMessage('writeError')
        }
      }
      const button = (label, action, props) => h('button', { type: 'button', onClick: action, ...props }, t(label))
      return h('fieldset', { 'aria-label': t(title) },
        h('div', { role: 'status' }, h('strong', null, t(title)), saved.verdict && ` · ${t(saved.verdict)}`),
        !saved.verdict && h('div', { role: 'alert' }, t('readError'), ' ', button('reload', () => reload(readDecision(storageKey)))),
        h('textarea', {
          rows: 2, value: note, 'aria-label': t('note'), placeholder: t('note'),
          onChange: event => { setNote(event.target.value); setMessage(null) },
        }),
        saved.verdict && h('div', { className: 'buttons' },
          button('accept', () => save('accepted', note), { 'aria-pressed': saved.verdict === 'accepted' }),
          button('reject', () => save('rejected', note), { 'aria-pressed': saved.verdict === 'rejected' }),
          button('save', () => save(saved.verdict, note), { disabled: note === saved.note }),
          button('reset', () => save('pending', '')),
        ),
        message && h('div', { role: message === 'saved' ? 'status' : 'alert' }, t(message)),
      )
    }

    const isClaim = change => change.operation === 'complete' || change.operation === 'block'
    const reportStatus = change => change.review ? 'hasReview' : change.cutShort ? 'cutShort' : 'noReview'
    const muted = text => h('span', { className: 'muted' }, text)

    function field({ t, renderText }, label, value, fallback = 'missing') {
      let text = value ? renderText(value) : muted(t(fallback))
      if (value && value.length > 700) {
        text = h('details', { className: 'full' },
          h('summary', null,
            h('span', { className: 'collapsed' }, t('more'), h('span', { className: 'excerpt' }, text)),
            h('span', { className: 'expanded' }, t('less')),
          ), text,
        )
      }
      return h(Fragment, { key: label }, h('dt', null, t(label)), h('dd', { dir: 'auto' }, text))
    }

    function Change({ change, sessionId, goalId, expanded, ui }) {
      const { t } = ui
      const claim = isClaim(change)
      const storageKey = `${ns}:${JSON.stringify([sessionId, goalId, change.seq])}`
      const [saved, setSaved] = useState(() => claim ? readDecision(storageKey) : null)
      const [seen, setSeen] = useState(expanded)
      const when = new Date(change.time)
      return h('details', { className: 'change', open: expanded, onToggle: e => { if (e.currentTarget.open) setSeen(true) } },
        h('summary', null,
          h('strong', null, t(change.operation)),
          change.operation === 'edit' && muted(` · ${t(change.phase)}`),
          ' · ', muted(`${t('revision')} ${change.revision}`),
          Number.isFinite(when.getTime()) && h('time', { dateTime: when.toISOString() }, ` · ${when.toLocaleString()}`),
          !change.awaitingDelivery && (claim || change.review) && muted(` · ${t(reportStatus(change))}`),
          !change.awaitingDelivery && saved?.verdict && muted(` · ${t('human')}: ${t(saved.verdict)}`),
        ),
        (expanded || seen) && h('dl', null,
          field(ui, 'objective', change.objective),
          field(ui, 'limit', String(change.maxGoalRounds)),
          claim && field(ui, 'reminder', t(change.reminded ? 'recorded' : 'noRecord')),
          (change.operation === 'block' || change.reason) && field(ui, 'reason', change.reason),
          !change.awaitingDelivery && (claim || change.review || change.delivery) && field(ui, 'review', change.review, reportStatus(change)),
          !change.awaitingDelivery && (claim || change.delivery) && field(ui, 'delivery', change.delivery, change.cutShort ? 'notAttributed' : 'missing'),
        ),
        change.awaitingDelivery ? h('p', { role: 'status' }, t('awaiting'))
          : claim && (expanded || seen) && h(HumanReview, {
            storageKey, saved, setSaved, t, title: change.operation === 'block' ? 'reviewStop' : 'reviewClaim',
          }),
      )
    }

    function Goal({ goal, number, latest, sessionId, ui }) {
      const { t, renderText } = ui
      const [seen, setSeen] = useState(latest)
      const original = goal.history[0]
      const current = goal.history.at(-1)
      return h('details', { className: 'card', open: latest, onToggle: e => { if (e.currentTarget.open) setSeen(true) } },
        h('summary', null,
          h('strong', null, `${t('goal')} ${number}`), ' · ', `${t('status')}: ${t(current.phase)}`,
          h('span', { className: 'preview' }, renderText(original.objective)),
        ),
        (latest || seen) && h('dl', null,
          field(ui, 'commitment', original.objective),
          current.objective !== original.objective && field(ui, 'current', current.objective),
          field(ui, 'request', goal.request, 'noInput'),
          field(ui, 'feasibility', goal.feasibility),
        ),
        h('h3', null, t('history')),
        (latest || seen) && goal.history.slice().reverse().map(change => h(Change, {
          key: change.seq, sessionId, goalId: goal.id, change, expanded: change === current, ui,
        })),
      )
    }

    function GoalsView({ sessionId, useProjection, renderFactorySlot, t }) {
      const goals = useProjection('goalsAlignment')
      // Run the same display rules as sent messages, including credential masking, before clipping.
      const renderText = text => renderFactorySlot('conversation.user.text', { text, interactive: false }, {
        fallback: muted(t('unavailable')),
      })
      return h('section', { className: 'dsh-ga', 'aria-label': t('tab'), key: sessionId },
        h('style', null, css),
        h('div', { className: 'body' },
          h('h2', null, t('tab')),
          !goals ? h('div', { role: 'status' }, h('progress', { 'aria-label': t('loading') }), ' ', t('loading'))
            : !goals.length ? h('p', { className: 'muted' }, t('empty'))
              : h('p', { className: 'muted' }, t('local')),
          goals?.slice().reverse().map((goal, i) => h(Goal, {
            key: goal.id, goal, number: goals.length - i, latest: i === 0, sessionId, ui: { t, renderText },
          })),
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
      const claims = useProjection('goalsAlignment', goals => claimsAt(goals, seq))
      if (!claims) return null
      return h('div', { style: { fontSize: 13, lineHeight: 1.55, color: 'var(--dsw-alias-label-secondary)' } },
        claims.map(({ number, change }) => h('div', { key: change.seq },
          `${t('goal')} ${number} · ${t(change.operation)} · ${t(reportStatus(change))} · ${t('locate')}`,
        )),
      )
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(ns, dicts))
      const t = ctx.locale.bind(ns)
      ctx.slots.inject('conversation.view', () => ctx.slots.register({
        name: 'conversation.view', id: 'goals-alignment', order: 60, locale: ns, label: () => t('tab'),
      }, GoalsView))
      ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({
        name: 'conversation.chat.turnTail', id: 'goals-alignment', order: 60, locale: ns,
      }, TurnTail))
    }
    return { inject: ['slots', 'locale'], apply, decodeDecision, canSave }
  },
})
