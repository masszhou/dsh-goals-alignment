export const SOURCE = 'dsh-goals-alignment'

export function isRoot(header) {
  return Boolean(header && header.origin !== 'subagent' && header.origin !== 'side' && !(header.delegationDepth > 0))
}

export function initialState(header, inheritedEventCount) {
  return {
    enabled: isRoot(header), first: inheritedEventCount, goals: [], command: null, turn: null,
  }
}

// Only public text enters the contract. Keep both ends of unusually long messages.
export function excerpt(text, limit = 32768) {
  if (text.length <= limit) return text
  const half = Math.floor(limit / 2)
  const left = half - Number(/[\uD800-\uDBFF]/.test(text[half - 1]))
  const right = text.length - half + Number(/[\uDC00-\uDFFF]/.test(text[text.length - half]))
  return `${text.slice(0, left)}\n[... ${right - left} UTF-16 units omitted ...]\n${text.slice(right)}`
}

function visible(message) {
  return message.content.filter(block => block.type === 'text').map(block => block.text).join('\n').trim()
}

// Only explicit, top-level report headings count. An unmarked closing reply is
// still shown as a delivery; it is never promoted to a positive self-assessment.
export function sections(text) {
  const result = { feasibility: null, review: null }
  let key, fence
  for (const line of text.split(/\r?\n/)) {
    const ticks = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1]
    if (ticks) {
      if (!fence) fence = ticks
      else if (ticks.startsWith(fence)) fence = undefined
    }
    const heading = !fence && /^ {0,3}(?:#{1,6}\s+)?(?:\*\*)?(Goal feasibility|目标可行性|Goal review|目标复核)(?:\*\*)?[:：](?:\*\*)?\s*(.*)$/i.exec(line)
    if (heading) {
      key = /feasibility|可行性/i.test(heading[1]) ? 'feasibility' : 'review'
      result[key] = heading[2]
    } else if (!line.trim() || ticks || /^ {0,3}(?:>|#{1,6}\s)/.test(line)) {
      key = undefined
    } else if (key) {
      result[key] += '\n' + line
    }
  }
  for (const field of Object.keys(result)) result[field] = result[field]?.trim() ? excerpt(result[field].trim()) : null
  return result
}

function replaceLast(state, goal, change) {
  const history = [...goal.history.slice(0, -1), change]
  return { ...state, goals: [...state.goals.slice(0, -1), { ...goal, history }] }
}

function changeGoal(state, { data, time, seq }) {
  const { operation } = data
  const snapshot = operation === 'clear' ? data.cleared : data.goal
  if (!snapshot?.id || !Number.isSafeInteger(snapshot.revision)) return state
  if (operation !== 'clear' && (typeof snapshot.objective !== 'string' || !Number.isSafeInteger(snapshot.maxGoalRounds))) return state
  state = finish(state, null)
  const { turn } = state
  const creating = operation === 'create'
  const goal = creating ? {
    id: snapshot.id,
    request: state.command?.text ?? turn?.request ?? null,
    feasibility: turn?.feasibility ?? null,
    history: [],
  } : state.goals.at(-1)
  // A fork can contain new changes to an inherited goal. Never import that contract.
  if (goal?.id !== snapshot.id) return state
  const prior = goal.history.at(-1)
  if (prior && snapshot.revision <= prior.revision) return state
  const terminal = operation === 'complete' || operation === 'block'
  const closing = terminal && turn !== null
  const change = {
    operation, time, seq, revision: snapshot.revision,
    objective: operation === 'clear' ? prior.objective : excerpt(snapshot.objective),
    phase: operation === 'clear' ? 'cleared' : snapshot.phase,
    maxGoalRounds: snapshot.maxGoalRounds ?? prior.maxGoalRounds,
    reason: snapshot.blockedReason?.message ? excerpt(snapshot.blockedReason.message) : null,
    reminded: closing && turn.reminded,
    review: closing ? turn.review : null,
    awaitingDelivery: closing, cutShort: false, delivery: null, deliverySeq: null, tailSeq: null,
  }
  const goals = creating ? state.goals : state.goals.slice(0, -1)
  const next = { ...goal, history: [...goal.history, change] }
  return {
    ...state, command: null, goals: [...goals, next],
    turn: turn && { ...turn, closing, reminded: false, feasibility: null, review: null, delivery: null, deliverySeq: null },
  }
}

function assistant(state, { data, seq }) {
  const { turn } = state
  if (data.interrupted || data.turn !== turn.number) return state
  const item = state.goals.at(-1)
  const last = item?.history.at(-1)
  const active = last?.phase === 'active'
  if (!active && !turn.closing && !turn.request) return state
  const text = visible(data.message)
  if (!text) return state
  const { feasibility, review } = sections(text)
  if (!active && !turn.closing) {
    return feasibility ? { ...state, turn: { ...turn, feasibility } } : state
  }
  if (turn.closing) {
    const hasTools = data.message.content.some(b => b.type === 'tool-call')
    const delivery = hasTools ? null : excerpt(text)
    return { ...state, turn: { ...turn, review: review ?? turn.review, delivery, deliverySeq: seq } }
  }
  if (!review && (!feasibility || item.feasibility)) return state
  const goal = { ...item, feasibility: item.feasibility ?? feasibility }
  // Preserve earlier disclosures on their original revision. Only a report
  // made in the closing turn can establish a review for that stop.
  const updated = replaceLast(state, goal, { ...last, review: review ?? last.review })
  return { ...updated, turn: { ...turn, review: review ?? turn.review } }
}

export function applyEvent(state, event) {
  if (!state.enabled || event.seq < state.first || event.surfaceOp?.op === 'replace') return state
  const { type, data } = event
  const { turn } = state
  switch (type) {
    case 'turn/start':
      // An interrupted process can leave an open turn or a pending slash command.
      return { ...finish(state, null), command: null, turn: newTurn(data.turn) }
    case 'command/run':
      if (data.name !== 'goal' || data.source?.kind !== 'user' || !data.args?.trim()) return state
      return { ...state, command: { id: data.commandId, text: excerpt(`/goal${data.args}`) } }
    case 'command/done':
      return state.command?.id === data.commandId ? { ...state, command: null } : state
    case 'goal/change':
      return changeGoal(state, event)
    case 'user/message': {
      if (!turn) return state
      const source = data.source
      if (source?.kind === SOURCE && source.stage === 'check') {
        const goal = state.goals.at(-1)
        if (!goal || goal.id !== source.goalId || goal.history.at(-1).revision !== source.revision) return state
        return { ...state, turn: { ...turn, reminded: true } }
      }
      if (source?.kind !== 'user') return state
      // New human steering can start unrelated work within the same physical turn.
      const request = excerpt([turn.request, visible(data)].filter(Boolean).join('\n\n')) || null
      const reset = { ...newTurn(turn.number), request }
      return { ...finish(state, null), command: null, turn: reset }
    }
    case 'assistant/message':
      return turn ? assistant(state, event) : state
    case 'turn/end':
      if (!turn || turn.number !== data.turn) return state
      return { ...finish(state, event.seq, data.reason?.kind !== 'completed'), command: null, turn: null }
    default:
      return state
  }
}

function newTurn(number) {
  return { number, request: null, feasibility: null, review: null, delivery: null, deliverySeq: null, closing: false, reminded: false }
}

function finish(state, tailSeq, cutShort = true) {
  const { turn } = state
  if (!turn?.closing) return state
  const goal = state.goals.at(-1)
  const last = goal.history.at(-1)
  return replaceLast(state, goal, {
    ...last, tailSeq, awaitingDelivery: false, cutShort,
    delivery: turn.delivery, deliverySeq: turn.deliverySeq, review: turn.review ?? last.review,
  })
}
