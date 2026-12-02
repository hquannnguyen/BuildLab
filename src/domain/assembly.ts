import { catalogCategoryInfo, catalogSpecs, getCatalogPart, getPart } from './catalog.ts';
import type { AnyPart, Selection } from './catalog.ts';
import { canAssemble, complete, stepById, steps, unmet } from './learning.ts';
import type { Build, StepId } from './learning.ts';

export const slots = {
  tray: { label: 'Khay bo mạch', short: 'Khay main', use: 'Khay có các chân đỡ để bắt bo mạch vào vỏ.' },
  socket: { label: 'Socket CPU', short: 'CPU', use: 'Socket vuông là nơi đặt CPU.' },
  dimm: { label: 'Khe DIMM A2', short: 'DIMM A2', use: 'Khe DIMM A2 là vị trí RAM của bo mạch mẫu.' },
  cooler: { label: 'Cụm gá tản CPU', short: 'Gá tản', use: 'Cụm gá quanh socket dùng để cố định tản nhiệt.' },
  nvme: { label: 'Khe M.2 trên bo mạch', short: 'M.2', use: 'Khe M.2 này nhận ổ NVMe của cấu hình mẫu.' },
  sata: { label: 'Khay SSD 2,5 inch', short: 'Khay SSD', use: 'Khay này giữ ổ SATA 2,5 inch. Ổ dùng cáp dữ liệu và cáp nguồn riêng.' },
  power: { label: 'Khoang bộ nguồn', short: 'Khoang PSU', use: 'Đây là khoang dưới của vỏ dành cho bộ nguồn.' },
  cables: { label: 'Bó dây nguồn & tín hiệu', short: 'Đi dây', use: 'Cắm bó dây 24-pin ATX, 8-pin CPU_PWR1, quạt CPU_FAN1, SATA và JFP1.' },
} as const;
export type SlotId = keyof typeof slots;
export type AssetId = 'board' | 'cpu' | 'ram' | 'cooler' | 'nvme' | 'sata' | 'psu' | 'cables';
export type SceneFocus = 'case' | 'board';
type Lesson = { asset: AssetId; target: SlotId; focus: SceneFocus; name: string; caption: string; hint: string; manual: 'intel' | 'amd' | 'msi' | 'corsair' };

export function assemblyLesson(id: StepId, selection: Selection): Lesson {
  const part = getPart(selection[stepById(id)?.category ?? 'board'])?.name;
  const processor = getPart(selection.cpu);
  const cpuGuide = processor?.category === 'cpu' && processor.socket === 'AM4' ? 'amd' : 'intel';
  switch (id) {
    case 'S01': return { asset: 'board', target: 'tray', focus: 'case', name: part ?? 'Bo mạch chủ',
      caption: 'Đặt bo mạch vào khay trong vỏ. Cụm cổng I/O hướng về phía sau vỏ.',
      hint: 'Tìm mặt khay phẳng có các chân đỡ. Căn lỗ bắt vít của bo mạch với chân đỡ.',
      manual: 'corsair' };
    case 'S02': return { asset: 'cpu', target: 'socket', focus: 'board', name: part ?? 'CPU',
      caption: 'Tìm socket trên bo mạch và đặt CPU đúng chiều.',
      hint: 'Tìm khung vuông gần giữa. Khi lắp thật, căn dấu tam giác và rãnh định vị theo sách hướng dẫn socket.',
      manual: cpuGuide };
    case 'S03': return { asset: 'ram', target: 'dimm', focus: 'board', name: part ?? 'RAM',
      caption: 'Đặt thanh RAM vào khe dành cho một thanh trên bo mạch mẫu.',
      hint: 'Tìm dãy khe dài cạnh socket. Chọn khe DIMM A2 trong mô hình và đối chiếu rãnh định vị.',
      manual: 'msi' };
    case 'S04': return { asset: 'cooler', target: 'cooler', focus: 'board', name: 'Tản nhiệt khí CPU',
      caption: 'Đặt tản nhiệt lên CPU đã lắp và xác định cụm lỗ gá quanh socket.',
      hint: 'Tìm vòng gá bao quanh CPU. Dây quạt kết nối với đầu CPU_FAN theo sơ đồ bo mạch.',
      manual: cpuGuide };
    case 'S05': {
      const disk = getPart(selection.storage);
      const sata = disk?.category === 'storage' && disk.storageInterface === 'SATA';
      return sata
        ? { asset: 'sata', target: 'sata', focus: 'case', name: part ?? 'Ổ SATA 2,5 inch',
          caption: 'Gắn ổ SATA 2,5 inch vào khay riêng trong vỏ. Khi lắp thật cần cả cáp dữ liệu và cáp nguồn.',
          hint: 'Tìm khay ổ dạng chữ nhật trên vỏ, cạnh khay bo mạch. Khe M.2 dành cho ổ dạng khác.',
          manual: 'corsair' }
        : { asset: 'nvme', target: 'nvme', focus: 'board', name: part ?? 'Ổ NVMe M.2',
          caption: 'Đưa ổ NVMe vào khe M.2 trên bo mạch. Khi lắp thật, đối chiếu chốt hoặc ốc giữ theo sơ đồ.',
          hint: 'Tìm khe M.2 thấp trên bo mạch, nằm giữa vùng CPU và các khe mở rộng.',
          manual: 'msi' };
    }
    case 'S06': return { asset: 'psu', target: 'power', focus: 'case', name: part ?? 'Bộ nguồn',
      caption: 'Đặt bộ nguồn vào khoang phía dưới vỏ. Sau đó tiến hành đi dây cấp nguồn.',
      hint: 'Tìm khoang chữ nhật rộng dưới khay bo mạch. Xác định hướng quạt theo thiết kế thông gió của vỏ.',
      manual: 'corsair' };
    case 'S07': return { asset: 'cables', target: 'cables', focus: 'case', name: 'Bộ dây nguồn & tín hiệu',
      caption: 'Đi bó dây 24-pin ATX_PWR1, 8-pin CPU_PWR1, dây quạt CPU_FAN1, cáp SATA và cụm công tắc JFP1/USB 3.0.',
      hint: 'Tìm vị trí đầu cắm ATX_PWR1 bên cạnh phải bo mạch chủ, nơi bó dây từ khoang PSU vòng lên.',
      manual: 'msi' };
  }
}

