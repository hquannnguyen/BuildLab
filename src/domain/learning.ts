import { atlas, categories, faultyMemory, getPart, parts, selectionKey } from './catalog.ts';
import type { Category, Part, RuleId, Selection } from './catalog.ts';

export const ruleLabels: Record<RuleId, string> = {
  C01: 'Socket CPU', C02: 'Thế hệ RAM', C03: 'Giao tiếp lưu trữ',
};

export type Check =
  | { ruleId: RuleId; status: 'pending' | 'pass'; message: string }
  | { ruleId: RuleId; status: 'conflict'; message: string; part: Part; board: Extract<Part, { category: 'board' }>;
      observed: string; accepted: string[] };

function check(ruleId: RuleId, board: Part | undefined, part: Part | undefined, observed?: string, accepted?: string[]): Check {
  if (board?.category !== 'board' || !part || !observed || !accepted?.length) {
    return { ruleId, status: 'pending', message: 'Chọn đủ hai linh kiện để kiểm tra.' };
  }
  if (accepted.includes(observed)) {
    return { ruleId, status: 'pass', message: `${part.name} phù hợp với ${board.name}.` };
  }
  return {
    ruleId, status: 'conflict', part, board, observed, accepted,
    message: `${part.name} dùng ${observed}, trong khi ${board.name} hỗ trợ ${accepted.join(' hoặc ')}.`,
  };
}

export function evaluate(selection: Selection): Check[] {
  const board = getPart(selection.board);
  const cpu = getPart(selection.cpu);
  const memory = getPart(selection.memory);
  const storage = getPart(selection.storage);
  const motherboard = board?.category === 'board' ? board : undefined;
  return [
    check('C01', motherboard, cpu, cpu?.category === 'cpu' ? cpu.socket : undefined, motherboard ? [motherboard.socket] : undefined),
    check('C02', motherboard, memory, memory?.category === 'memory' ? memory.memoryType : undefined, motherboard?.memory),
    check('C03', motherboard, storage, storage?.category === 'storage' ? storage.storageInterface : undefined, motherboard?.interfaces),
  ];
}

export function canAssemble(selection: Selection) {
  return categories.every((key) => getPart(selection[key])?.category === key)
    && evaluate(selection).every((entry) => entry.status === 'pass');
}

export type Conflict = Extract<Check, { status: 'conflict' }>;
export type TutorMode = 'explain' | 'hint' | 'consequence' | 'board_alt';

export function suggestions(selection: Selection, conflict: Conflict): Part[] {
  return parts.filter((part) => part.category === conflict.part.category && part.id !== conflict.part.id
    && evaluate({ ...selection, [part.category]: part.id })
      .some((result) => result.ruleId === conflict.ruleId && result.status === 'pass'));
}

export function boardSuggestions(selection: Selection, conflict: Conflict): Extract<Part, { category: 'board' }>[] {
  return parts
    .filter((part): part is Extract<Part, { category: 'board' }> =>
      part.category === 'board'
      && part.id !== conflict.board.id
      && evaluate({ ...selection, board: part.id })
        .some((result) => result.ruleId === conflict.ruleId && result.status === 'pass'))
    .sort((a, b) => {
      const scoreA = evaluate({ ...selection, board: a.id }).filter((c) => c.status === 'pass').length;
      const scoreB = evaluate({ ...selection, board: b.id }).filter((c) => c.status === 'pass').length;
      return scoreB - scoreA;
    });
}

export function localExplanation(conflict: Conflict, selection: Selection, mode: 'explain' | 'hint') {
  const candidate = suggestions(selection, conflict)[0];
  if (mode === 'hint') {
    return `Nhìn vào mục ${ruleLabels[conflict.ruleId].toLocaleLowerCase('vi')}. Hãy tìm linh kiện có thông số ${conflict.accepted.join(' hoặc ')}.`;
  }
  const fix = candidate ? ` Bạn có thể thử ${candidate.name}, rồi kiểm tra lại cấu hình.` : ' Hãy đối chiếu danh mục rồi kiểm tra lại cấu hình.';
  return conflict.message + fix;
}

