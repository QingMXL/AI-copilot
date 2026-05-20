'use client'

import { Fragment, useEffect, type ReactNode } from 'react'

// =====================================================================
// Tokens — match DemoController palette
// =====================================================================

const PURPLE = '#B89EFF'
const PURPLE_DIM = '#9D7CFF'
const BG = '#16172A'
const CARD_BG = '#13142440'
const CODE_BG = '#1B1C30'
const TEXT = '#E8DFFF'
const MID = '#A99BD0'
const DIM = '#6E6189'
const ROSE = '#FFB3D9'
const CREAM = '#FFE5B0'
const GREEN_OK = '#9BE89B'

// =====================================================================
// FlowDiagram · vertical box + arrow flow
// =====================================================================

type FlowAccent = 'input' | 'process' | 'server' | 'llm' | 'output' | 'ui'

const FLOW_ACCENT: Record<FlowAccent, { color: string; label: string }> = {
  input: { color: PURPLE, label: 'INPUT' },
  process: { color: DIM, label: 'TRANSFORM' },
  server: { color: ROSE, label: 'SERVER' },
  llm: { color: CREAM, label: 'LLM' },
  output: { color: PURPLE, label: 'OUTPUT' },
  ui: { color: PURPLE, label: 'UI' },
}

function FlowNode({
  accent,
  title,
  subtitle,
}: {
  accent: FlowAccent
  title: string
  subtitle?: string
}) {
  const c = FLOW_ACCENT[accent]
  return (
    <div
      className="w-full max-w-xl mx-auto px-5 py-3"
      style={{
        border: `1px solid ${c.color}55`,
        background: `${c.color}10`,
      }}
    >
      <div
        className="text-[9px] tracking-[0.2em] mb-1"
        style={{ color: c.color }}
      >
        {c.label}
      </div>
      <div style={{ color: TEXT }} className="text-[14px] font-medium">
        {title}
      </div>
      {subtitle ? (
        <div style={{ color: MID }} className="text-[11px] mt-0.5">
          {subtitle}
        </div>
      ) : null}
    </div>
  )
}

function FlowArrow({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center my-1.5">
      <div style={{ width: 1, height: 14, background: `${PURPLE_DIM}80` }} />
      {label ? (
        <div
          className="px-2 py-0.5 text-[10px] italic"
          style={{ color: MID, background: BG }}
        >
          {label}
        </div>
      ) : null}
      <div style={{ width: 1, height: 14, background: `${PURPLE_DIM}80` }} />
      <div style={{ color: PURPLE_DIM, lineHeight: 0.6 }}>▼</div>
    </div>
  )
}

function FlowDiagram() {
  const nodes: Array<
    | { kind: 'node'; accent: FlowAccent; title: string; subtitle?: string }
    | { kind: 'arrow'; label?: string }
  > = [
    {
      kind: 'node',
      accent: 'input',
      title: 'Inputs',
      subtitle: 'Player · Inventory · Map · Intent',
    },
    { kind: 'arrow', label: 'buildContextPayload()' },
    {
      kind: 'node',
      accent: 'process',
      title: 'LLMContextPayload',
      subtitle: '类型严格 · 预聚合文本(非自由结构)',
    },
    { kind: 'arrow' },
    {
      kind: 'node',
      accent: 'server',
      title: 'Next.js Route Handler',
      subtitle: 'POST /api/recommend   ·   POST /api/cost',
    },
    { kind: 'arrow', label: 'Zod schema · server-side validation' },
    {
      kind: 'node',
      accent: 'llm',
      title: 'OpenAI gpt-4o-mini',
      subtitle: 'Structured Output (strict mode)',
    },
    { kind: 'arrow' },
    {
      kind: 'node',
      accent: 'output',
      title: 'LoadoutRecommendation / CostAnalysis',
      subtitle: 'JSON · 客户端零文本解析',
    },
    { kind: 'arrow' },
    {
      kind: 'node',
      accent: 'ui',
      title: 'TacticalCard · AdjustPanel',
      subtitle: 'React 按 schema 渲染',
    },
  ]

  return (
    <div className="my-5 flex flex-col items-stretch">
      {nodes.map((item, i) =>
        item.kind === 'node' ? (
          <FlowNode
            key={i}
            accent={item.accent}
            title={item.title}
            subtitle={item.subtitle}
          />
        ) : (
          <FlowArrow key={i} label={item.label} />
        ),
      )}
    </div>
  )
}

// =====================================================================
// SchemaTable · type definition as field grid
// =====================================================================

interface SchemaField {
  name: string
  type: string
  note?: string
}

