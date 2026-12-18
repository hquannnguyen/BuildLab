import { allCatalogParts, atlas, categories, faultyMemory, getCatalogPart, getPart, parts, selectionKey } from './catalog.ts';
import type { AnyPart, Category, Part, RuleId, Selection } from './catalog.ts';

export const ruleLabels: Record<RuleId, string> = {
  C01: 'Socket CPU', C02: 'Thế hệ RAM', C03: 'Giao tiếp lưu trữ',
  C04: 'Công suất nguồn', C05: 'Tản nhiệt & CPU', C06: 'Kích thước vỏ',
};

export const ruleLabelsEn: Record<RuleId, string> = {
  C01: 'CPU socket', C02: 'RAM generation', C03: 'Storage interface',
  C04: 'PSU wattage', C05: 'Cooler support', C06: 'Case size',
};

type Board = Extract<Part, { category: 'board' }>;

export type Check =
  | { ruleId: RuleId; status: 'pending' | 'pass'; message: string }
  | { ruleId: RuleId; status: 'conflict'; message: string; part: AnyPart; board: Board;
      observed: string; accepted: string[] };

export function conflictMessage(conflict: Conflict, locale: Locale = 'vi'): string {
  if (locale !== 'en') return conflict.message;
  const { part, board, observed, accepted } = conflict;
  switch (conflict.ruleId) {
    case 'C04':
      return `${part.name} supplies ${observed}, but this build needs at least ${accepted[0].replace('≥ ', '')} (CPU, GPU, other parts and 30% headroom).`;
    case 'C05':
      return accepted[0]?.startsWith('≤')
        ? `${part.name} only dissipates up to ${accepted[0].replace('≤ ', '')}, below the ${observed} of this CPU.`
        : `${part.name} only supports ${accepted.join(' or ')}, which does not match the CPU socket ${observed}.`;
    case 'C06':
      return `${part.name} only accepts ${accepted.join(' or ')} boards, so it cannot hold ${board.name} (${observed}).`;
    default:
      return `${part.name} uses ${observed}, while ${board.name} supports ${accepted.join(' or ')}.`;
  }
}

function pendingCheck(ruleId: RuleId): Check {
  return { ruleId, status: 'pending', message: 'Chọn đủ hai linh kiện để kiểm tra.' };
}

function check(ruleId: RuleId, board: Part | undefined, part: Part | undefined, observed?: string, accepted?: string[]): Check {
  if (board?.category !== 'board' || !part || !observed || !accepted?.length) return pendingCheck(ruleId);
  if (accepted.includes(observed)) {
    return { ruleId, status: 'pass', message: `${part.name} phù hợp với ${board.name}.` };
  }
  return {
    ruleId, status: 'conflict', part, board, observed, accepted,
    message: `${part.name} dùng ${observed}, trong khi ${board.name} hỗ trợ ${accepted.join(' hoặc ')}.`,
  };
}

/** Minimum PSU wattage: CPU + optional GPU + ~150 W for the rest of the system, plus 30% headroom. */
export function requiredPsuWatts(selection: Selection): number | null {
  const cpu = getPart(selection.cpu);
  if (cpu?.category !== 'cpu') return null;
  const gpu = getCatalogPart(selection.gpu);
  const gpuWatts = gpu?.category === 'gpu' ? gpu.tdpWatts : 0;
  return Math.ceil(((cpu.tdp ?? 65) + gpuWatts + 150) * 1.3 / 50) * 50;
}

function powerCheck(selection: Selection, board: Board | undefined): Check {
  const psu = getPart(selection.psu);
  const required = requiredPsuWatts(selection);
  if (!board || psu?.category !== 'psu' || required === null) return pendingCheck('C04');
  if (psu.watts >= required) {
    return { ruleId: 'C04', status: 'pass', message: `${psu.name} (${psu.watts} W) đáp ứng mức tối thiểu ${required} W.` };
  }
  const gpuNote = getCatalogPart(selection.gpu)?.category === 'gpu' ? 'GPU, ' : '';
  return {
    ruleId: 'C04', status: 'conflict', part: psu, board, observed: `${psu.watts}W`, accepted: [`≥ ${required}W`],
    message: `${psu.name} chỉ cấp ${psu.watts} W, trong khi cấu hình này cần tối thiểu khoảng ${required} W (CPU, ${gpuNote}linh kiện khác và 30% dự phòng).`,
  };
}

