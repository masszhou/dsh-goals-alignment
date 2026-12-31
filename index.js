import { z } from 'zod'
import { applyEvent, initialState, SOURCE } from './history.js'
import { installPolicy } from './policy.js'

export const name = SOURCE
export const inject = ['sessionProjections', 'systemPrompt']

const text = z.string().nullable()
const report = z.object({
  assessment: z.enum(['achieved', 'partial', 'notAchieved', 'uncertain']).nullable(),
  conclusion: text, review: text,
})
const change = z.object({
  operation: z.enum(['create', 'edit', 'resume', 'pause', 'block', 'complete', 'clear']),
  phase: z.enum(['active', 'paused', 'blocked', 'complete', 'cleared']),
  time: z.number(), seq: z.number(), revision: z.number(), maxGoalRounds: z.number(),
  objective: z.string(), objectiveChanged: z.boolean(), reason: text, ...report.shape, delivery: text,
  reminded: z.boolean(), awaitingDelivery: z.boolean(), cutShort: z.boolean(),
  tailSeq: z.number().nullable(), deliverySeq: z.number().nullable(),
})
const goals = z.array(z.object({
  id: z.string(), request: text, feasibility: text, history: z.array(change).min(1),
}))

export const projection = {
  key: 'goalsAlignment', stateVersion: 3,
  stateSchema: z.object({
    enabled: z.boolean(), first: z.number(), goals, objectiveKey: text,
    command: z.object({ id: z.string(), text: z.string() }).nullable(),
    turn: z.object({
      number: z.number(), request: text, feasibility: text, report: report.nullable(), delivery: text, deliverySeq: z.number().nullable(),
      reminded: z.boolean(), closing: z.boolean(),
    }).nullable(),
  }),
  init: initialState, apply: applyEvent,
  wire: { summary: false, viewSchema: goals, view: state => state.goals },
}

export async function apply(ctx) {
  const handle = await ctx.sessionProjections.register(projection)
  installPolicy(ctx, handle)
}