function SchemaTable({
  typeName,
  fields,
}: {
  typeName: string
  fields: SchemaField[]
}) {
  return (
    <div
      className="my-3"
      style={{ border: `1px solid ${PURPLE_DIM}30`, background: CODE_BG }}
    >
      <div
        className="px-4 py-2 flex items-baseline gap-3"
        style={{ borderBottom: `1px solid ${PURPLE_DIM}25` }}
      >
        <span style={{ color: PURPLE }} className="text-[10px] tracking-wider">
          TYPE
        </span>
        <span style={{ color: CREAM }} className="text-[14px]">
          {typeName}
        </span>
      </div>
      <div className="divide-y" style={{ borderColor: `${PURPLE_DIM}15` }}>
        {fields.map((f, i) => (
          <div
            key={i}
            className="grid grid-cols-[150px_1fr_180px] gap-3 px-4 py-1.5 text-[11.5px] items-baseline"
            style={{
              borderBottom:
                i < fields.length - 1 ? `1px solid ${PURPLE_DIM}15` : 'none',
            }}
          >
            <span style={{ color: ROSE }}>{f.name}</span>
            <span style={{ color: TEXT }}>{f.type}</span>
            <span style={{ color: MID }} className="text-[10px]">
              {f.note ?? ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// =====================================================================
// JsonBlock · light syntax highlight for JSON
// =====================================================================

const JSON_TOKEN =
  /("(?:[^"\\]|\\.)*"\s*:)|("(?:[^"\\]|\\.)*")|(-?\d+(?:\.\d+)?)|(\b(?:true|false|null)\b)/g

function highlightJSON(src: string): ReactNode[] {
  const parts: ReactNode[] = []
  let lastIndex = 0
  let m: RegExpExecArray | null
  let n = 0
  while ((m = JSON_TOKEN.exec(src)) !== null) {
    if (m.index > lastIndex) {
      parts.push(
        <span key={`t-${n++}`} style={{ color: MID }}>
          {src.slice(lastIndex, m.index)}
        </span>,
      )
    }
    const [matched, key, str, num] = m
    let color = TEXT
    if (key) color = ROSE
    else if (str) color = CREAM
    else if (num) color = PURPLE
    else color = PURPLE
    parts.push(
      <span key={`s-${n++}`} style={{ color }}>
        {matched}
      </span>,
    )
    lastIndex = m.index + matched.length
  }
  if (lastIndex < src.length) {
    parts.push(
      <span key={`e-${n++}`} style={{ color: MID }}>
        {src.slice(lastIndex)}
      </span>,
    )
  }
  return parts
}

function JsonBlock({ caption, code }: { caption?: string; code: string }) {
  return (
    <div className="my-3">
      {caption ? (
        <div
          className="text-[10px] tracking-wider mb-1.5 px-1"
          style={{ color: MID }}
        >
          {caption}
        </div>
      ) : null}
      <pre
        className="p-3 overflow-x-auto text-[11.5px] leading-relaxed"
        style={{
          background: CODE_BG,
          border: `1px solid ${PURPLE_DIM}25`,
          fontFamily: 'inherit',
        }}
      >
        <code>{highlightJSON(code)}</code>
      </pre>
    </div>
  )
}

// =====================================================================
// RulesDoc · structured prompt content
// =====================================================================

function RulesDoc({ children }: { children: ReactNode }) {
  return (
    <div
      className="my-3 px-4 py-3 space-y-4"
      style={{
        background: CODE_BG,
        border: `1px solid ${PURPLE_DIM}25`,
      }}
    >
      {children}
    </div>
  )
}

function RulesSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div>
      <div
        className="text-[10px] tracking-[0.18em] uppercase mb-2 pb-1"
        style={{ color: PURPLE, borderBottom: `1px dashed ${PURPLE_DIM}30` }}
      >
        # {title}
      </div>
      <div className="text-[11.5px]" style={{ color: TEXT }}>
        {children}
      </div>
    </div>
  )
}

function RulesList({ items }: { items: ReactNode[] }) {
  return (
    <ol className="space-y-1.5">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span
            style={{ color: PURPLE_DIM }}
            className="text-[11px] mt-px shrink-0 w-5 text-right"
          >
            {i + 1}.
          </span>
          <span style={{ color: TEXT }} className="flex-1">
            {item}
          </span>
        </li>
      ))}
    </ol>
  )
}

function FormulaList({
  items,
}: {
  items: Array<{ name: string; formula: string }>
}) {
  return (
    <div className="space-y-1.5">
      {items.map((f, i) => (
        <div
          key={i}
          className="grid grid-cols-[180px_1fr] gap-3 text-[11.5px] items-baseline"
        >
          <span style={{ color: ROSE }}>{f.name}</span>
          <span style={{ color: TEXT }}>
            <span style={{ color: PURPLE_DIM }} className="mr-2">
              =
            </span>
            {f.formula}
          </span>
        </div>
      ))}
    </div>
  )
}

function ExampleCallout({
  good,
  bad,
}: {
  good?: ReactNode
  bad?: ReactNode
}) {
  return (
    <div className="space-y-2 mt-2 text-[11.5px]">
      {good !== undefined ? (
        <div
          className="flex gap-2 px-3 py-2"
          style={{ background: `${GREEN_OK}10`, borderLeft: `2px solid ${GREEN_OK}` }}
        >
          <span style={{ color: GREEN_OK }} className="shrink-0 font-medium">
            ✓ 好
          </span>
          <span style={{ color: TEXT }}>{good}</span>
        </div>
      ) : null}
      {bad !== undefined ? (
        <div
          className="flex gap-2 px-3 py-2"
          style={{ background: `${ROSE}10`, borderLeft: `2px solid ${ROSE}` }}
        >
          <span style={{ color: ROSE }} className="shrink-0 font-medium">
            ✗ 差
          </span>
          <span style={{ color: TEXT }}>{bad}</span>
        </div>
      ) : null}
    </div>
  )
}

function KeyTag({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <span
      className="px-1.5 py-0.5 text-[11px]"
      style={{
        color: color ?? PURPLE,
        background: `${color ?? PURPLE}15`,
        border: `1px solid ${color ?? PURPLE}30`,
        fontFamily: 'inherit',
      }}
    >
      {children}
    </span>
  )
}

// =====================================================================
// Layout pieces
// =====================================================================

function StickyHeader({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="sticky top-0 z-10 flex items-center justify-between px-7 py-3"
      style={{
        background: `${BG}f5`,
        borderBottom: `1px solid ${PURPLE_DIM}33`,
        backdropFilter: 'blur(4px)',
      }}
    >
      <div className="flex items-baseline gap-3">
        <span style={{ color: PURPLE }} className="tracking-wider text-[15px]">
          ◉ HOW IT WORKS
        </span>
        <span style={{ color: DIM }} className="text-[11px] tracking-wider">
          LOADOUT COPILOT · 系统说明
        </span>
      </div>
      <button
        onClick={onClose}
        className="px-2 py-1 hover:text-white"
        style={{ color: MID }}
        title="Close (ESC)"
      >
        ✕
      </button>
    </div>
  )
}

function Divider() {
  return (
    <div
      style={{ borderTop: `1px dashed ${PURPLE_DIM}30` }}
      aria-hidden
    />
  )
}

function Label({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <div
      className="text-[10px] tracking-[0.2em] uppercase mb-2"
      style={{ color: color ?? MID }}
    >
      {children}
    </div>
  )
}

function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2">
          <span style={{ color: PURPLE_DIM }}>·</span>
          <span style={{ color: TEXT }}>{item}</span>
        </li>
      ))}
    </ul>
  )
}