function coolerCheck(selection: Selection, board: Board | undefined): Check | null {
  const cooler = getCatalogPart(selection.cooler);
  if (cooler?.category !== 'cooler') return null;
  const cpu = getPart(selection.cpu);
  if (!board || cpu?.category !== 'cpu') return pendingCheck('C05');
  if (!cooler.sockets.includes(cpu.socket)) {
    return {
      ruleId: 'C05', status: 'conflict', part: cooler, board, observed: cpu.socket, accepted: cooler.sockets,
      message: `${cooler.name} chỉ hỗ trợ ${cooler.sockets.join(' hoặc ')}, không khớp socket ${cpu.socket} của ${cpu.name}.`,
    };
  }
  const tdp = cpu.tdp ?? 65;
  if (tdp > cooler.maxTdp) {
    return {
      ruleId: 'C05', status: 'conflict', part: cooler, board, observed: `${tdp}W`, accepted: [`≤ ${cooler.maxTdp}W`],
      message: `${cooler.name} chỉ tản tối đa ${cooler.maxTdp} W, thấp hơn mức ${tdp} W của ${cpu.name}.`,
    };
  }
  return { ruleId: 'C05', status: 'pass', message: `${cooler.name} phù hợp với ${cpu.name}.` };
}

function caseCheck(selection: Selection, board: Board | undefined): Check | null {
  const pc = getCatalogPart(selection.case);
  if (pc?.category !== 'case') return null;
  if (!board) return pendingCheck('C06');
  if (!pc.formFactors.includes(board.formFactor)) {
    return {
      ruleId: 'C06', status: 'conflict', part: pc, board, observed: board.formFactor, accepted: pc.formFactors,
      message: `${pc.name} chỉ nhận bo mạch ${pc.formFactors.join(' hoặc ')}, không chứa được ${board.name} (${board.formFactor}).`,
    };
  }
  return { ruleId: 'C06', status: 'pass', message: `${pc.name} chứa vừa ${board.name}.` };
}

export function evaluate(selection: Selection): Check[] {
  const board = getPart(selection.board);
  const cpu = getPart(selection.cpu);
  const memory = getPart(selection.memory);
  const storage = getPart(selection.storage);
  const motherboard = board?.category === 'board' ? board : undefined;
  const checks: Check[] = [
    check('C01', motherboard, cpu, cpu?.category === 'cpu' ? cpu.socket : undefined, motherboard ? [motherboard.socket] : undefined),
    check('C02', motherboard, memory, memory?.category === 'memory' ? memory.memoryType : undefined, motherboard?.memory),
    check('C03', motherboard, storage, storage?.category === 'storage' ? storage.storageInterface : undefined, motherboard?.interfaces),
    powerCheck(selection, motherboard),
  ];
  const cooler = coolerCheck(selection, motherboard);
  if (cooler) checks.push(cooler);
  const pc = caseCheck(selection, motherboard);
  if (pc) checks.push(pc);
  return checks;
}

export function canAssemble(selection: Selection) {
  return categories.every((key) => getPart(selection[key])?.category === key)
    && evaluate(selection).every((entry) => entry.status === 'pass');
}

export type Conflict = Extract<Check, { status: 'conflict' }>;
export type TutorMode = 'explain' | 'hint' | 'consequence' | 'board_alt';

const isAccessoryFan = (part: AnyPart) => part.category === 'case' && part.variant === 'fan';

export function suggestions(selection: Selection, conflict: Conflict): AnyPart[] {
  const category = conflict.part.category;
  return allCatalogParts.filter((part) => part.category === category && part.id !== conflict.part.id
    && !isAccessoryFan(part)
    && evaluate({ ...selection, [category]: part.id })
      .some((result) => result.ruleId === conflict.ruleId && result.status === 'pass'));
}

const boardRelatedRules: readonly RuleId[] = ['C01', 'C02', 'C03', 'C06'];

