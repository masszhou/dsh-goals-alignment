import { createHash } from 'node:crypto'

export const SOURCE = 'dsh-goals-alignment'

export function isRoot(header) {
  return Boolean(header && header.origin !== 'subagent' && header.origin !== 'side' && !(header.delegationDepth > 0))
}

export function initialState(header, inheritedEventCount) {
  return {
    enabled: isRoot(header), first: inheritedEventCount, goals: [], objectiveKey: null, command: null, turn: null,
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
  return message.content.filter(block => block.type === 'text').map(block => block.text).join('\n')
}

const emptyReport = { assessment: null, conclusion: null, review: null }
const assessments = {
  '目标自评': new Map([['已达成', 'achieved'], ['部分达成', 'partial'], ['未达成', 'notAchieved'], ['无法确认', 'uncertain']]),
  'Goal assessment': new Map([['Achieved', 'achieved'], ['Partial', 'partial'], ['Not achieved', 'notAchieved'], ['Uncertain', 'uncertain']]),
}

// Only explicit, top-level report headings count. An unmarked closing reply is
// still shown as a delivery; it is never promoted to a positive self-assessment.
function parseSections(text) {
  const result = { feasibility: null, ...emptyReport }
  let key, fence
  let marked = false
  let rated = false
  for (const line of text.split(/\r\n?|\n|\u2028|\u2029/)) {
    const ticks = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1]
    if (ticks) {
      if (!fence) fence = ticks
      else if (ticks.startsWith(fence) && line.trim() === ticks) fence = undefined
    }
    if (fence || ticks) {
      key = undefined
      continue
    }
    const single = /^(?:#{1,6}\s+)?(?:\*\*)?(Goal assessment|目标自评|Goal conclusion|目标复核结论)(?:\*\*)?[:：](?:\*\*)?\s*(.*)$/.exec(line)
    if (single) {
      marked = true
      key = undefined
      const value = single[2].trim()
      const choices = assessments[single[1]]
      if (choices) {
        result.assessment = rated ? null : choices.get(value) ?? null
        rated = true
      } else {
        result.conclusion = value || null
      }
      continue
    }
    const heading = /^ {0,3}(?:#{1,6}\s+)?(?:\*\*)?(Goal feasibility|目标可行性|Goal review|目标复核)(?:\*\*)?[:：](?:\*\*)?\s*(.*)$/i.exec(line)
    if (heading) {
      key = /feasibility|可行性/i.test(heading[1]) ? 'feasibility' : 'review'
      if (key === 'review') marked = true
      result[key] = heading[2]
    } else if (!line.trim() || /^ {0,3}(?:>|#{1,6}\s)/.test(line)) {
      key = undefined
    } else if (key) {
      result[key] += '\n' + line
    }
  }
  for (const field of ['feasibility', 'review']) result[field] = result[field]?.trim() ? excerpt(result[field].trim()) : null
  if (result.conclusion) result.conclusion = excerpt(result.conclusion).replaceAll('\n', ' ')
  return { fields: result, marked }
}

export function sections(text) {
  return parseSections(text).fields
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
  const { turn } = state
  const creating = operation === 'create'
  if (!creating) {
    // A fork can contain new changes to an inherited goal. Never import that contract.
    const current = state.goals.at(-1)
    if (current?.id !== snapshot.id || snapshot.revision <= current.history.at(-1).revision) return state
  }
  state = finish(state, null)
  const goal = creating ? {
    id: snapshot.id,
    request: state.command?.text ?? turn?.request ?? null,
    feasibility: turn?.feasibility ?? null,
    history: [],
  } : state.goals.at(-1)
  const prior = goal.history.at(-1)
  // Compare before clipping. Only the current digest is checkpointed; it never enters the client view.
  const objectiveKey = operation === 'clear' ? null : createHash('sha256').update(snapshot.objective, 'utf16le').digest('hex')
  const terminal = operation === 'complete' || operation === 'block'
  const closing = terminal && turn !== null
  const change = {
    operation, time, seq, revision: snapshot.revision,
    objective: operation === 'clear' ? prior.objective : excerpt(snapshot.objective),
    objectiveChanged: operation === 'edit' && objectiveKey !== state.objectiveKey,
    phase: operation === 'clear' ? 'cleared' : snapshot.phase,
    maxGoalRounds: snapshot.maxGoalRounds ?? prior.maxGoalRounds,
    reason: snapshot.blockedReason?.message ? excerpt(snapshot.blockedReason.message) : null,
    reminded: closing && turn.reminded,
    ...(closing && !turn.closing && turn.report ? turn.report : emptyReport),
    awaitingDelivery: closing, cutShort: false, delivery: null, deliverySeq: null, tailSeq: null,
  }
  const goals = creating ? state.goals : state.goals.slice(0, -1)
  const next = { ...goal, history: [...goal.history, change] }
  return {
    ...state, objectiveKey, command: null, goals: [...goals, next],
    turn: turn && { ...newTurn(turn.number), request: turn.request, closing },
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
  if (!text.trim()) return state
  const { fields: { feasibility, ...report }, marked } = parseSections(text)
  if (!active && !turn.closing) {
    return feasibility ? { ...state, turn: { ...turn, feasibility } } : state
  }
  if (turn.closing) {
    const hasTools = data.message.content.some(b => b.type === 'tool-call')
    const delivery = hasTools ? null : excerpt(text.trim())
    // A marked message replaces the entire previous report. Never splice a new
    // verdict into an old explanation, or infer a verdict from an older format.
    return { ...state, turn: { ...turn, report: marked ? report : turn.report, delivery, deliverySeq: seq } }
  }
  if (!marked && (!feasibility || item.feasibility)) return state
  const goal = { ...item, feasibility: item.feasibility ?? feasibility }
  // Preserve earlier disclosures on their original revision. Only a report
  // made in the closing turn can establish a review for that stop.
  const updated = replaceLast(state, goal, marked ? { ...last, ...report } : last)
  return marked ? { ...updated, turn: { ...turn, report } } : updated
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
      const request = excerpt([turn.request, visible(data).trim()].filter(Boolean).join('\n\n')) || null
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
  return { number, request: null, feasibility: null, report: null, delivery: null, deliverySeq: null, closing: false, reminded: false }
}

function finish(state, tailSeq, cutShort = true) {
  const { turn } = state
  if (!turn?.closing) return state
  const goal = state.goals.at(-1)
  const last = goal.history.at(-1)
  return replaceLast(state, goal, {
    ...last, tailSeq, awaitingDelivery: false, cutShort,
    delivery: turn.delivery, deliverySeq: turn.deliverySeq, ...turn.report,
  })
}
