import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { env } from 'node:process';
import { pathToFileURL } from 'node:url';
import { catalogVersion, cleanSelection, isRuleId } from '../src/domain/catalog.ts';
import { answerChatOffline } from '../src/domain/chatbot.ts';
import {
  boardSuggestions,
  detailedExplanation,
  evaluate,
  evaluatePowerAdvisory,
  suggestions,
  summarizeBuildAi,
} from '../src/domain/learning.ts';
import type { Build, Conflict, TutorMode } from '../src/domain/learning.ts';

const explainRoute = '/v1/tutor/explanations';
const reviewRoute = '/v1/tutor/review';
const chatRoute = '/v1/tutor/chat';
const endpoint = env.AI_ENDPOINT?.trim();
const apiKey = env.AI_API_KEY?.trim();
const model = env.AI_MODEL?.trim();
const allowedOrigins = new Set(String(env.TUTOR_ORIGINS ?? '').split(',').map((value) => value.trim()).filter(Boolean));
const limit = new Map<string, { count: number; until: number }>();

const validModes = new Set<TutorMode>(['explain', 'hint', 'consequence', 'board_alt']);

function send(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(body));
}

function rateLimit(address: string) {
  const now = Date.now();
  if (limit.size >= 400) {
    for (const [key, record] of limit) if (record.until <= now) limit.delete(key);
    if (limit.size >= 400 && !limit.has(address)) return false;
  }
  const record = limit.get(address);
  if (!record || record.until <= now) { limit.set(address, { count: 1, until: now + 60_000 }); return true; }
  record.count += 1;
  return record.count <= 24;
}

async function body(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of request) {
    const bytes = Buffer.from(chunk);
    total += bytes.length;
    if (total > 4096) throw new Error('Payload too large');
    chunks.push(bytes);
  }
  const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Object required');
  return parsed as Record<string, unknown>;
}

function allowOrigin(request: IncomingMessage, response: ServerResponse) {
  const origin = request.headers.origin;
  if (!origin) return true;
  const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);
  if (!local && !allowedOrigins.has(origin)) return false;
  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Vary', 'Origin');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  return true;
}

type Locale = 'vi' | 'en';

async function askModel(facts: object, systemPrompt: string, locale: Locale = 'vi'): Promise<string | null> {
  if (!endpoint || !apiKey || !model) return null;
  try {
    const result = await fetch(endpoint, {
      method: 'POST', signal: AbortSignal.timeout(5500),
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: locale === 'en' ? `${systemPrompt} Respond in English instead of Vietnamese.` : systemPrompt },
          { role: 'user', content: JSON.stringify(facts) },
        ],
      }),
    });
    if (!result.ok) return null;
    const payload = await result.json() as { choices?: { message?: { content?: unknown } }[] };
    const text = payload.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim() || text.trim().length > 1800) return null;
    return text.trim();
  } catch { return null; }
}

const conflictPrompt =
  'Bạn là trợ giảng kỹ thuật lắp ráp PC cho sinh viên. Chỉ dùng dữ kiện được cung cấp. Trả lời bằng tiếng Việt rõ ràng, mạch lạc (tối đa 5 câu): giải thích nguyên nhân kỹ thuật vật lý/điện giữa hai linh kiện, hậu quả nếu cố lắp và gợi ý linh kiện thay thế từ danh sách đã cho. Không tự bịa mã linh kiện ngoài dữ liệu.';

const reviewPrompt =
  'Bạn là trợ giảng kỹ thuật lắp ráp PC. Phân tích cấu hình 5 linh kiện dựa trên dữ kiện kiểm tra tương thích và công suất nguồn. Trả lời tiếng Việt ngắn gọn, rõ từng ý bằng gạch đầu dòng. Không bịa thêm linh kiện ngoài danh sách.';

const chatPrompt =
  'Bạn là Trợ giảng kỹ thuật BuildLab cho sinh viên học lắp ráp PC. Chỉ trả lời dựa trên dữ kiện ứng dụng được cung cấp (tài liệu tham chiếu, cấu hình đang chọn nếu có và câu trả lời nền). Trả lời tiếng Việt chính xác, thân thiện, ngắn gọn (tối đa 6 dòng gạch đầu dòng). Không tự bịa mã linh kiện hoặc bước ngoài dữ liệu.';