function Block({
  stepNum,
  stepLabel,
  children,
}: {
  stepNum: string
  stepLabel: string
  children: ReactNode
}) {
  return (
    <div
      className="grid grid-cols-[80px_1fr] gap-5 px-4 py-4"
      style={{ border: `1px solid ${PURPLE_DIM}25`, background: CARD_BG }}
    >
      <div>
        <div
          className="text-[24px] mb-1"
          style={{ color: PURPLE, fontFamily: 'inherit' }}
        >
          {stepNum}
        </div>
        <div
          className="text-[10px] tracking-[0.15em] uppercase"
          style={{ color: MID }}
        >
          {stepLabel}
        </div>
      </div>
      <div>{children}</div>
    </div>
  )
}

interface ScenarioProps {
  num: string
  title: string
  subtitle: string
  endpoint: string
  dataBlock: ReactNode
  promptBlock: ReactNode
  resultBlock: ReactNode
  uiBlock: ReactNode
}

function Scenario(props: ScenarioProps) {
  return (
    <section>
      <div className="flex items-baseline gap-3 mb-1">
        <span
          className="text-[26px] font-medium tracking-wider"
          style={{ color: PURPLE }}
        >
          ⓢ {props.num}
        </span>
        <h2 className="text-[20px] tracking-wider" style={{ color: TEXT }}>
          {props.title}
        </h2>
      </div>
      <div className="flex items-baseline gap-3 mb-5">
        <span className="text-[12px]" style={{ color: MID }}>
          {props.subtitle}
        </span>
        <KeyTag color={ROSE}>{props.endpoint}</KeyTag>
      </div>

      <div className="space-y-5">
        <Block stepNum="①" stepLabel="DATA · 收集了什么">
          {props.dataBlock}
        </Block>
        <Block stepNum="②" stepLabel="PROMPT · 关键约束">
          {props.promptBlock}
        </Block>
        <Block stepNum="③" stepLabel="RESULT · LLM 返回">
          {props.resultBlock}
        </Block>
        <Block stepNum="④" stepLabel="UI · 如何展示">
          {props.uiBlock}
        </Block>
      </div>
    </section>
  )
}

function NoteCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div
      className="p-4"
      style={{ border: `1px solid ${PURPLE_DIM}30`, background: CARD_BG }}
    >
      <Label color={PURPLE}>{title}</Label>
      {children}
    </div>
  )
}

// =====================================================================
// Sections
// =====================================================================

function Intro() {
  return (
    <section>
      <h2
        className="text-[20px] mb-3 tracking-wider"
        style={{ color: PURPLE }}
      >
        Overview · 系统全景
      </h2>
      <p className="mb-4" style={{ color: TEXT }}>
        Loadout Copilot 不是一个对话框。它是嵌入战前准备界面的 AI 决策辅助层。
        玩家、装备、地图、意图四块数据由系统侧组装成结构化 payload,送入 LLM
        ,LLM 返回的 JSON 直接驱动 UI 渲染。客户端零文本解析。
      </p>
      <FlowDiagram />
    </section>
  )
}

// ---------- Scenario 1: 理解模糊意图 ----------

function DataBlock1() {
  return (
    <>
      <p className="mb-3" style={{ color: TEXT }}>
        发送时由 <KeyTag>buildContextPayload()</KeyTag> 组装 5 块上下文,
        全部是预聚合后的简短文本,避免让 LLM 阅读巨大 JSON:
      </p>
      <Bullets
        items={[
          <Fragment key="p">
            <KeyTag color={CREAM}>player</KeyTag> · 呼号 / 等级 / 派系 / 命中率 / 进攻倾向 / 历史撤离率 / 风格标签 / <b>近 5 局战绩摘要</b> / credits
          </Fragment>,
          <Fragment key="i">
            <KeyTag color={CREAM}>inventory</KeyTag> · 玩家拥有的全部装备(itemId / type / archetype / keyStats / inStash / tier)
          </Fragment>,
          <Fragment key="s">
            <KeyTag color={CREAM}>shop</KeyTag> · 玩家未拥有但可购买的装备(含价格)
          </Fragment>,
          <Fragment key="m">
            <KeyTag color={CREAM}>targetMap</KeyTag> · 难度 / 能见度 / 敌人密度 / <b>hardRequirements</b> / 已知危险
          </Fragment>,
          <Fragment key="u">
            <KeyTag color={CREAM}>userIntent</KeyTag> · 玩家自由文字输入
          </Fragment>,
        ]}
      />
    </>
  )
}

function PromptBlock1() {
  return (
    <>
      <p className="mb-3" style={{ color: TEXT }}>
        位于 <KeyTag>lib/prompts.ts</KeyTag> 中的 SYSTEM_PROMPT。关键约束:
      </p>
      <RulesDoc>
        <RulesSection title="推理纪律">
          <RulesList
            items={[
              <span key="1">只能推荐 inventory 中存在的装备(用 itemId 引用)</span>,
              <span key="2">
                <b>强制槽位覆盖</b>:loadout 必须包含{' '}
                <KeyTag>primary</KeyTag> · <KeyTag>helmet</KeyTag> ·{' '}
                <KeyTag>armor</KeyTag> · <KeyTag>backpack</KeyTag>
              </span>,
              <span key="3">
                hardRequirements 无法满足 → risks 必加 <KeyTag color={ROSE}>type=&apos;hardBlocker&apos;</KeyTag> severity=&apos;high&apos;
              </span>,
              <span key="4">
                超支检测(必算): ratio = totalValue / credits
                <div className="pl-3 mt-1 text-[11px]" style={{ color: MID }}>
                  &gt; 0.30 → overspend (medium)<br />
                  &gt; 0.70 → severity=&apos;high&apos;
                </div>
              </span>,
              <span key="5">至少 1 个 alternative</span>,
            ]}
          />
        </RulesSection>

        <RulesSection title="估算公式 (estimated 必须遵守)">
          <FormulaList
            items={[
              { name: 'firepower', formula: 'max(主, 主+副×0.3),封顶 100' },
              { name: 'mobility', formula: 'max(0, 100 - 总负重×5)' },
              { name: 'medicalCoverage', formula: '每件医疗 +25,封顶 100' },
              {
                name: 'survivalEstimate',
                formula:
                  "hardBlocker.high → 'low'  /  战力≥70 且无 high risk → 'high'",
              },
            ]}
          />
        </RulesSection>

        <RulesSection title="写作纪律">
          <Bullets
            items={[
              <span key="1">rationale ≤ 80 字,第二人称,口语化</span>,
              <span key="2">
                禁止<KeyTag color={ROSE}>「建议 / 推荐 / 请」</KeyTag>
              </span>,
            ]}
          />
          <ExampleCallout
            good='夜间核心区不是你现在该来的地方。装备凑齐了,但没夜视——8 米外就是黑的,等于贴脸打。'
            bad='你有合适的装备,但缺少夜视设备,可能不适合夜间作战。'
          />
        </RulesSection>
      </RulesDoc>
    </>
  )
}