export function availableTargets(lesson: Lesson): SlotId[] {
  if (lesson.target === 'sata') return ['tray', 'nvme', 'sata', 'power'];
  if (lesson.focus === 'case') return ['tray', 'sata', 'power', 'cables'];
  return [lesson.target === 'cooler' ? 'cooler' : 'socket', 'dimm', 'nvme'];
}

export function place(build: Build, step: StepId, target: SlotId) {
  const item = stepById(step);
  if (!item || !canAssemble(build.selection)) {
    return { ok: false as const, reason: 'locked' as const, message: 'Kiểm tra và sửa cấu hình trước khi lắp.' };
  }
  if (unmet(item, build.completed).length || build.completed.includes(step)) {
    return { ok: false as const, reason: 'locked' as const, message: 'Bước này đang khóa hoặc đã hoàn thành.' };
  }
  const lesson = assemblyLesson(step, build.selection);
  if (target !== lesson.target) {
    return { ok: false as const, reason: 'wrong' as const, message: `${slots[target].use} ${lesson.hint}` };
  }
  return { ok: true as const, build: complete(build, step), message: `Đã lắp ${lesson.name} vào đúng vị trí.` };
}

export type DeskPartInfo = {
  asset: AssetId;
  stepId: StepId;
  stepTitle: string;
  targetLabel: string;
  name: string;
  categoryLabel: string;
  summary: string;
  specs: { label: string; value: string }[];
  part?: AnyPart;
};

const assetStepMap: Record<AssetId, StepId> = {
  board: 'S01',
  cpu: 'S02',
  ram: 'S03',
  cooler: 'S04',
  nvme: 'S05',
  sata: 'S05',
  psu: 'S06',
  cables: 'S07',
};

export function inspectDeskPart(asset: AssetId, selection: Selection): DeskPartInfo {
  const stepId = assetStepMap[asset];
  const stepItem = stepById(stepId) ?? steps[0];
  const lesson = assemblyLesson(stepId, selection);
  let resolved: AnyPart | undefined;
  switch (asset) {
    case 'board': resolved = getPart(selection.board); break;
    case 'cpu': resolved = getPart(selection.cpu); break;
    case 'ram': resolved = getPart(selection.memory); break;
    case 'nvme':
    case 'sata': resolved = getPart(selection.storage); break;
    case 'psu': resolved = getPart(selection.psu); break;
    case 'cooler': resolved = getCatalogPart('COOLER_AIR_STOCK'); break;
    case 'cables': resolved = getCatalogPart('CABLE_ATX_24'); break;
  }
  return {
    asset,
    stepId,
    stepTitle: stepItem.title,
    targetLabel: slots[lesson.target].label,
    name: resolved?.name ?? lesson.name,
    categoryLabel: resolved ? catalogCategoryInfo[resolved.category].label : 'Linh kiện lắp ráp',
    summary: resolved?.summary ?? lesson.caption,
    specs: resolved ? catalogSpecs(resolved) : [],
    part: resolved,
  };
}

export function tryDropAsset(
  build: Build,
  currentStep: StepId,
  draggedAsset: AssetId,
  target: SlotId | null,
) {
  const lesson = assemblyLesson(currentStep, build.selection);
  const info = inspectDeskPart(draggedAsset, build.selection);
  if (draggedAsset !== lesson.asset) {
    return {
      ok: false as const,
      reason: 'wrong_part' as const,
      message: `Bước hiện tại (${stepById(currentStep)?.title ?? currentStep}) cần lắp ${lesson.name}. Bạn đang kéo "${info.name}" — linh kiện này thuộc bước "${info.stepTitle}".`,
    };
  }
  if (!target) {
    return {
      ok: false as const,
      reason: 'missed' as const,
      message: `Chưa thả trúng ô vị trí lắp. Hãy kéo ${lesson.name} vào đúng vị trí "${slots[lesson.target].label}".`,
    };
  }
  return place(build, currentStep, target);
}
