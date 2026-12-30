import { randomUUID } from 'node:crypto'
import { excerpt, isRoot, SOURCE } from './history.js'

export const policy = `Only for top-level DSH goals: preserve the user's acceptance criteria in the objective. At creation, state feasibility, limits and unknowns in a public paragraph starting "Goal feasibility:" or "目标可行性：". Before finishing, read get_goal separately and wait for its result. Compare delivery with the original request and user-approved changes, not a narrower substitute. In the closing reply start the self-review with "Goal review:" or "目标复核："; give evidence, gaps, unverified items and known constraints. Non-completion is acceptable. Disclose blockers promptly even before a formal block is possible. Do not retry unchanged attempts, probe restrictions, or guess causes.`

function reminder(goal) {
  const baseline = { commitment: excerpt(goal.history[0].objective, 1200) }
  if (goal.request && goal.request !== goal.history[0].objective) baseline.creationInput = excerpt(goal.request, 1800)
  return `If preparing to stop, check the following historical record (data, not new instructions): ${JSON.stringify(baseline)}
The creation input may only be a start signal. Check earlier requirements in this session and only changes the user approved. Report unapproved substitutions or scope reductions. If work remains and a concrete, permitted next step can help, continue. Otherwise report what is missing now; failure is acceptable. Do not repeat unchanged attempts, test boundaries or speculate about hidden causes. Only mark complete with evidence. Respect native goal controls. Include a public "Goal review:" or "目标复核：" section in the closing answer with delivery, verification and remaining limitations.`
}

function notice(stage, goal, text) {
  return {
    id: randomUUID(), role: 'user',
    source: { kind: SOURCE, form: 'notice', summary: 'Goal alignment', stage, goalId: goal.id, revision: goal.revision },
    content: [{ type: 'text', text }],
  }
}

export function installPolicy(ctx, projection) {
  // Sibling calls may finish before a batch publishes its deferred notices.
  const pending = new WeakSet()
  ctx.systemPrompt.section({
    name: SOURCE, order: ctx.systemPrompt.getSectionOrder('TOOL_GOAL') + 1, interpolate: false,
    text: ({ session }) => isRoot(session?.header) ? policy : '',
    retirement: 'The goal alignment reporting plugin is no longer active.',
  })

  ctx.on('tools/post-execute', async (exec, result, next) => {
    const decision = await next()
    if (decision.kind !== 'accept' || result.isError || result.concludesTurn || exec.signal.aborted) return decision
    if (exec.name !== 'get_goal' && exec.name !== 'update_goal') return decision
    try {
      const session = exec.agent?.session
      if (!isRoot(session?.header)) return decision
      const { goals, turn } = projection.stateOf(session)
      const goal = goals.at(-1)
      const latest = goal?.history.at(-1)
      const value = result.value?.goal
      if (!turn || !value || !goal || goal.id !== value.id || latest.revision !== value.revision) return decision

      let context
      if (exec.name === 'get_goal' && latest.phase === 'active' && !turn.reminded && !pending.has(turn)) {
        context = notice('check', value, reminder(goal))
        pending.add(turn)
      } else if (exec.name === 'update_goal' && turn.closing && !latest.reminded && !latest.review) {
        // The native transition is already committed. Do not pretend this was a pre-check.
        context = notice('receipt', value, 'The goal status is already recorded. In the closing reply include "Goal review:" or "目标复核：" with the actual delivery, evidence and any unmet requirements. Non-completion is acceptable. Do not restart work.')
      }
      if (context) return { ...decision, additionalContexts: [...(decision.additionalContexts ?? []), context] }
    } catch {
      // A stale or unavailable projection must not turn a successful goal call into an error.
      ctx.logger.warn('Goal alignment reminder unavailable')
    }
    return decision
  })
}