function ResultBlock1() {
  return (
    <>
      <p className="mb-3" style={{ color: TEXT }}>
        OpenAI Structured Output strict 模式,直接传 Zod schema(
        <KeyTag>lib/schemas.ts</KeyTag>)。客户端零文本解析。
      </p>
      <SchemaTable
        typeName="LoadoutRecommendation"
        fields={[
          { name: 'loadout', type: 'Array<{ slot, itemId, note }>', note: 'required, 1+' },
          { name: 'rationale', type: 'string', note: '≤ 120 字' },
          { name: 'risks', type: 'Array<Risk>', note: '1 - 3 条' },
          { name: 'gaps', type: 'Array<Gap>', note: '0 - 3 条' },
          { name: 'alternatives', type: 'Array<Alternative>', note: '1 - 2 个' },
          {
            name: 'estimated',
            type: 'LoadoutEstimate',
            note: '6 个数值字段',
          },
        ]}
      />
      <JsonBlock
        caption="实测 · Cassia + 核心污染区·黑站"
        code={`{
  "loadout": [
    {"slot": "primary",   "itemId": "e_akm"},
    {"slot": "secondary", "itemId": "e_glock"},
    {"slot": "helmet",    "itemId": "e_helmet_lvl3"},
    {"slot": "armor",     "itemId": "e_armor_lvl4"},
    {"slot": "medical",   "itemId": "e_bandage"},
    {"slot": "utility",   "itemId": "e_flashlight"},
    {"slot": "backpack",  "itemId": "e_backpack_mid"}
  ],
  "rationale": "夜间核心区视野很差,没有夜视仪会很难生存...",
  "risks": [
    {"type": "hardBlocker", "severity": "high",   "description": "无夜视设备,夜间视距 8m"},
    {"type": "overspend",   "severity": "medium", "description": "装备价值占金币 80%+"}
  ],
  "gaps": [
    {"missing": "夜视仪", "suggestion": "购买 GPNVG-18", "costEstimate": 8500}
  ],
  "alternatives": [
    {"label": "低成本版", "tradeoff": "火力 -22% / 机动 +15%"}
  ],
  "estimated": {
    "firepower": 63, "protection": 78, "mobility": 35,
    "medicalCoverage": 25, "totalValue": 7230,
    "survivalEstimate": "low"
  }
}`}
      />
    </>
  )
}

function UiBlock1() {
  return (
    <>
      <p className="mb-3" style={{ color: TEXT }}>
        渲染组件 <KeyTag>components/TacticalCard.tsx</KeyTag>,五区结构:
      </p>
      <Bullets
        items={[
          <span key="1"><b style={{ color: CREAM }}>① 顶部</b> · risk 等级 chip + survival 估算 + 总价值</span>,
          <span key="2"><b style={{ color: CREAM }}>② 中部</b> · 装备小卡 grid(2-4 列响应式)+ 估算属性条(FIRE/PROT/MOB/MED)</span>,
          <span key="3"><b style={{ color: CREAM }}>③ 段落</b> · rationale 文字</span>,
          <span key="4"><b style={{ color: CREAM }}>④ 折叠区</b> · risks / gaps / alternatives</span>,
          <span key="5"><b style={{ color: CREAM }}>⑤ 操作栏</b> · REROLL / ADOPT</span>,
        ]}
      />
    </>
  )
}

// ---------- Scenario 2: 解释代价 ----------

function DataBlock2() {
  return (
    <>
      <p className="mb-3" style={{ color: TEXT }}>
        触发:玩家点击 TacticalCard 中任一装备小卡 → AdjustPanel 弹出 →
        选择替代装备 → 发起 cost 请求。
      </p>
      <p className="mb-3" style={{ color: TEXT }}>
        Payload 由 <KeyTag>buildCostPayload()</KeyTag> 组装,包含 Scenario 1
        的全部上下文,再加两块:
      </p>
      <Bullets
        items={[
          <Fragment key="b">
            <KeyTag color={CREAM}>baselineLoadout</KeyTag> · AI 上一次推荐的完整配装(LLM 需知道&quot;参照系&quot;)
          </Fragment>,
          <Fragment key="s">
            <KeyTag color={CREAM}>swap</KeyTag> · {'{ slot, fromItemId+name+stats, toItemId+name+stats }'}
          </Fragment>,
        ]}
      />
    </>
  )
}

