# Fasal Drishti: Frontend design rules

Use with the frontend-design skill and architecture.md.

## Direction
A mandi price board and weighing slip, not a SaaS dashboard. Warm, practical, readable in sunlight, for a farmer on a cheap Android phone.

**Signature element:** the advice appears as a mandi slip (parchi) that feeds out from the top, then gets a SELL / HOLD / NOT SURE stamp. Keep everything else calm.

## Colour
| Token | Hex | Use |
|---|---|---|
| paper | #F6F3EA | page |
| ink | #24190F | text |
| leaf | #1F6B3A | HOLD, main button |
| brick | #A8321F | SELL |
| turmeric | #E9A820 | NOT SURE, highlights (ink text only) |
| line | #CFC6B3 | borders |

Flat colours. SELL means act today, not an error, so word it positively. Never rely on colour alone: add icon and word.

## Type
Anek Latin and Anek Odia, bundled locally in `frontend/src/assets/fonts/` (replaces Noto Sans Oriya, no CDN). Body 18px or more, decision word 56px or more, tabular figures for prices. Odia line height 1.6. No letter spacing on Odia.

## Layout
One column on phones; form and slip side by side on desktop, with the max-width page container centered on wide screens while keeping content left aligned. Price is the biggest number. Touch targets 48px or more.

## Motion
CSS, Web Animations API, and Anime.js (`animejs`) are allowed. Animate transform and opacity.
| What | Motion | Time |
|---|---|---|
| Button press | scale 0.97 | 100ms |
| Hover (mouse only, `@media (hover: hover)`) | background darkens, arrow moves 3px | 150ms |
| Storage choice | selection marker slides | 200ms |
| Slip | feeds down | 450ms ease-out |
| Stamp | drops from scale 1.3 to 1 | 200ms after slip |
| Price | counts up once | 500ms |
| Graph | line draws, then band fades in | 600ms |
| Language switch | cross-fade, no layout jump | 150ms |

Respect `prefers-reduced-motion`. Nothing loops. Nothing delays the answer.

## Do not do
**Colour:** purple-blue gradients, gradient text, neon glow, dark glassmorphism, grey text on colour, a different accent on every card.

**Text:** "Empower", "Revolutionize", "Seamless", "AI-powered"; emoji as icons; all-caps labels above every heading; fake statistics, testimonials or partner logos; vague buttons like "Submit" or "Get Started".

**Layout:** marketing hero before the tool; three identical feature cards; cards inside cards; huge rounded corners everywhere; everything centred; large empty space.

**Animation:** fade-in on every element while scrolling; floating blobs or particles; bouncing; typewriter text; spinners for instant actions.

**Hover:** every card lifting or glowing; scale on large blocks; hover effects on things that cannot be clicked; information shown only on hover.

## Must have
Visible keyboard focus, text contrast 4.5:1 or better, labels on all inputs, loading / error / no data states, SAMPLE label on fake data, no horizontal scroll at 360px.