export function detailedExplanation(conflict: Conflict, selection: Selection, mode: TutorMode): string {
  const partFixes = suggestions(selection, conflict);
  const boardFixes = boardSuggestions(selection, conflict);

  if (mode === 'hint') {
    return `Gợi ý kiểm tra ${ruleLabels[conflict.ruleId]} (${conflict.ruleId}): ${conflict.board.name} chỉ chấp nhận ${conflict.accepted.join(' hoặc ')}, trong khi ${conflict.part.name} đang dùng ${conflict.observed}. Hãy đối chiếu thông số kỹ thuật trước khi lắp.`;
  }

  if (mode === 'consequence') {
    switch (conflict.ruleId) {
      case 'C01':
        return `Hậu quả nếu cố lắp (${conflict.part.name} vào ${conflict.board.name}): Hai chuẩn socket ${conflict.observed} và ${conflict.accepted.join('/')} khác hoàn toàn số chân tiếp xúc, vị trí rãnh định vị và kiểu chân (LGA tiếp điểm trên main vs PGA chân kim dưới CPU). Cố ép xuống sẽ làm cong/gãy chân socket hoặc chập nguồn, máy không thể POST và đèn EZ Debug LED CPU sẽ báo đỏ.`;
      case 'C02':
        return `Hậu quả nếu cố lắp (${conflict.part.name} vào ${conflict.board.name}): Thanh RAM ${conflict.observed} và khe ${conflict.accepted.join('/')} có vị trí rãnh khuyết (notch) lệch nhau cùng mức điện áp/mạch cấp nguồn PMIC khác biệt. Không thể nhấn thanh RAM lọt xuống khe; nếu cố dùng lực sẽ gãy ngàm nhựa hoặc cháy chân đồng khe DIMM.`;
      case 'C03':
        return `Hậu quả nếu ghép sai giao tiếp lưu trữ (${conflict.part.name} với ${conflict.board.name}): ${conflict.board.name} chỉ hỗ trợ ${conflict.accepted.join(' / ')}. Nếu cắm ổ ${conflict.observed} không tương thích giao thức (ví dụ M.2 NVMe PCIe vào khe chỉ nhận SATA hoặc ngược lại), BIOS sẽ không nhận ổ đĩa khi cài hệ điều hành (đèn BOOT báo lỗi).`;
    }
  }

  if (mode === 'board_alt') {
    if (!boardFixes.length) {
      return `Hiện chưa có bo mạch chủ khác trong danh mục phù hợp với ${conflict.part.name} (${conflict.observed}). Bạn nên thay ${conflict.part.name} sang chuẩn ${conflict.accepted.join(' hoặc ')}.`;
    }
    const list = boardFixes.slice(0, 2).map((b) => `${b.name} (${b.socket}, ${b.memory.join('/')})`).join(' hoặc ');
    return `Nếu bạn muốn giữ nguyên ${conflict.part.name} (${conflict.observed}), hãy đổi bo mạch chủ sang ${list}. Sau khi đổi bo mạch, nhớ kiểm tra lại hai quy tắc còn lại (CPU, RAM, ổ cứng) để đảm bảo đồng bộ toàn bộ.`;
  }

  // mode === 'explain'
  const reason =
    conflict.ruleId === 'C01'
      ? `Nguyên nhân kỹ thuật: ${conflict.part.name} dùng socket ${conflict.observed}, không khớp vật lý và sơ đồ chân điện với socket ${conflict.accepted.join('/')} trên ${conflict.board.name}.`
      : conflict.ruleId === 'C02'
        ? `Nguyên nhân kỹ thuật: ${conflict.part.name} thuộc thế hệ ${conflict.observed} (khác vị trí rãnh khuyết và chuẩn điện áp), không lắp được vào khe ${conflict.accepted.join('/')} của ${conflict.board.name}.`
        : `Nguyên nhân kỹ thuật: ${conflict.part.name} sử dụng giao tiếp ${conflict.observed}, trong khi ${conflict.board.name} chỉ hỗ trợ ${conflict.accepted.join(' hoặc ')}.`;

  const fixPartText = partFixes.length
    ? ` Cách 1 (đổi ${categoryInfoText(conflict.part.category)}): thay bằng ${partFixes.slice(0, 2).map((p) => p.name).join(' hoặc ')}.`
    : '';
  const fixBoardText = boardFixes.length
    ? ` Cách 2 (giữ ${conflict.part.name}): đổi bo mạch chủ sang ${boardFixes[0].name}.`
    : '';

  return `${conflict.message} ${reason}${fixPartText}${fixBoardText}`;
}

