import { catalogCategoryInfo, catalogSpecs, getCatalogPart, getPart } from './catalog.ts';
import type { AnyPart, Selection } from './catalog.ts';
import { canAssemble, complete, stepById, steps, unmet } from './learning.ts';
import type { Build, Locale, StepId } from './learning.ts';
import { stepTitle } from './i18n.ts';

export const slots = {
  tray: { label: 'Khay bo mạch', short: 'Khay main', use: 'Khay có các chân đỡ để bắt bo mạch vào vỏ.' },
  socket: { label: 'Socket CPU', short: 'CPU', use: 'Socket vuông là nơi đặt CPU.' },
  dimm: { label: 'Khe DIMM A2', short: 'DIMM A2', use: 'Khe DIMM A2 là vị trí RAM của bo mạch mẫu.' },
  cooler: { label: 'Cụm gá tản CPU', short: 'Gá tản', use: 'Cụm gá quanh socket dùng để cố định tản nhiệt.' },
  nvme: { label: 'Khe M.2 trên bo mạch', short: 'M.2', use: 'Khe M.2 này nhận ổ NVMe của cấu hình mẫu.' },
  sata: { label: 'Khay SSD 2,5 inch', short: 'Khay SSD', use: 'Khay này giữ ổ SATA 2,5 inch. Ổ dùng cáp dữ liệu và cáp nguồn riêng.' },
  power: { label: 'Khoang bộ nguồn', short: 'Khoang PSU', use: 'Đây là khoang dưới của vỏ dành cho bộ nguồn.' },
  cables: { label: 'Bó dây nguồn & tín hiệu', short: 'Đi dây', use: 'Cắm bó dây 24-pin ATX, 8-pin CPU_PWR1, quạt CPU_FAN1, SATA và JFP1.' },
  pcie: { label: 'Khe PCIe x16', short: 'PCIe x16', use: 'Khe PCIe x16 dài, bọc thép, gần CPU nhất là nơi cắm card đồ họa.' },
  panel: { label: 'Nắp hông vỏ', short: 'Nắp hông', use: 'Nắp hông là tấm che kính hoặc kim loại ở mặt bên của vỏ, đóng lại sau khi lắp xong.' },
} as const;
export type SlotId = keyof typeof slots;

const slotsEn: Record<SlotId, { label: string; short: string; use: string }> = {
  tray: { label: 'Motherboard tray', short: 'Board tray', use: 'The tray has standoffs for fixing the motherboard to the case.' },
  socket: { label: 'CPU socket', short: 'CPU', use: 'The square socket is where the CPU sits.' },
  dimm: { label: 'DIMM A2 slot', short: 'DIMM A2', use: 'DIMM A2 is the RAM position on the sample board.' },
  cooler: { label: 'CPU cooler bracket', short: 'Cooler', use: 'The bracket around the socket holds the CPU cooler in place.' },
  nvme: { label: 'M.2 slot on the board', short: 'M.2', use: 'This M.2 slot accepts the NVMe drive of the sample build.' },
  sata: { label: '2.5-inch SSD bay', short: 'SSD bay', use: 'This bay holds a 2.5-inch SATA drive. The drive needs its own data and power cables.' },
  power: { label: 'PSU compartment', short: 'PSU bay', use: 'This is the lower compartment of the case reserved for the power supply.' },
  cables: { label: 'Power & signal cables', short: 'Cabling', use: 'Plug in the 24-pin ATX, 8-pin CPU_PWR1, CPU_FAN1, SATA and JFP1 cables.' },
  pcie: { label: 'PCIe x16 slot', short: 'PCIe x16', use: 'The long reinforced PCIe x16 slot closest to the CPU is where the graphics card goes.' },
  panel: { label: 'Side panel', short: 'Side panel', use: 'The side panel is the glass or metal cover on the side of the case, closed once the build is complete.' },
};
export const slotText = (id: SlotId, locale: Locale = 'vi') => (locale === 'en' ? slotsEn : slots)[id];
export type AssetId = 'board' | 'cpu' | 'ram' | 'cooler' | 'nvme' | 'sata' | 'psu' | 'cables' | 'gpu' | 'panel';
export type SceneFocus = 'case' | 'board';
type Lesson = { asset: AssetId; target: SlotId; focus: SceneFocus; name: string; caption: string; hint: string; manual: 'intel' | 'amd' | 'msi' | 'corsair' };