function PromptBlock2() {
  return (
    <>
      <p className="mb-3" style={{ color: TEXT }}>
        独立的轻量 prompt(<KeyTag>lib/cost.ts</KeyTag>):
      </p>
      <RulesDoc>
        <RulesSection title="字段规则">
          <RulesList
            items={[
              <span key="1">
                <KeyTag>verdict</KeyTag> ·{' '}
                <KeyTag color={GREEN_OK}>&apos;go&apos;</KeyTag> /{' '}
                <KeyTag color={CREAM}>&apos;caution&apos;</KeyTag> /{' '}
                <KeyTag color={ROSE}>&apos;no&apos;</KeyTag>
              </span>,
              <span key="2">
                <KeyTag>delta</KeyTag> · 0-100 量纲下的绝对变化值
                <div className="pl-3 mt-1 text-[11px]" style={{ color: MID }}>
                  四个字段:firepower / protection / mobility / medicalCoverage
                  <br />
                  取值范围 -100 到 +100,可以是 0
                </div>
              </span>,
              <span key="3">
                <KeyTag>reasoning</KeyTag> · ≤ 120 字
                <div className="pl-3 mt-1 text-[11px]" style={{ color: MID }}>
                  第一句:明确权衡(必须有正反两面)<br />
                  第二句:在玩家意图下值不值
                </div>
              </span>,
            ]}
          />
        </RulesSection>

        <RulesSection title="范例">
          <p style={{ color: MID }} className="text-[11px] mb-2">
            输入:玩家把 AKM 换成 MP5-K(核心污染区夜间)
          </p>
          <JsonBlock
            code={`{
  "verdict": "caution",
  "delta": { "firepower": -22, "mobility": 15, "protection": 0, "medicalCoverage": 0 },
  "reasoning": "MP5 更轻更敏捷,但 50 火力面对核心区精英不够。偷点位可以,要清 2 区守备就别换。"
}`}
          />
        </RulesSection>
      </RulesDoc>
    </>
  )
}

function ResultBlock2() {
  return (
    <>
      <p className="mb-3" style={{ color: TEXT }}>
        三字段紧凑结构,前端直接根据 verdict + delta 渲染颜色和数字:
      </p>
      <SchemaTable
        typeName="CostAnalysis"
        fields={[
          { name: 'verdict', type: "'go' | 'caution' | 'no'", note: 'enum' },
          {
            name: 'delta',
            type: '{ firepower, protection, mobility, medicalCoverage }',
            note: '4 个数值字段',
          },
          { name: 'reasoning', type: 'string', note: '≤ 160 字' },
        ]}
      />
      <JsonBlock
        caption="实测 · AKM-74 → MP5-K"
        code={`{
  "verdict": "caution",
  "delta": {
    "firepower":       -22,
    "protection":        0,
    "mobility":         20,
    "medicalCoverage":   0
  },
  "reasoning": "MP5 更轻便,能让你更灵活,但火力却不足以快速应对精英敌人。对于新手,灵活性高可以帮助你更好地避开攻击,但火力不强可能让你在面对敌人时捉襟见肘。"
}`}
      />
    </>
  )
}

function UiBlock2() {
  return (
    <>
      <p className="mb-3" style={{ color: TEXT }}>
        组件 <KeyTag>components/AdjustPanel.tsx</KeyTag>,渲染于 TacticalCard 内嵌位置:
      </p>
      <Bullets
        items={[
          <span key="1">点击装备小卡 → 该卡边框变黄,下方弹出 AdjustPanel</span>,
          <span key="2">AdjustPanel 列出同 slot 的其它已拥有装备</span>,
          <span key="3">玩家点替代项 → 发 /api/cost → 等 3-7 秒</span>,
          <span key="4">
            结果区:verdict chip(<b style={{ color: GREEN_OK }}>go</b> /{' '}
            <b style={{ color: CREAM }}>caution</b> /{' '}
            <b style={{ color: ROSE }}>no</b>)+ 4 格 Delta cells(绿正红负)+ reasoning 引文
          </span>,
          <span key="5">底部按钮:TRY OTHER / APPLY SWAP</span>,
        ]}
      />
    </>
  )
}

// ---------- Scenario 3: 情境推理 ----------

