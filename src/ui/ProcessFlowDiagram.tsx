import { Pressable, View } from 'react-native';
import Svg, { Line, Polygon } from 'react-native-svg';
import { assemblyProcessSteps } from '../domain/theory';
import type { ProcessPhase, ProcessStepNode } from '../domain/theory';
import { Chip, Txt, styles, useColors } from './kit';

const phaseOrder: { phase: ProcessPhase; title: string }[] = [
  { phase: 'prepare', title: 'Giai đoạn 1 · Chuẩn bị & Tương thích' },
  { phase: 'bench', title: 'Giai đoạn 2 · Lắp lên bo mạch (ngoài vỏ)' },
  { phase: 'chassis', title: 'Giai đoạn 3 · Chuẩn bị vỏ, nguồn & đặt main' },
  { phase: 'wiring', title: 'Giai đoạn 4 · Đấu dây, đóng nắp & kiểm tra POST' },
];

const phaseGroups = phaseOrder.map((entry) => ({
  ...entry,
  steps: assemblyProcessSteps.filter((step) => step.phase === entry.phase),
}));

function DownArrow({ color }: { color: string }) {
  return (
    <View style={{ alignItems: 'center', height: 22, justifyContent: 'center' }}>
      <Svg width={24} height={22} viewBox="0 0 24 22">
        <Line x1={12} y1={1} x2={12} y2={15} stroke={color} strokeWidth={2.2} />
        <Polygon points="6,13 18,13 12,21" fill={color} />
      </Svg>
    </View>
  );
}

function RightArrow({ color }: { color: string }) {
  return (
    <View style={{ width: 22, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={22} height={18} viewBox="0 0 22 18">
        <Line x1={1} y1={9} x2={14} y2={9} stroke={color} strokeWidth={2.2} />
        <Polygon points="12,3 21,9 12,15" fill={color} />
      </Svg>
    </View>
  );
}

export function ProcessFlowDiagram({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect(step: ProcessStepNode): void;
}) {
  const c = useColors();

  return (
    <View style={{ gap: 2 }}>
      {phaseGroups.map((group, groupIdx) => {
        return (
          <View key={group.phase}>
            <View
              style={{
                backgroundColor: c.soft,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: c.line,
                padding: 10,
                gap: 8,
              }}
            >
              <Chip tone="green">{group.title}</Chip>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
                {group.steps.map((node, nodeIdx) => {
                  const active = selectedId === node.id;
                  return (
                    <View
                      key={node.id}
                      style={{
                        flexGrow: 1,
                        flexBasis: group.steps.length === 3 ? '28%' : '42%',
                        flexDirection: 'row',
                        alignItems: 'center',
                      }}
                    >
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Bước ${node.stepNumber}: ${node.short}`}
                        accessibilityState={{ selected: active }}
                        onPress={() => onSelect(node)}
                        style={({ pressed }) => ({
                          flex: 1,
                          minHeight: 54,
                          paddingHorizontal: 10,
                          paddingVertical: 8,
                          borderRadius: 11,
                          borderWidth: 1.5,
                          borderColor: active ? c.primary : c.line,
                          backgroundColor: active ? c.primary : c.surface,
                          justifyContent: 'center',
                          gap: 2,
                          opacity: pressed ? 0.74 : 1,
                        })}
                      >
                        <Txt
                          kind="small"
                          color={active ? c.accent : c.primary}
                          style={{ fontWeight: '800', fontSize: 11 }}
                        >
                          BƯỚC {node.stepNumber}
                        </Txt>
                        <Txt
                          kind="small"
                          color={active ? c.primaryText : c.ink}
                          style={{ fontWeight: '700' }}
                        >
                          {node.short}
                        </Txt>
                      </Pressable>
                      {nodeIdx < group.steps.length - 1 && <RightArrow color={c.primary} />}
                    </View>
                  );
                })}
              </View>
            </View>
            {groupIdx < phaseGroups.length - 1 && <DownArrow color={c.primary} />}
          </View>
        );
      })}
    </View>
  );
}