export function assemblyLesson(id: StepId, selection: Selection, locale: Locale = 'vi'): Lesson {
  if (locale === 'en') return assemblyLessonEn(id, selection);
  const part = getPart(selection[stepById(id)?.category ?? 'board'])?.name;
  const processor = getPart(selection.cpu);
  const cpuGuide = processor?.category === 'cpu' && (processor.socket === 'AM4' || processor.socket === 'AM5') ? 'amd' : 'intel';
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
    case 'S08': return { asset: 'gpu', target: 'pcie', focus: 'board', name: getCatalogPart(selection.gpu)?.name ?? 'Card đồ họa',
      caption: 'Đặt card đồ họa thẳng vào khe PCIe x16 gần CPU nhất, rồi cắm dây nguồn phụ PCIe từ bộ nguồn.',
      hint: 'Tìm khe dài nhất, bọc thép, nằm dưới cùng bo mạch. Khe M.2 và khe RAM ngắn hơn nên không nhận card.',
      manual: 'msi' };
    case 'S09': return { asset: 'panel', target: 'panel', focus: 'case', name: 'Nắp hông vỏ',
      caption: 'Đặt nắp hông vào khung vỏ rồi siết vít phía sau. Khi nắp đóng, máy đã lắp xong.',
      hint: 'Tìm mặt hông của vỏ, phía đối diện khay bo mạch. Khay bo mạch, khoang PSU và bó dây nằm bên trong nên không phải chỗ đặt nắp.',
      manual: 'corsair' };
  }
}

function assemblyLessonEn(id: StepId, selection: Selection): Lesson {
  const part = getPart(selection[stepById(id)?.category ?? 'board'])?.name;
  const processor = getPart(selection.cpu);
  const cpuGuide = processor?.category === 'cpu' && (processor.socket === 'AM4' || processor.socket === 'AM5') ? 'amd' : 'intel';
  switch (id) {
    case 'S01': return { asset: 'board', target: 'tray', focus: 'case', name: part ?? 'Motherboard',
      caption: 'Place the motherboard on the tray inside the case. The I/O ports face the back of the case.',
      hint: 'Find the flat tray with standoffs. Line up the board screw holes with the standoffs.',
      manual: 'corsair' };
    case 'S02': return { asset: 'cpu', target: 'socket', focus: 'board', name: part ?? 'CPU',
      caption: 'Find the socket on the board and place the CPU in the correct orientation.',
      hint: 'Look for the square frame near the middle. On real hardware, align the triangle mark and the notches as shown in the socket guide.',
      manual: cpuGuide };
    case 'S03': return { asset: 'ram', target: 'dimm', focus: 'board', name: part ?? 'RAM',
      caption: 'Place the RAM stick in the single-stick slot of the sample board.',
      hint: 'Look for the long row of slots next to the socket. Pick DIMM A2 in the model and match the key notch.',
      manual: 'msi' };
    case 'S04': return { asset: 'cooler', target: 'cooler', focus: 'board', name: 'CPU air cooler',
      caption: 'Place the cooler on the installed CPU and locate the mounting holes around the socket.',
      hint: 'Look for the bracket ring around the CPU. The fan cable plugs into the CPU_FAN header as shown on the board diagram.',
      manual: cpuGuide };
    case 'S05': {
      const disk = getPart(selection.storage);
      const sata = disk?.category === 'storage' && disk.storageInterface === 'SATA';
      return sata
        ? { asset: 'sata', target: 'sata', focus: 'case', name: part ?? '2.5-inch SATA drive',
          caption: 'Mount the 2.5-inch SATA drive in its own bay in the case. On real hardware it needs both a data cable and a power cable.',
          hint: 'Look for the rectangular drive bay next to the motherboard tray. The M.2 slot is for a different drive type.',
          manual: 'corsair' }
        : { asset: 'nvme', target: 'nvme', focus: 'board', name: part ?? 'M.2 NVMe drive',
          caption: 'Slide the NVMe drive into the M.2 slot on the board. On real hardware, check the retaining latch or screw against the diagram.',
          hint: 'Look for the lower M.2 slot on the board, between the CPU area and the expansion slots.',
          manual: 'msi' };
    }
    case 'S06': return { asset: 'psu', target: 'power', focus: 'case', name: part ?? 'Power supply',
      caption: 'Place the power supply in the compartment at the bottom of the case. Cable routing comes next.',
      hint: 'Look for the wide rectangular bay under the motherboard tray. Pick the fan direction according to the case airflow design.',
      manual: 'corsair' };
    case 'S07': return { asset: 'cables', target: 'cables', focus: 'case', name: 'Power & signal cables',
      caption: 'Route the 24-pin ATX_PWR1, the 8-pin CPU_PWR1, the CPU_FAN1 fan cable, the SATA cable and the JFP1/USB 3.0 front-panel cables.',
      hint: 'Look for the ATX_PWR1 header on the right side of the motherboard, where the cable bundle from the PSU bay loops up.',
      manual: 'msi' };
    case 'S08': return { asset: 'gpu', target: 'pcie', focus: 'board', name: getCatalogPart(selection.gpu)?.name ?? 'Graphics card',
      caption: 'Seat the graphics card straight into the PCIe x16 slot closest to the CPU, then plug in the PCIe auxiliary power cable from the PSU.',
      hint: 'Look for the longest reinforced slot at the bottom of the board. The M.2 slot and the RAM slots are shorter and do not take a graphics card.',
      manual: 'msi' };
    case 'S09': return { asset: 'panel', target: 'panel', focus: 'case', name: 'Side panel',
      caption: 'Fit the side panel onto the case frame and tighten the screws at the back. With the panel closed, the build is complete.',
      hint: 'Look for the side of the case opposite the motherboard tray. The tray, the PSU bay and the cable bundle are inside the case, not where the panel goes.',
      manual: 'corsair' };
  }
}

