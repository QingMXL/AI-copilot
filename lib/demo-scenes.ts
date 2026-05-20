// Auto-demo script · 中文旁白 + 同步动作
// Played by components/DemoController.tsx

export type DemoZone =
  | 'player'
  | 'inventory'
  | 'briefing'
  | 'card'
  | 'adjust'
  | 'modal'

export type DemoAction =
  | { type: 'none' }
  | { type: 'select-map'; mapId: string }
  | { type: 'type-intent'; text: string }
  | { type: 'send' }
  | { type: 'click-chip'; slot: string }
  | { type: 'pick-alternative'; itemId: string }
  | { type: 'cancel-adjust' }
  | { type: 'click-adopt' }
  | { type: 'cancel-modal' }

// What to wait for after triggering action + starting audio:
// - 'audio' is always implicit
// - 'recommendation' = wait for recommendation card (data-demo-marker="recommendation-loaded")
// - 'cost-verdict' = wait for cost-analysis verdict (data-demo-marker="cost-verdict")
// - 'modal' = wait for modal (data-demo-marker="modal")
// - 'gone-modal' = wait for modal to disappear
// - 'gone-adjust' = wait for adjust panel to disappear
export type DemoWait =
  | 'recommendation'
  | 'cost-verdict'
  | 'modal'
  | 'gone-modal'
  | 'gone-adjust'

export interface DemoScene {
  id: string
  narration: string
  highlight?: DemoZone
  action?: DemoAction
  waitFor?: DemoWait[]
  // Pause this many ms after audio + waitFor before advancing (for visual settle)
  dwellMs?: number
}

export const VOICE: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer' = 'nova'
export const SPEED = 1.05

export const SCENES: DemoScene[] = [
  {
    id: 'intro',
    narration:
      '欢迎使用 Loadout Copilot。这是一款嵌入撤离射击游戏战前界面的 AI 战备副官。' +
      '接下来我会演示三个核心交互,展示 AI 如何重构资源管理体验。',
    dwellMs: 400,
  },

  {
    id: 'player-panel',
    narration:
      '左栏是玩家档案。这位玩家代号 Cassia,等级 12,新手玩家,撤离率只有 42 %。' +
      'AI 在做推荐时会基于这些事实,不是模板化。',
    highlight: 'player',
    dwellMs: 400,
  },

  {
    id: 'inventory-panel',
    narration:
      '中间栏是装备清单,按 7 个槽位分组,所有可调配资源一览。',
    highlight: 'inventory',
    dwellMs: 400,
  },

  {
    id: 'briefing-zone',
    narration:
      '右栏是战术简报区。这里会承载玩家输入、AI 推荐、和地图选择。我们选一个高风险地图开始。',
    highlight: 'briefing',
    dwellMs: 300,
  },

  {
    id: 'select-core-map',
    narration:
      '点击核心污染区·黑站。极端难度、夜间、能见度只有 8 米。',
    action: { type: 'select-map', mapId: 'm_core_blacksite' },
    highlight: 'briefing',
    dwellMs: 400,
  },

  {
    id: 'type-intent',
    narration:
      '现在我们用一句很模糊的话告诉 AI 我们的打算:今晚想去刷点钛合金,我比较菜。',
    action: {
      type: 'type-intent',
      text: '今晚想去核心污染区刷点钛合金,我比较菜',
    },
    highlight: 'briefing',
    dwellMs: 300,
  },

  {
    id: 'send-and-wait',
    narration:
      '送出请求。AI 此刻在做几件事:读取玩家档案、解析装备清单、对比目标地图的难度,' +
      '然后生成符合 JSON Schema 的结构化推荐。这一步不是查表,是大语言模型实时推理,' +
      '所以需要几秒等待。',
    action: { type: 'send' },
    waitFor: ['recommendation'],
    highlight: 'briefing',
    dwellMs: 400,
  },

  {
    id: 'ai-moment-1',
    narration:
      '这是第一个 AI 时刻——理解模糊意图。AI 把"比较菜"翻译成保守策略,' +
      '主动给出 HARDBLOCKER 警告:玩家没有夜视仪,夜间核心区视野不足是禁止出战级风险。' +
      '这是 ChatGPT 套壳做不到的事情。',
    highlight: 'card',
    dwellMs: 600,
  },

  {
    id: 'click-akm',
    narration: '现在我想手动调整。点击主武器槽位,打开装备替换面板。',
    action: { type: 'click-chip', slot: 'primary' },
    highlight: 'card',
    dwellMs: 400,
  },

  {
    id: 'pick-mp5',
    narration:
      '选择更轻的 MP5 冲锋枪作为替代。AI 会评估这次换装的代价。',
    action: { type: 'pick-alternative', itemId: 'e_mp5' },
    waitFor: ['cost-verdict'],
    highlight: 'adjust',
    dwellMs: 400,
  },

  {
    id: 'ai-moment-2',
    narration:
      '第二个 AI 时刻——解释代价。AI 给出明确数值:火力下降 22 点,机动上升 15 点,' +
      '并在具体打法语境下说明这套换法值不值。ChatGPT 套壳只会泛泛地说更轻。',
    highlight: 'adjust',
    dwellMs: 600,
  },

  {
    id: 'switch-to-docks',
    narration:
      '现在演示第三个 AI 时刻——情境推理。同一玩家、不换装备,换一张地图。',
    action: { type: 'cancel-adjust' },
    waitFor: ['gone-adjust'],
    highlight: 'briefing',
    dwellMs: 200,
  },

  {
    id: 'select-docks',
    narration: '切换到难度更低的废弃船坞,白天,能见度 300 米。',
    action: { type: 'select-map', mapId: 'm_abandoned_docks' },
    highlight: 'briefing',
    dwellMs: 300,
  },

  {
    id: 'send-docks',
    narration:
      '重新发起推荐请求。同样的玩家档案、同一句话,但目标地图换了。AI 此刻会重新评估:' +
      '火力档次降不降、医疗配置缩不缩、夜视约束是否还存在。我们等几秒,看推荐结果。',
    action: { type: 'send' },
    waitFor: ['recommendation'],
    highlight: 'briefing',
    dwellMs: 400,
  },

  {
    id: 'ai-moment-3',
    narration:
      '完全不同的方案出来了。轻装、低医疗、没有夜视约束,生还估算明显更高。' +
      '同一玩家、不同情境,AI 给出截然不同的推理结论——这是查表加模板做不到的。',
    highlight: 'card',
    dwellMs: 600,
  },

  {
    id: 'outro',
    narration:
      '演示结束。三个 AI 时刻演示完毕:理解模糊意图、解释代价、跨情境推理。' +
      '你现在可以自由操作,或关闭演示。',
    dwellMs: 400,
  },
]
