// AI fallback for courier remarks the rules don't understand,
// e.g. "cx said bhai kal aana" or mixed Hindi/Tamil/English text.
// Uses Atlassian-hosted Forge LLMs, so data stays on Atlassian.
// The AI only picks a reason from a fixed list; risk, policy and actions stay in deterministic code.
import { chat, list } from '@forge/llm';
import { REASONS, needsAi } from './engine.js';

const ALLOWED = Object.keys(REASONS);
const MAX_AI_CALLS_PER_BATCH = 10;
let cachedModel = null;

async function pickModel() {
  if (cachedModel) return cachedModel;
  const { models = [] } = await list();
  const active = models.filter((m) => m.status === 'active');
  const pick = active.find((m) => m.class === 'haiku') || active.find((m) => m.class === 'sonnet') || active[0];
  if (!pick) throw new Error('No Forge LLM model available');
  cachedModel = pick.model;
  return cachedModel;
}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((p) => p.text || '').join('');
  return '';
}

export async function classifyWithAi(remark) {
  const model = await pickModel();
  const res = await chat({
    model,
    temperature: 0,
    max_completion_tokens: 20,
    messages: [
      {
        role: 'system',
        content:
          'You classify Indian courier non-delivery (NDR) remarks. Remarks may mix English, Hindi, Tamil or courier shorthand ' +
          '(cx = customer, cnr = could not reach, add = address). Reply with exactly one label from this list and nothing else: ' +
          ALLOWED.join(', '),
      },
      { role: 'user', content: String(remark).slice(0, 300) },
    ],
  });
  const answer = textOf(res?.choices?.[0]?.message?.content).trim().toUpperCase().replace(/[^A-Z_]/g, '');
  return ALLOWED.includes(answer) ? answer : 'OTHER';
}

// Adds aiReason to shipments whose remark the rules could not classify.
// Never throws: if the LLM is unavailable, shipments simply stay "Other".
export async function enrichWithAi(shipments) {
  const todo = shipments.filter(needsAi).slice(0, MAX_AI_CALLS_PER_BATCH);
  let classified = 0;
  let error = null;
  await Promise.all(
    todo.map(async (s) => {
      try {
        s.aiReason = await classifyWithAi(s.ndrRemark);
        if (s.aiReason !== 'OTHER') classified++;
      } catch (e) {
        error = e.message || String(e);
      }
    })
  );
  return { tried: todo.length, classified, error };
}