export function availableTargets(lesson: Lesson): SlotId[] {
  if (lesson.target === 'sata') return ['tray', 'nvme', 'sata', 'power'];
  if (lesson.target === 'pcie') return ['pcie', 'socket', 'dimm', 'nvme'];
  if (lesson.target === 'panel') return ['tray', 'power', 'cables', 'panel'];
  if (lesson.focus === 'case') return ['tray', 'sata', 'power', 'cables'];
  return [lesson.target === 'cooler' ? 'cooler' : 'socket', 'dimm', 'nvme'];
}

export function place(build: Build, step: StepId, target: SlotId, locale: Locale = 'vi') {
  const en = locale === 'en';
  const item = stepById(step);
  if (!item || !canAssemble(build.selection)) {
    return { ok: false as const, reason: 'locked' as const, message: en ? 'Check and fix the build before assembling.' : 'Kiểm tra và sửa cấu hình trước khi lắp.' };
  }
  if (unmet(item, build.completed).length || build.completed.includes(step)) {
    return { ok: false as const, reason: 'locked' as const, message: en ? 'This step is locked or already completed.' : 'Bước này đang khóa hoặc đã hoàn thành.' };
  }
  const lesson = assemblyLesson(step, build.selection, locale);
  if (target !== lesson.target) {
    return { ok: false as const, reason: 'wrong' as const, message: `${slotText(target, locale).use} ${lesson.hint}` };
  }
  return { ok: true as const, build: complete(build, step), message: en ? `Installed ${lesson.name} in the correct position.` : `Đã lắp ${lesson.name} vào đúng vị trí.` };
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
  gpu: 'S08',
  panel: 'S09',
};

export function inspectDeskPart(asset: AssetId, selection: Selection, locale: Locale = 'vi'): DeskPartInfo {
  const stepId = assetStepMap[asset];
  const stepItem = stepById(stepId) ?? steps[0];
  const lesson = assemblyLesson(stepId, selection, locale);
  let resolved: AnyPart | undefined;
  switch (asset) {
    case 'board': resolved = getPart(selection.board); break;
    case 'cpu': resolved = getPart(selection.cpu); break;
    case 'ram': resolved = getPart(selection.memory); break;
    case 'nvme':
    case 'sata': resolved = getPart(selection.storage); break;
    case 'psu': resolved = getPart(selection.psu); break;
    case 'cooler': {
      const cpu = getPart(selection.cpu);
      const stockFits = cpu?.category !== 'cpu' || cpu.socket === 'LGA1700';
      resolved = getCatalogPart(selection.cooler) ?? getCatalogPart(stockFits ? 'COOLER_AIR_STOCK' : 'COOLER_DUAL_TOWER');
      break;
    }
    case 'cables': resolved = getCatalogPart('CABLE_ATX_24'); break;
    case 'gpu': resolved = getCatalogPart(selection.gpu) ?? getCatalogPart('GPU_RTX4060'); break;
    case 'panel': resolved = getCatalogPart(selection.case) ?? getCatalogPart('CASE_AIRFLOW'); break;
  }
  return {
    asset,
    stepId,
    stepTitle: stepTitle(locale, stepId),
    targetLabel: slotText(lesson.target, locale).label,
    name: resolved?.name ?? lesson.name,
    categoryLabel: resolved ? catalogCategoryInfo[resolved.category].label : locale === 'en' ? 'Assembly part' : 'Linh kiện lắp ráp',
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
  locale: Locale = 'vi',
) {
  const en = locale === 'en';
  const lesson = assemblyLesson(currentStep, build.selection, locale);
  const info = inspectDeskPart(draggedAsset, build.selection, locale);
  if (draggedAsset !== lesson.asset) {
    return {
      ok: false as const,
      reason: 'wrong_part' as const,
      message: en
        ? `The current step (${stepTitle(locale, currentStep)}) needs ${lesson.name}. You are dragging "${info.name}", which belongs to the step "${info.stepTitle}".`
        : `Bước hiện tại (${stepTitle(locale, currentStep)}) cần lắp ${lesson.name}. Bạn đang kéo "${info.name}" — linh kiện này thuộc bước "${info.stepTitle}".`,
    };
  }
  if (!target) {
    return {
      ok: false as const,
      reason: 'missed' as const,
      message: en
        ? `You missed the drop zone. Drag ${lesson.name} to the correct position: "${slotText(lesson.target, locale).label}".`
        : `Chưa thả trúng ô vị trí lắp. Hãy kéo ${lesson.name} vào đúng vị trí "${slotText(lesson.target, locale).label}".`,
    };
  }
  return place(build, currentStep, target, locale);
}