function categoryInfoText(category: Category): string {
  switch (category) {
    case 'cpu': return 'CPU';
    case 'board': return 'bo mạch chủ';
    case 'memory': return 'thanh RAM';
    case 'storage': return 'ổ lưu trữ';
    case 'psu': return 'bộ nguồn';
  }
}

export type PowerAdvisory = {
  status: 'ok' | 'warn';
  message: string;
};

export function evaluatePowerAdvisory(selection: Selection): PowerAdvisory | null {
  const cpu = getPart(selection.cpu);
  const psu = getPart(selection.psu);
  if (cpu?.category !== 'cpu' || psu?.category !== 'psu') return null;
  const tdp = cpu.tdp ?? 65;
  if (tdp >= 120 && psu.watts < 650) {
    return {
      status: 'warn',
      message: `${cpu.name} có mức tiêu thụ cao (${tdp}W TDP cơ bản, đỉnh Turbo có thể vượt 200W). Bộ nguồn ${psu.name} (${psu.watts}W) hơi sát tải; nên chọn nguồn 650W–750W để hệ thống ổn định và dư tải khi gắn thêm GPU rời.`,
    };
  }
  return {
    status: 'ok',
    message: `Công suất ${psu.name} (${psu.watts}W) đáp ứng tốt cho ${cpu.name} (${tdp}W TDP) trong cấu hình học tập.`,
  };
}

export function summarizeBuildAi(selection: Selection): string {
  const checks = evaluate(selection);
  const conflicts = checks.filter((c): c is Conflict => c.status === 'conflict');
  const pending = checks.filter((c) => c.status === 'pending');
  const cpu = getPart(selection.cpu);
  const board = getPart(selection.board);
  const mem = getPart(selection.memory);
  const drive = getPart(selection.storage);
  const psu = getPart(selection.psu);
  const power = evaluatePowerAdvisory(selection);

  if (pending.length) {
    return `Cấu hình hiện chưa đủ 5 linh kiện. Hãy chọn đủ CPU, Bo mạch chủ, RAM, Ổ lưu trữ và Bộ nguồn để AI phân tích toàn diện.`;
  }
  if (conflicts.length) {
    const details = conflicts.map((c) => `[${c.ruleId}] ${detailedExplanation(c, selection, 'explain')}`).join('\n\n');
    return `Phát hiện ${conflicts.length} lỗi tương thích cần xử lý trước khi lắp ráp:\n\n${details}${power?.status === 'warn' ? `\n\nLưu ý nguồn (PSU): ${power.message}` : ''}`;
  }
  return [
    `Cấu hình đạt 3/3 quy tắc tương thích phần cứng và sẵn sàng lắp ráp 3D:`,
    `• Nền tảng CPU & Mainboard: ${cpu?.name} khớp hoàn toàn với ${board?.name} qua socket ${cpu?.category === 'cpu' ? cpu.socket : ''}.`,
    `• Bộ nhớ & Lưu trữ: ${mem?.name} (${mem?.category === 'memory' ? mem.memoryType : ''}) và ${drive?.name} (${drive?.category === 'storage' ? `${drive.storageInterface} ${drive.format}` : ''}) đúng chuẩn khe cắm hỗ trợ.`,
    `• Cấp nguồn: ${power?.message ?? `${psu?.name} đã sẵn sàng.`}`,
    `• Gợi ý lắp thực tế: Lắp CPU, RAM (ưu tiên DIMMA2) và ổ M.2 (nếu dùng) lên bo mạch trước khi đặt vào vỏ.`,
  ].join('\n');
}