export const server = createServer(async (request, response) => {
  if (!allowOrigin(request, response)) { send(response, 403, { error: 'Origin not allowed' }); return; }
  if (request.url === '/health' && request.method === 'GET') {
    send(response, 200, { ok: true, aiConfigured: Boolean(endpoint && apiKey && model) }); return;
  }
  if (request.url !== explainRoute && request.url !== reviewRoute && request.url !== chatRoute) {
    send(response, 404, { error: 'Route not found' }); return;
  }
  if (request.method === 'OPTIONS') { response.statusCode = 204; response.end(); return; }
  if (request.method !== 'POST') { send(response, 405, { error: 'Use POST' }); return; }
  if (!rateLimit(request.socket.remoteAddress ?? 'unknown')) { send(response, 429, { error: 'Try again later' }); return; }
  try {
    const input = await body(request);
    if (input.catalogVersion !== catalogVersion || (input.locale !== undefined && input.locale !== 'vi' && input.locale !== 'en')) {
      send(response, 400, { error: 'Invalid catalogVersion or locale' }); return;
    }

    const locale: Locale = input.locale === 'en' ? 'en' : 'vi';

    if (request.url === chatRoute) {
      const message = typeof input.message === 'string' ? input.message.trim() : '';
      if (!message || message.length > 500) {
        send(response, 400, { error: 'Invalid message' }); return;
      }
      const optionalSelection = input.selection !== undefined ? cleanSelection(input.selection) : null;
      const activeBuild: Build | undefined = optionalSelection
        ? { id: 'active', name: 'Cấu hình đang chọn', selection: optionalSelection, completed: [], updatedAt: Date.now() }
        : undefined;
      const offline = answerChatOffline(message, { activeBuild, locale });
      const aiText = await askModel(
        {
          question: message,
          matchedTopic: offline.topic,
          groundedAnswer: offline.text,
          activeBuildSummary: optionalSelection ? summarizeBuildAi(optionalSelection, locale) : null,
        },
        chatPrompt,
        locale,
      );
      send(response, 200, {
        text: aiText ?? offline.text,
        source: aiText ? 'ai' : 'local',
        topic: offline.topic,
        suggestions: offline.suggestions,
        actions: offline.actions,
      });
      return;
    }

    const selection = cleanSelection(input.selection);
    if (!selection) {
      send(response, 400, { error: 'Invalid selection' }); return;
    }

    if (request.url === reviewRoute) {
      const checks = evaluate(selection);
      const power = evaluatePowerAdvisory(selection, locale);
      const explanation = await askModel({ checks, power }, reviewPrompt, locale);
      send(response, 200, {
        explanation: explanation ?? summarizeBuildAi(selection, locale),
        source: explanation ? 'ai' : 'local',
      });
      return;
    }

    const mode = input.mode as TutorMode;
    if (!isRuleId(input.ruleId) || !validModes.has(mode)) {
      send(response, 400, { error: 'Invalid explanation request' }); return;
    }
    const conflict = evaluate(selection).find((result): result is Conflict =>
      result.status === 'conflict' && result.ruleId === input.ruleId);
    if (!conflict) { send(response, 409, { error: 'No current conflict for this rule' }); return; }
    const alternatives = suggestions(selection, conflict);
    const boardAlts = boardSuggestions(selection, conflict);
    const facts = {
      mode,
      ruleId: conflict.ruleId,
      part: conflict.part.name,
      board: conflict.board.name,
      observed: conflict.observed,
      accepted: conflict.accepted,
      candidates: mode === 'hint' ? [] : alternatives.map((part) => part.name),
      boardAlternatives: mode === 'hint' ? [] : boardAlts.map((b) => b.name),
    };
    const explanation = await askModel(facts, conflictPrompt, locale);
    send(response, 200, {
      ruleId: conflict.ruleId,
      explanation: explanation ?? detailedExplanation(conflict, selection, mode, locale),
      suggestedPartIds: mode === 'hint' ? [] : alternatives.map((part) => part.id),
      source: explanation ? 'ai' : 'local',
    });
  } catch {
    if (!response.writableEnded) send(response, 400, { error: 'Invalid JSON or payload' });
  }
});

server.requestTimeout = 9000;
server.headersTimeout = 5000;
// Only start listening when run directly (`npm run tutor`); tests import `server` and bind their own port.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  server.listen(Number(env.TUTOR_PORT || 8790), env.TUTOR_HOST || '127.0.0.1', () => {
    console.log(`BuildLab Tutor listening on port ${env.TUTOR_PORT || 8790}`);
  });
}
