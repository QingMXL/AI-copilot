# Loadout Copilot · Tactical Advisor

**Language**: [中文](README.md) · English

> Rebuilding pre-raid resource management in extraction shooters with AI — an advisor embedded in the player's decision path, not a ChatGPT wrapper.

🌐 **Live Demo**: <https://copilot.mxltime.xyz/>

## Three AI Moments

The advisor's irreplaceable value must be proven in three specific moments:

| # | Name | Trigger | Advisor Output | What a ChatGPT wrapper can't do |
|---|---|---|---|---|
| ① | **Vague Intent** | Player says "I'm pretty bad at this" | Translates to: lower loadout value / play conservatively / no top-tier weapons | Would first ask "what do you mean by bad?" |
| ② | **Cost Explanation** | Swap AKM for MP5 | Returns verdict + delta + context-aware reasoning in 0.7s | Would just say "MP5 is lighter" |
| ③ | **Cross-scenario Reasoning** | Same player, different map | Recommendation differs from skeleton to detail | Lookup tables + templates can't do this |

## Quick Start

```bash
git clone https://github.com/QingMXL/AI-copilot.git
cd AI-copilot
npm install
npm run dev
```

Open <https://copilot.mxltime.xyz/> to see it live. Local dev server runs at `http://localhost:3000` by default.

**Mock mode is the default — no API key required.** The three endpoints (`/api/recommend`, `/api/cost`, `/api/chat`) return built-in mock data, fully demonstrating all three AI moments.

To use the real OpenAI API: copy `.env.local.example` to `.env.local`, fill in your `OPENAI_API_KEY`, and uncomment the `generateObject` / `generateText` blocks in `app/api/*/route.ts` (currently commented out in favor of mocks).

## Auto Demo

On page load, a launch splash appears — clicking **▶ Start Voice Demo** runs all 16 scenes automatically (~3 minutes, with TTS narration). You can also:

- Pick a map + type intent (e.g. "Want to farm titanium in Core Zone tonight, I'm not very good") → click Request Plan
- Click any equipment slot to adjust, see verdict + delta explanation
- Switch maps and resubmit to see cross-scenario reasoning
- The floating **Vera (副官-薇)** at bottom-right takes free-form questions (matches keywords like "night vision / armor / map / extraction / recommend")

## Tech Stack

- **Next.js 16 (Turbopack)** + TypeScript + React 19
- **Tailwind CSS 4** — custom design tokens (deep black + amber gold + advisor blue)
- **Vercel AI SDK** + Zod schema (used in real LLM mode; mock mode reuses types without external calls)
- No backend — pure frontend + Edge API routes

## Architecture

```
app/
├── app/                     # Next.js App Router
│   ├── page.tsx             # Main dashboard (top nav + 3 columns + bottom status bar)
│   ├── globals.css          # design tokens + HUD utility classes
│   └── api/
│       ├── recommend/       # Full loadout recommendation (mock)
│       ├── cost/            # Swap cost analysis (mock)
│       ├── chat/            # Companion Q&A (mock)
│       └── tts/             # TTS cache (real OpenAI, optional)
├── components/
│   ├── TacticalCard.tsx     # AI recommendation card (7 slots + attrs + risks/gaps/alternatives)
│   ├── AdjustPanel.tsx      # Swap cost analysis panel
│   ├── MissionConfirmation.tsx  # Deploy confirmation modal (final safety gate)
│   ├── Companion.tsx        # Floating advisor bottom-right (voice + chat)
│   ├── DemoController.tsx   # Launch splash + auto demo console
│   └── HowItWorks.tsx       # Methodology explainer
├── lib/
│   ├── mock-data.ts         # Player profile / equipment inventory / map definitions
│   ├── mock-responses.ts    # Mock generators for all 3 endpoints (branches on map + intent)
│   ├── icons.tsx            # Equipment slot / UI inline SVGs
│   ├── map-art.tsx          # Map satellite SVGs (per-map palette)
│   ├── types.ts             # Shared types
│   ├── schemas.ts           # Zod output validation
│   ├── prompts.ts           # System prompt + context builder
│   └── cost.ts              # CostAnalysis type + payload
└── public/demo-audio/       # Pre-generated TTS audio (16 scenes)
```

## Product Guardrails

Deliberately not doing (to prevent AI overreach, preserve genre core fun):

- No automatic resource consumption — sense of ownership is the core fun
- Never decides for the player — embodies Copilot, not Autopilot
- No NPC roleplay — reviewers would dismiss as "gamification skin"
- Never recommends gear the player doesn't own — recommendation must not become a shopping list

## License

All third-party assets used are either MIT-licensed or generated procedurally.
The Black Tide universe is fictional and made for this project.