export function boardSuggestions(selection: Selection, conflict: Conflict): Board[] {
  if (!boardRelatedRules.includes(conflict.ruleId)) return [];
  return allCatalogParts
    .filter((part): part is Board =>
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

export function localExplanation(conflict: Conflict, selection: Selection, mode: 'explain' | 'hint', locale: Locale = 'vi') {
  const candidate = suggestions(selection, conflict)[0];
  if (locale === 'en') {
    if (mode === 'hint') {
      return `Look at the ${ruleLabelsEn[conflict.ruleId].toLowerCase()} rule. Find a part with ${conflict.accepted.join(' or ')}.`;
    }
    const fix = candidate ? ` You could try ${candidate.name}, then re-check the build.` : ' Compare against the catalog, then re-check the build.';
    return conflictMessage(conflict, locale) + fix;
  }
  if (mode === 'hint') {
    return `Nhìn vào mục ${ruleLabels[conflict.ruleId].toLocaleLowerCase('vi')}. Hãy tìm linh kiện có thông số ${conflict.accepted.join(' hoặc ')}.`;
  }
  const fix = candidate ? ` Bạn có thể thử ${candidate.name}, rồi kiểm tra lại cấu hình.` : ' Hãy đối chiếu danh mục rồi kiểm tra lại cấu hình.';
  return conflict.message + fix;
}

function detailedExplanationEn(conflict: Conflict, selection: Selection, mode: TutorMode): string {
  const partFixes = suggestions(selection, conflict);
  const boardFixes = boardSuggestions(selection, conflict);
  const accepted = conflict.accepted.join(' or ');
  const label = ruleLabelsEn[conflict.ruleId];

  const boardRule = boardRelatedRules.includes(conflict.ruleId);
  if (mode === 'hint' && !boardRule) {
    return `Hint for ${label} (${conflict.ruleId}): ${conflictMessage(conflict, 'en')} Compare the specifications before choosing a replacement.`;
  }
  if (mode === 'hint') {
    return `Hint for ${label} (${conflict.ruleId}): ${conflict.board.name} only accepts ${accepted}, while ${conflict.part.name} uses ${conflict.observed}. Compare the specifications before installing.`;
  }
  if (mode === 'consequence') {
    switch (conflict.ruleId) {
      case 'C01':
        return `What happens if you force it (${conflict.part.name} into ${conflict.board.name}): the ${conflict.observed} and ${conflict.accepted.join('/')} sockets differ in pin count, key notch position and contact type (LGA pads on the board vs PGA pins under the CPU). Forcing it down can bend or break the socket pins or short the power, and the machine will not POST (the CPU debug LED turns red).`;
      case 'C02':
        return `What happens if you force it (${conflict.part.name} into ${conflict.board.name}): a ${conflict.observed} stick and a ${conflict.accepted.join('/')} slot have different key notch positions and power delivery (PMIC). The stick will not seat; forcing it can break the plastic latch or burn the DIMM contacts.`;
      case 'C03':
        return `What happens with a wrong storage interface (${conflict.part.name} with ${conflict.board.name}): the board only supports ${conflict.accepted.join(' / ')}. A ${conflict.observed} drive with an incompatible protocol (for example M.2 NVMe PCIe in a SATA-only slot, or the reverse) will not be detected by the BIOS when installing an operating system.`;
      case 'C04':
        return `What happens with an undersized PSU (${conflict.part.name}): under CPU and GPU load the voltage rails sag and the over-current protection trips, so the PC shuts down or reboots during games and renders. A cheap unit pushed past its rating can also overheat and fail early.`;
      case 'C05':
        return `What happens with the wrong cooler (${conflict.part.name}): a cooler that does not fit the socket cannot be mounted at all, and one that is too weak lets the CPU hit its thermal limit, so it throttles and loses performance or shuts down to protect itself.`;
      case 'C06':
        return `What happens with the wrong case size (${conflict.part.name} with ${conflict.board.name}): the board does not match the standoff layout, so it cannot be screwed down and may touch the metal tray, risking a short circuit. Rear I/O and expansion slots will not line up either.`;
    }
  }
  if (mode === 'board_alt' && !boardRule) {
    return `Changing the motherboard does not solve this ${label} problem. Replace ${conflict.part.name}${partFixes.length ? ` with ${partFixes.slice(0, 2).map((p) => p.name).join(' or ')}` : ''}.`;
  }
  if (mode === 'board_alt') {
    if (!boardFixes.length) {
      return `No other motherboard in the catalog fits ${conflict.part.name} (${conflict.observed}). Replace ${conflict.part.name} with one that uses ${accepted}.`;
    }
    const list = boardFixes.slice(0, 2).map((b) => `${b.name} (${b.socket}, ${b.memory.join('/')})`).join(' or ');
    return `To keep ${conflict.part.name} (${conflict.observed}), switch the motherboard to ${list}. After changing the board, re-check the other rules (CPU, RAM, storage) so the whole build stays consistent.`;
  }
  const reason =
    conflict.ruleId === 'C01'
      ? `Technical cause: ${conflict.part.name} uses socket ${conflict.observed}, which does not match the physical layout and electrical pinout of the ${conflict.accepted.join('/')} socket on ${conflict.board.name}.`
      : conflict.ruleId === 'C02'
        ? `Technical cause: ${conflict.part.name} is ${conflict.observed} (different key notch and voltage standard), so it does not fit the ${conflict.accepted.join('/')} slots of ${conflict.board.name}.`
        : conflict.ruleId === 'C04'
          ? `Technical cause: the estimate adds CPU power, GPU power and about 150 W for the rest of the system, then 30% headroom, so ${conflict.part.name} (${conflict.observed}) falls short of ${accepted.replace('≥ ', '')}.`
          : conflict.ruleId === 'C05'
            ? (conflict.accepted[0]?.startsWith('≤')
              ? 'Technical cause: the rated heat dissipation of the cooler is lower than the thermal design power of the CPU.'
              : 'Technical cause: each cooler ships with mounting brackets for specific sockets, and this one has none for the CPU socket.')
            : conflict.ruleId === 'C06'
              ? `Technical cause: motherboard form factors (ATX, microATX, Mini-ITX) have different sizes and standoff positions, and ${conflict.part.name} is built for ${accepted} only.`
              : `Technical cause: ${conflict.part.name} uses the ${conflict.observed} interface, while ${conflict.board.name} only supports ${accepted}.`;
  const fixPartText = partFixes.length
    ? ` Option 1 (change the ${categoryInfoTextEn(conflict.part.category)}): use ${partFixes.slice(0, 2).map((p) => p.name).join(' or ')}.`
    : '';
  const fixBoardText = boardFixes.length
    ? ` Option 2 (keep ${conflict.part.name}): change the motherboard to ${boardFixes[0].name}.`
    : '';
  return `${conflictMessage(conflict, 'en')} ${reason}${fixPartText}${fixBoardText}`;
}

function categoryInfoTextEn(category: AnyPart['category']): string {
  switch (category) {
    case 'cpu': return 'CPU';
    case 'board': return 'motherboard';
    case 'memory': return 'RAM stick';
    case 'storage': return 'storage drive';
    case 'psu': return 'power supply';
    case 'cooler': return 'cooler';
    case 'gpu': return 'graphics card';
    case 'case': return 'case';
    case 'cable': return 'cable';
  }
}

export function detailedExplanation(conflict: Conflict, selection: Selection, mode: TutorMode, locale: Locale = 'vi'): string {
  if (locale === 'en') return detailedExplanationEn(conflict, selection, mode);
  const partFixes = suggestions(selection, conflict);
  const boardFixes = boardSuggestions(selection, conflict);

  const boardRule = boardRelatedRules.includes(conflict.ruleId);
  if (mode === 'hint' && !boardRule) {
    return `Gợi ý kiểm tra ${ruleLabels[conflict.ruleId]} (${conflict.ruleId}): ${conflict.message} Hãy đối chiếu thông số kỹ thuật trước khi chọn linh kiện thay thế.`;
  }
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
      case 'C04':
        return `Hậu quả nếu nguồn không đủ công suất (${conflict.part.name}): khi CPU/GPU chạy nặng, điện áp các đường 12V bị sụt và mạch bảo vệ quá dòng ngắt nguồn, máy tự tắt hoặc khởi động lại khi chơi game, render. Nguồn kém bị đẩy quá tải còn nóng, nhanh hỏng.`;
      case 'C05':
        return `Hậu quả nếu chọn sai tản nhiệt (${conflict.part.name}): tản không khớp socket thì không thể lắp; tản yếu hơn mức nhiệt của CPU sẽ khiến CPU chạm ngưỡng nhiệt, tự giảm xung (throttle) làm tụt hiệu năng hoặc tự tắt máy để bảo vệ.`;
      case 'C06':
        return `Hậu quả nếu chọn sai kích thước vỏ (${conflict.part.name} với ${conflict.board.name}): bo mạch không khớp vị trí trụ đồng (standoff) nên không bắt vít được, có thể chạm khay kim loại gây chập, cổng I/O và khe mở rộng cũng không thẳng hàng.`;
    }
  }

  if (mode === 'board_alt' && !boardRule) {
    return `Đổi bo mạch chủ không giải quyết xung đột ${ruleLabels[conflict.ruleId].toLocaleLowerCase('vi')} này. Hãy thay ${conflict.part.name}${partFixes.length ? ` bằng ${partFixes.slice(0, 2).map((p) => p.name).join(' hoặc ')}` : ''}.`;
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
        : conflict.ruleId === 'C04'
          ? `Nguyên nhân kỹ thuật: mức cần thiết được ước tính bằng công suất CPU, GPU và khoảng 150 W cho phần còn lại, cộng 30% dự phòng; ${conflict.part.name} (${conflict.observed}) thấp hơn ${conflict.accepted[0].replace('≥ ', '')}.`
          : conflict.ruleId === 'C05'
            ? (conflict.accepted[0]?.startsWith('≤')
              ? 'Nguyên nhân kỹ thuật: khả năng tản nhiệt định mức của tản thấp hơn công suất nhiệt thiết kế (TDP) của CPU.'
              : 'Nguyên nhân kỹ thuật: mỗi tản đi kèm bộ gá cho những socket nhất định, và tản này không có gá cho socket của CPU.')
            : conflict.ruleId === 'C06'
              ? `Nguyên nhân kỹ thuật: các chuẩn bo mạch (ATX, microATX, Mini-ITX) khác nhau về kích thước và vị trí trụ đồng; ${conflict.part.name} chỉ thiết kế cho ${conflict.accepted.join(' hoặc ')}.`
              : `Nguyên nhân kỹ thuật: ${conflict.part.name} sử dụng giao tiếp ${conflict.observed}, trong khi ${conflict.board.name} chỉ hỗ trợ ${conflict.accepted.join(' hoặc ')}.`;

  const fixPartText = partFixes.length
    ? ` Cách 1 (đổi ${categoryInfoText(conflict.part.category)}): thay bằng ${partFixes.slice(0, 2).map((p) => p.name).join(' hoặc ')}.`
    : '';
  const fixBoardText = boardFixes.length
    ? ` Cách 2 (giữ ${conflict.part.name}): đổi bo mạch chủ sang ${boardFixes[0].name}.`
    : '';

  return `${conflict.message} ${reason}${fixPartText}${fixBoardText}`;
}

function categoryInfoText(category: AnyPart['category']): string {
  switch (category) {
    case 'cpu': return 'CPU';
    case 'board': return 'bo mạch chủ';
    case 'memory': return 'thanh RAM';
    case 'storage': return 'ổ lưu trữ';
    case 'psu': return 'bộ nguồn';
    case 'cooler': return 'tản nhiệt';
    case 'gpu': return 'card đồ họa';
    case 'case': return 'vỏ máy';
    case 'cable': return 'dây cáp';
  }
}

export type PowerAdvisory = {
  status: 'ok' | 'warn';
  message: string;
};

export function evaluatePowerAdvisory(selection: Selection, locale: Locale = 'vi'): PowerAdvisory | null {
  const cpu = getPart(selection.cpu);
  const psu = getPart(selection.psu);
  if (cpu?.category !== 'cpu' || psu?.category !== 'psu') return null;
  const tdp = cpu.tdp ?? 65;
  if (locale === 'en') {
    return tdp >= 120 && psu.watts < 650
      ? {
        status: 'warn',
        message: `${cpu.name} draws a lot of power (${tdp}W base TDP, Turbo peaks can exceed 200W). The ${psu.name} (${psu.watts}W) is tight; choose a 650W–750W supply for stability and headroom if you add a discrete GPU.`,
      }
      : {
        status: 'ok',
        message: `The ${psu.name} (${psu.watts}W) comfortably covers the ${cpu.name} (${tdp}W TDP) in a learning build.`,
      };
  }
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

export function summarizeBuildAi(selection: Selection, locale: Locale = 'vi'): string {
  const checks = evaluate(selection);
  const conflicts = checks.filter((c): c is Conflict => c.status === 'conflict');
  const pending = checks.filter((c) => c.status === 'pending');
  const cpu = getPart(selection.cpu);
  const board = getPart(selection.board);
  const mem = getPart(selection.memory);
  const drive = getPart(selection.storage);
  const psu = getPart(selection.psu);
  const power = evaluatePowerAdvisory(selection, locale);

  if (locale === 'en') {
    if (pending.length) {
      return 'The build does not have all 5 parts yet. Pick a CPU, motherboard, RAM, storage drive and power supply so the AI can run a full analysis.';
    }
    if (conflicts.length) {
      const details = conflicts.map((c) => `[${c.ruleId}] ${detailedExplanation(c, selection, 'explain', locale)}`).join('\n\n');
      return `Found ${conflicts.length} compatibility issue(s) to fix before assembly:\n\n${details}${power?.status === 'warn' ? `\n\nPower note (PSU): ${power.message}` : ''}`;
    }
    return [
      `The build passes ${checks.length}/${checks.length} compatibility rules and is ready for 3D assembly:`,
      `• CPU & motherboard: ${cpu?.name} fully matches ${board?.name} through socket ${cpu?.category === 'cpu' ? cpu.socket : ''}.`,
      `• Memory & storage: ${mem?.name} (${mem?.category === 'memory' ? mem.memoryType : ''}) and ${drive?.name} (${drive?.category === 'storage' ? `${drive.storageInterface} ${drive.format}` : ''}) match the supported slots.`,
      `• Power: ${power?.message ?? `${psu?.name} is ready.`}`,
      '• Practical tip: install the CPU, RAM (DIMMA2 first) and the M.2 drive (if used) on the motherboard before placing it in the case.',
    ].join('\n');
  }

  if (pending.length) {
    return `Cấu hình hiện chưa đủ 5 linh kiện. Hãy chọn đủ CPU, Bo mạch chủ, RAM, Ổ lưu trữ và Bộ nguồn để AI phân tích toàn diện.`;
  }
  if (conflicts.length) {
    const details = conflicts.map((c) => `[${c.ruleId}] ${detailedExplanation(c, selection, 'explain')}`).join('\n\n');
    return `Phát hiện ${conflicts.length} lỗi tương thích cần xử lý trước khi lắp ráp:\n\n${details}${power?.status === 'warn' ? `\n\nLưu ý nguồn (PSU): ${power.message}` : ''}`;
  }
  return [
    `Cấu hình đạt ${checks.length}/${checks.length} quy tắc tương thích phần cứng và sẵn sàng lắp ráp 3D:`,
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
  { id: 'S08', category: 'gpu', title: 'Lắp card đồ họa (GPU)', requires: ['S07'], action: 'Tìm khe PCIe x16 gần CPU nhất, đặt card thẳng vào khe rồi ấn đến khi ngàm khóa kêu tách. Cắm dây nguồn phụ PCIe từ PSU.', note: 'Tháo nắp chắn khe PCIe ở mặt sau vỏ trước, bắt vít giữ card sau khi cắm. Nếu cấu hình chưa chọn card, bước này dùng card mẫu.' },
  { id: 'S09', category: 'case', title: 'Đóng vỏ và kiểm tra cuối', requires: ['S08'], action: 'Đặt nắp hông vào khung vỏ, trượt vào ngàm rồi siết vít phía sau.', note: 'Trước khi đóng, kiểm tra không còn dây vướng quạt, mọi đầu cắm đã khóa lẫy và không còn vít rơi trong vỏ.' },
] as const;

export type StepId = typeof steps[number]['id'];

const stepTextEn: Record<StepId, { action: string; note: string }> = {
  S01: { action: 'Identify the tray and the motherboard standoffs.', note: 'Check where the I/O port cluster sits before fastening the screws.' },
  S02: { action: 'Find the CPU socket, work out the orientation from the markings in the picture and place the CPU in position.', note: 'Follow the manufacturer guide when handling real parts.' },
  S03: { action: 'Find the RAM slot and check the generation of the selected stick. Match the key notch with the slot in the picture.', note: 'Choose the slot position according to the specific board diagram.' },
  S04: { action: 'Point out the cooler mounting area around the CPU and the CPU fan header on the board.', note: 'The cooler goes on after the CPU is installed.' },
  S05: { action: 'Identify the position and interface of the chosen drive. In the sample, SATA and NVMe drives use different connections.', note: 'M.2 is a physical form factor. Check the interface the slot supports separately.' },
  S06: { action: 'Identify the PSU compartment and the motherboard power connectors.', note: 'Place the PSU in the bottom compartment before routing the cables.' },
  S07: { action: 'Plug in the 24-pin ATX_PWR1, the 8-pin CPU_PWR1, the CPU_FAN1 fan cable, the SATA cable (if used) and the JFP1 header.', note: 'Check the plastic latch on every connector before powering on.' },
  S08: { action: 'Find the PCIe x16 slot closest to the CPU, push the card straight into it until the latch clicks. Plug in the PCIe auxiliary power cable from the PSU.', note: 'Remove the PCIe slot cover on the back of the case first and screw the card in afterwards. If the build has no graphics card yet, this step uses a sample card.' },
  S09: { action: 'Fit the side panel onto the case frame, slide it into its tabs and tighten the screws at the back.', note: 'Before closing, check that no cable touches a fan, every connector latch is locked and no screw is left inside the case.' },
};
export const stepText = (id: StepId, locale: Locale = 'vi') => {
  const item = steps.find((step) => step.id === id) ?? steps[0];
  return locale === 'en' ? stepTextEn[id] : { action: item.action, note: item.note };
};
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
  { id: 'power', title: 'Nguồn không đủ công suất', difficulty: 'Nâng cao', prompt: 'CPU i7 và card đồ họa 220 W cần nguồn mạnh hơn. Chọn bộ nguồn thay thế phù hợp.',
    selection: { cpu: 'CPU_I7_13700K', board: 'BOARD_MSI_B660M', memory: 'RAM_D4', storage: 'DRIVE_NVME_2TB', psu: 'PSU_450', gpu: 'GPU_RTX4070S' },
    ruleId: 'C04', mode: 'replace', choices: ['PSU_450', 'PSU_550', 'PSU_750'] },
  { id: 'cooler', title: 'Tản nhiệt sai socket', difficulty: 'Nâng cao', prompt: 'CPU Ryzen dùng socket AM4. Chọn tản nhiệt thay thế hỗ trợ socket này.',
    selection: { cpu: 'CPU_R5_5600', board: 'BOARD_ASUS_B550M', memory: 'RAM_D4', storage: 'DRIVE_NVME', psu: 'PSU_550', cooler: 'COOLER_AIR_STOCK' },
    ruleId: 'C05', mode: 'replace', choices: ['COOLER_AIR_STOCK', 'COOLER_DUAL_TOWER'] },
  { id: 'case', title: 'Vỏ quá nhỏ cho bo mạch', difficulty: 'Nâng cao', prompt: 'Bo mạch microATX không lắp vừa. Linh kiện nào đang tạo ra lỗi kích thước?',
    selection: { cpu: 'CPU_I5_13400', board: 'BOARD_MSI_B660M', memory: 'RAM_D4', storage: 'DRIVE_NVME_2TB', psu: 'PSU_650', case: 'CASE_ITX_MINI' },
    ruleId: 'C06', mode: 'identify', choices: ['CASE_ITX_MINI', 'BOARD_MSI_B660M', 'PSU_650'] },
];

export function grade(scenario: Scenario, partId: string): boolean {
  if (!scenario.choices.includes(partId)) return false;
  const conflict = evaluate(scenario.selection).find((result): result is Conflict =>
    result.ruleId === scenario.ruleId && result.status === 'conflict');
  if (!conflict) return false;
  if (scenario.mode === 'identify') return partId === conflict.part.id;
  const part = getCatalogPart(partId);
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