function DataBlock3() {
  return (
    <>
      <p className="mb-3" style={{ color: TEXT }}>
        Scenario 3 不是新 endpoint。同样调用{' '}
        <KeyTag>/api/recommend</KeyTag>,Payload 也几乎相同 ——
        <b style={{ color: CREAM }}> 只换 targetMap</b>。
      </p>
      <div className="grid grid-cols-2 gap-3">
        <JsonBlock
          caption="第一次发送(EXTREME · NIGHT)"
          code={`{
  "player": ...,
  "inventory": ...,
  "shop": ...,
  "targetMap": {
    "name": "核心污染区·黑站",
    "difficulty": "extreme",
    "timeOfDay": "night",
    "visibilityMeters": 8,
    "hardRequirements": [
      { "type": "nightVision", ... }
    ]
  },
  "userIntent": "今晚想去刷点钛合金,我比较菜"
}`}
        />
        <JsonBlock
          caption="切地图后(LOW · DAY)"
          code={`{
  "player": ...,
  "inventory": ...,
  "shop": ...,
  "targetMap": {
    "name": "废弃船坞",
    "difficulty": "low",
    "timeOfDay": "day",
    "visibilityMeters": 300,
    "hardRequirements": []
  },
  "userIntent": "白天打,练练手..."
}`}
        />
      </div>
    </>
  )
}

function PromptBlock3() {
  return (
    <>
      <p className="mb-3" style={{ color: TEXT }}>
        Prompt 完全相同(就是 Scenario 1 的 SYSTEM_PROMPT)。差异不在 prompt
        ,在<b style={{ color: CREAM }}>它给 LLM 的推理步骤</b>:
      </p>
      <RulesDoc>
        <RulesSection title="LLM 内部推理顺序">
          <RulesList
            items={[
              <span key="1">判断 targetMap 的硬约束 → 决定是否有 hardBlocker</span>,
              <span key="2">评估 player 战力 vs targetMap 难度 → 打法基调(保守 / 平衡 / 激进)</span>,
              <span key="3">从 inventory 挑符合打法的装备(必覆盖 4 槽位)</span>,
              <span key="4">用估算公式算 firepower / protection / mobility / ...</span>,
              <span key="5">总结 rationale,提取 risks / gaps / alternatives</span>,
            ]}
          />
        </RulesSection>
      </RulesDoc>
      <p className="mt-3" style={{ color: TEXT }}>
        当 targetMap 不同时,step 1 / 2 / 3 / 5 全部走向不同的结果。
        <b style={{ color: ROSE }}> 这是查表 + 模板填充做不到的地方</b>
        ——情境是连续的,模板必须穷举。
      </p>
    </>
  )
}

function ResultBlock3() {
  return (
    <>
      <p className="mb-3" style={{ color: TEXT }}>
        Schema 与 Scenario 1 完全相同。但同一玩家在两张地图上的实测对比:
      </p>
      <div className="grid grid-cols-2 gap-3">
        <ComparisonCard
          accent={ROSE}
          label="核心污染区·黑站(EXTREME · NIGHT)"
          rows={[
            { k: 'risks', v: <span><span style={{ color: ROSE }}>hardBlocker</span> + overspend</span> },
            { k: 'loadout', v: '重火力 + 重护甲 + 应急医疗' },
            { k: 'firepower', v: '63' },
            { k: 'mobility', v: '35' },
            { k: 'medical', v: '25' },
            { k: 'survival', v: <b style={{ color: ROSE }}>low</b> },
            { k: 'alternatives', v: '「白天版」' },
          ]}
        />
        <ComparisonCard
          accent={CREAM}
          label="废弃船坞(LOW · DAY · 300m vis)"
          rows={[
            { k: 'risks', v: '仅 firepower(低优先级)' },
            { k: 'loadout', v: '轻装 + 基础医疗' },
            { k: 'firepower', v: '50' },
            { k: 'mobility', v: '60' },
            { k: 'medical', v: '25' },
            { k: 'survival', v: <b style={{ color: CREAM }}>high</b> },
            { k: 'alternatives', v: '「激进打法」' },
          ]}
        />
      </div>
    </>
  )
}