export const steps = [
  { id: 'S01', category: 'board', title: 'Đặt bo mạch vào vỏ', requires: [], action: 'Xác định khay và các chân đỡ của bo mạch.', note: 'Quan sát vị trí cụm cổng I/O trước khi bắt vít.' },
  { id: 'S02', category: 'cpu', title: 'Định vị và lắp CPU', requires: ['S01'], action: 'Tìm socket CPU, xác định hướng lắp theo ký hiệu trên hình và đặt CPU vào đúng vị trí.', note: 'Tham khảo hướng dẫn hãng khi thao tác với linh kiện thật.' },
  { id: 'S03', category: 'memory', title: 'Lắp thanh RAM', requires: ['S01'], action: 'Xác định khe RAM và kiểm tra thế hệ của thanh đang chọn. So rãnh định vị với khe trên hình.', note: 'Ưu tiên vị trí khe theo sơ đồ bo mạch cụ thể.' },
  { id: 'S04', category: 'cpu', title: 'Lắp tản nhiệt CPU', requires: ['S02'], action: 'Chỉ ra vùng gá tản nhiệt quanh CPU và đầu cắm quạt CPU trên bo mạch.', note: 'Tản nhiệt được đặt sau khi đã lắp CPU.' },
  { id: 'S05', category: 'storage', title: 'Kết nối ổ lưu trữ', requires: ['S01'], action: 'Nhận diện vị trí và giao tiếp của ổ đã chọn. Trong mẫu, ổ SATA và ổ NVMe có đường kết nối khác nhau.', note: 'M.2 là dạng vật lý. Kiểm tra riêng giao tiếp mà khe hỗ trợ.' },
  { id: 'S06', category: 'psu', title: 'Đặt bộ nguồn vào vỏ', requires: ['S03', 'S04', 'S05'], action: 'Nhận diện khoang PSU và đầu cấp nguồn bo mạch.', note: 'Đặt nguồn vào khoang đáy trước khi đi dây.' },
  { id: 'S07', category: 'psu', title: 'Đi dây nguồn & tín hiệu', requires: ['S06'], action: 'Cắm bó dây 24-pin ATX_PWR1, 8-pin CPU_PWR1, dây quạt CPU_FAN1, cáp SATA (nếu dùng) và cụm JFP1.', note: 'Kiểm tra khớp lẫy khóa nhựa trên từng đầu cắm trước khi cấp điện bật máy.' },
] as const;

export type StepId = typeof steps[number]['id'];
export const stepById = (id?: string) => steps.find((step) => step.id === id);
export function unmet(step: typeof steps[number], completed: readonly StepId[]) {
  return (step.requires as readonly StepId[]).filter((id) => !completed.includes(id));
}
export function resumeStep(completed: readonly StepId[]) {
  return steps.find((step) => !completed.includes(step.id) && unmet(step, completed).length === 0);
}

export type Scenario = {
  id: string; title: string; difficulty: string; prompt: string; selection: Selection;
  ruleId: RuleId; mode: 'identify' | 'replace'; choices: string[];
};
export const scenarios: readonly Scenario[] = [
  { id: 'memory', title: 'Sai thế hệ RAM', difficulty: 'Cơ bản', prompt: 'Chọn thanh RAM thay thế để cấu hình tương thích.', selection: faultyMemory, ruleId: 'C02', mode: 'replace', choices: ['RAM_D5', 'RAM_D4'] },
  { id: 'socket', title: 'CPU không đúng socket', difficulty: 'Cơ bản', prompt: 'Giữ nguyên bo mạch. Linh kiện nào đang tạo ra lỗi socket?', selection: { ...atlas, cpu: 'CPU_CEDAR' }, ruleId: 'C01', mode: 'identify', choices: ['RAM_D4', 'CPU_CEDAR', 'DRIVE_NVME'] },
  { id: 'storage', title: 'Sai giao tiếp ổ', difficulty: 'Vận dụng', prompt: 'Chọn ổ lưu trữ thay thế để phù hợp với Board Cedar.', selection: { ...atlas, cpu: 'CPU_CEDAR', board: 'BOARD_CEDAR' }, ruleId: 'C03', mode: 'replace', choices: ['DRIVE_NVME', 'DRIVE_SATA'] },
];

export function grade(scenario: Scenario, partId: string): boolean {
  if (!scenario.choices.includes(partId)) return false;
  const conflict = evaluate(scenario.selection).find((result): result is Conflict =>
    result.ruleId === scenario.ruleId && result.status === 'conflict');
  if (!conflict) return false;
  if (scenario.mode === 'identify') return partId === conflict.part.id;
  const part = getPart(partId);
  return part?.category === conflict.part.category
    && canAssemble({ ...scenario.selection, [part.category]: partId });
}

export type ThemeMode = 'light' | 'dark';
export type Locale = 'vi' | 'en';
export type Build = { id: string; name: string; selection: Selection; completed: StepId[]; updatedAt: number };
export type Attempt = { scenarioId: string; partId: string; correct: boolean; createdAt: number };
export type QuizScore = {
  quizId: string;
  correct: number;
  total: number;
  percentage: number;
  passed: boolean;
  bestPercentage: number;
  attempts: number;
  updatedAt: number;
};

export type Progress = {
  builds: Build[];
  attempts: Attempt[];
  quizScores: QuizScore[];
  theme: ThemeMode;
  locale: Locale;
  activeId: string | null;
};

export const initialProgress: Progress = {
  builds: [],
  attempts: [],
  quizScores: [],
  theme: 'light',
  locale: 'vi',
  activeId: null,
};

export function recordQuizScore(
  scores: readonly QuizScore[],
  quizId: string,
  correct: number,
  total: number,
  updatedAt = Date.now(),
): { nextScores: QuizScore[]; entry: QuizScore } {
  const prev = scores.find((item) => item.quizId === quizId);
  const percentage = total > 0 ? Math.round((correct * 100) / total) : 0;
  const entry: QuizScore = {
    quizId,
    correct,
    total,
    percentage,
    passed: percentage >= 70,
    bestPercentage: Math.max(prev?.bestPercentage ?? 0, percentage),
    attempts: (prev?.attempts ?? 0) + 1,
    updatedAt,
  };
  const nextScores = [...scores.filter((item) => item.quizId !== quizId), entry];
  return { nextScores, entry };
}

export function updateBuild(build: Build, name: string, selection: Selection, updatedAt = Date.now()): Build {
  return {
    ...build, name, selection, updatedAt,
    completed: selectionKey(build.selection) === selectionKey(selection) ? build.completed : [],
  };
}

export function complete(build: Build, id: StepId): Build {
  const step = stepById(id);
  if (!step || !canAssemble(build.selection) || unmet(step, build.completed).length || build.completed.includes(id)) return build;
  return { ...build, completed: [...build.completed, id], updatedAt: Date.now() };
}

export function accuracy(attempts: readonly Attempt[]) {
  const correct = attempts.filter((attempt) => attempt.correct).length;
  return { correct, total: attempts.length, percentage: attempts.length ? Math.round(correct * 100 / attempts.length) : null };
}

export const formatBuildName = (value: string) => value.trim().replace(/\s+/g, ' ');
export const categoryParts = (category: Category) => parts.filter((part) => part.category === category);