function ComparisonCard({
  accent,
  label,
  rows,
}: {
  accent: string
  label: string
  rows: Array<{ k: string; v: ReactNode }>
}) {
  return (
    <div
      className="p-3"
      style={{ border: `1px solid ${accent}40`, background: `${accent}08` }}
    >
      <div className="text-[10px] mb-2 tracking-wider" style={{ color: accent }}>
        {label}
      </div>
      <div className="space-y-0.5 text-[11.5px]">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[100px_1fr] gap-2">
            <span style={{ color: MID }}>{r.k}</span>
            <span style={{ color: TEXT }}>{r.v}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function UiBlock3() {
  return (
    <p style={{ color: TEXT }}>
      UI 完全同 Scenario 1 —— 同一 TacticalCard 组件,内容由 LLM 输出驱动。
      玩家在右栏 MAP SELECT 切地图 → 重新输入或保留意图 → SEND。
      视觉上的&quot;截然不同&quot;完全来自 LLM 的输出差异,前端
      <b style={{ color: ROSE }}> 没有任何 if-else 分支判断地图</b>。
    </p>
  )
}

// ---------- Implementation ----------

function ImplementationNotes() {
  return (
    <section>
      <h2
        className="text-[20px] mb-4 tracking-wider"
        style={{ color: PURPLE }}
      >
        Implementation · 技术与边界
      </h2>

      <div className="grid grid-cols-2 gap-4 mb-5">
        <NoteCard title="技术栈">
          <Bullets
            items={[
              <span key="1">Next.js 16 App Router · React 19 · TS · Tailwind 4</span>,
              <span key="2">Vercel AI SDK + OpenAI Structured Output(strict)</span>,
              <span key="3">Zod schema(客户端 + 服务端双校验)</span>,
              <span key="4">TTS · OpenAI tts-1 · 预生成到 public/demo-audio/</span>,
              <span key="5">代理:undici ProxyAgent + instrumentation.ts</span>,
            ]}
          />
        </NoteCard>
        <NoteCard title="安全护栏">
          <Bullets
            items={[
              <span key="1">API key 只在服务端,客户端永不接触</span>,
              <span key="2">AI <b style={{ color: ROSE }}>不</b>自动消耗资源</span>,
              <span key="3">AI <b style={{ color: ROSE }}>不</b>替玩家拍板(Mission Confirmation 拦)</span>,
              <span key="4">AI <b style={{ color: ROSE }}>不</b>演 NPC</span>,
              <span key="5">AI <b style={{ color: ROSE }}>不</b>推荐 inventory 没有的装备</span>,
            ]}
          />
        </NoteCard>
      </div>

      <NoteCard title="成本与延迟(实测)">
        <div className="grid grid-cols-3 gap-3 text-[12px]" style={{ color: TEXT }}>
          <Metric label="/api/recommend" value="~12 s" sub="~$0.0003 / 次" />
          <Metric label="/api/cost" value="~4 s" sub="~$0.0001 / 次" />
          <Metric label="TTS 预生成(16 幕)" value="一次 ~60 s" sub="~$0.06,演示零成本" />
        </div>
      </NoteCard>
    </section>
  )
}

function Metric({
  label,
  value,
  sub,
}: {
  label: string
  value: string
  sub: string
}) {
  return (
    <div className="px-3 py-2" style={{ border: `1px solid ${PURPLE_DIM}20` }}>
      <div style={{ color: MID }} className="text-[10px] tracking-wider mb-1">
        {label}
      </div>
      <div style={{ color: PURPLE }} className="text-[16px]">
        {value}
      </div>
      <div style={{ color: DIM }} className="text-[10px] mt-0.5">
        {sub}
      </div>
    </div>
  )
}

// =====================================================================
// Main · HowItWorks
// =====================================================================

export interface HowItWorksProps {
  open: boolean
  onClose: () => void
}

export function HowItWorks({ open, onClose }: HowItWorksProps) {
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent): void {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  if (!open) return null

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] overflow-y-auto bg-[#0A0E14]/90 backdrop-blur-sm"
      style={{ scrollbarWidth: 'thin' }}
    >
      <div className="min-h-full flex items-start justify-center p-6 py-10">
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-5xl font-mono text-[13px] leading-relaxed"
          style={{
            background: BG,
            border: `1px solid ${PURPLE_DIM}99`,
            boxShadow: `0 0 50px rgba(184,158,255,0.25)`,
            color: TEXT,
          }}
        >
          <StickyHeader onClose={onClose} />

          <div className="px-7 py-6 space-y-10">
            <Intro />
            <Divider />
            <Scenario
              num="01"
              title="理解模糊意图"
              subtitle="玩家说「我比较菜」时,AI 不会反问,会自己耦合上下文"
              endpoint="POST /api/recommend"
              dataBlock={<DataBlock1 />}
              promptBlock={<PromptBlock1 />}
              resultBlock={<ResultBlock1 />}
              uiBlock={<UiBlock1 />}
            />
            <Divider />
            <Scenario
              num="02"
              title="解释代价"
              subtitle="玩家点击装备替换时,AI 给数值 + 在此打法下值不值"
              endpoint="POST /api/cost"
              dataBlock={<DataBlock2 />}
              promptBlock={<PromptBlock2 />}
              resultBlock={<ResultBlock2 />}
              uiBlock={<UiBlock2 />}
            />
            <Divider />
            <Scenario
              num="03"
              title="情境推理"
              subtitle="同一玩家,只换地图,推荐方案完全不同(查表做不到)"
              endpoint="复用 POST /api/recommend"
              dataBlock={<DataBlock3 />}
              promptBlock={<PromptBlock3 />}
              resultBlock={<ResultBlock3 />}
              uiBlock={<UiBlock3 />}
            />
            <Divider />
            <ImplementationNotes />
          </div>
        </div>
      </div>
    </div>
  )
}
