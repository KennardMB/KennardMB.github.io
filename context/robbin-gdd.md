# Game Design Document

## Present your team

aileen, brent, lilo, gusti, kean
---

## The Pitch
Your game in one or two sentences. If you can't say what it is this short, the rest of the document will be harder than it needs to be. Write this first, then come back and sharpen it once the rest is done.

Real-world archery, powered by your own hands. Pull back an invisible bowstring in front of your face, fire at targets that spawn in your actual room, and see how long you can survive as the horde gets faster and denser.

---

## Core Loop
The main thing the player does, over and over. This is the single most important section, if a reader understands your loop, they understand your game. Describe the cycle: the player does X, the game responds with Y, which leads them to do X again.

**TARGET SPAWN → AIM → DRAW (front cam gesture) → RELEASE → HIT/MISS → SCORE → NEXT TARGET**

1. Target spawns in AR space (rear camera)
2. Player aims by physically pointing the phone and aligning the target with the stable center reticle in the rear-camera view
3. With the free hand, the player pinches thumb and index finger and moves their midpoint away from the starting point. The physical arrow moves backward on the bow as strength increases.
4. Separating thumb and index releases the arrow from its pulled position. After the shot, the bow visibly empties and one replacement arrow returns to the exact ready pose.
5. Hit target = score. Additionally, there are multiple target types, with different behaviors, buffs, and nerfs
6. There will be targets that advances to the player, if there enemy advances / player loses a life or streak if enemy hits player
7. Loop accelerates: more simultaneous enemies, faster spawn rate, shorter reaction windows
8. Run ends when player runs out of lives/health, and then their high score is posted on the local leaderboard

The gameplay is a classic "endless survival, escalating difficulty" loop, think of it like Subway Surfer / Fruit Ninja pacing, but grounded in a physical, embodied input. The game is also partly inspired by shooting arcade games such as Time Crisis. 

[ ]
---
[ ]
***
## Gameplay Overview (Idea Robbins vs Magical Kingdom)
### Robbin
Robbin is an outlaw archer who raids a magical greedy kingdom — a floating realm ruled by a king who hoards enchanted golden apples and lets the poor below go hungry. Robbin steals the magical apples and coin to scatter back to the villages beneath. To protect its treasure, the kingdom breeds enchanted bird guards that patrol the skies, and when Robbin strikes, they descend on him in hordes.

### Targets
**Practice/Bounty targets (non-threatening, pure score)**
1. **Winged Apple **— an enchanted golden apple with wings, drifts slowly through the AR space. Small, high-precision hitbox that rewards a clean bullseye. Appears mid-raid: do you spend a shot on bonus points while the guards close in?
2. **Winged Coin Bag** — a floating sack of stolen gold, flutters and drifts. Fragile, banks bonus points on a hit. The greed pickup.

**Enemy Bird Guards (advancing threats, the core horde)**
1. **Crow (Grunt) **— dark-feathered, slower, big hitbox, flies toward you in a fairly straight line. The fodder that keeps score climbing and sets the baseline rhythm. Any draw kills it.
2. **Falcon (Fast) **— bright-feathered, small, darts and weaves through the air, closes distance quickly. Punishes full draws (too slow to track it) — rewards a snap-release. Small hitbox demands accuracy.

### Arrows
1. 1Standard Arrow (infinite) — draw quality determines power and speed. The entire risk/reward draw mechanic lives here. This is the vast majority of your shots.
2. UPCOMING


How they drive the loop: Crows set tempo, Falcons punish greed and slow draws. Swarm waves mix both so you triage — snap the Falcon before it reaches you, keep steady on the Crows. Two clean skill tests (timing vs. accuracy), so escalation widens the challenge rather than just piling on HP. 

[ ]
---

## Mechanics
The rules and systems that make the loop work. What can the player do, what are the constraints, how do things interact? List the mechanics that actually matter, not every possible detail.

### Aiming (Rear Camera / AVFoundation + RealityKit)
Phone orientation determines bow direction. The player points the phone through an AVFoundation rear-camera preview while RealityKit renders the game in a `.nonAR` scene. Core Motion rotates the virtual camera so enemies remain directionally stable without ARKit taking ownership of the camera session.

The persistent medieval reticle represents the camera's three-metre line of aim. Gravity can pull weak shots below that line, so physical calibration at apple and bird distances remains a required acceptance check.


### Drawing & Release (Front Camera / Vision Framework)
Gesture state machine: Ready → Drawing → Release → Arrow Returning → Ready

Only the free hand's thumb and index finger control the draw. A pinch captures their midpoint; two-dimensional midpoint travel in any direction maps to arrow power. The other fingers, hand depth, and a specific pull direction do not affect the current detector.

The interface assigns one job to each element:

- Aim: the stable center reticle.
- Strength: the physical arrow's backward travel and synchronized continuous haptics.
- Readiness: the empty bow, returning arrow, final seating, and ready haptic.

The gameplay HUD does not show the former green strength meter, floating hand, force diamonds, or instruction text. Those treatments competed with the 3D world and are not part of the current interaction contract.

Draw distance maps to arrow power:
1. Fast snap-release = weak shot 
2. Early-release or incomplete draw = weaker arrow (risk/reward: fast enemies reward snap shots, tanky enemies reward full draws)
3. Full controlled draw-to-anchor = full power shot.  


### Enemy Design (drives difficulty scaling)
Crow (Grunt type): dark-feathered, slow, flies in a fairly straight line, big hitbox — the "easy fodder" that keeps score climbing
Falcon (Fast type): bright-feathered, darts and weaves through the air, small hitbox — rewards quick-draw
Swarm flocks: multiple birds on screen force the player to physically pan the phone, adding a spatial-awareness skill layer


### Escalation Curve
- Spawn rate increases over time (classic endless-mode ramp)
- Enemy variety unlocks progressively (Crows only → + Falcons → mixed flocks)
- Environmental modifiers late-game: birds from multiple angles, requiring the player to physically turn around


### Scoring
**Base points × Combo Streak** — clean and simple, and the streak is what makes leaderboards competitive rather than just a function of survival time.
**Base points **— awarded per hit, scaled by target:
1. Winged Apple —  bonus base for the greed risk 
2. Winged Coin Bag — bigger bonus but harder to hit 
3. Crow — low base (fodder)
4. Falcon — higher base (harder to hit)

**Additional Scoring Mechanics**
**Combo Streak **— consecutive hits without a miss build an escalating multiplier (×2, ×3, ×4…). A single miss resets it to ×1. 
Streak — Multiplier
- 1–4 hits —×1
- 5–9 hits — ×2
- 10–19 hits — ×3
- 20–29 hits — ×4
- 30+ hits — ×5
Points per hit = Base × current multiplier.

### Feedback / Haptics
- Haptics on draw bowstring (draw tension) and on hit (impact)
- Spatial audio for off-screen enemy warnings
- Visual: arrow trail, hit-flash, screen-edge damage vignette when enemies get too close

[ ]
---

## Player Experience
*The feeling you're going for. Use the before/after sentence you've already worked on:
"[Mechanic] makes [moment] feel [feeling], instead of [feeling without it]."*

Drawing back an invisible bowstring with your own hand makes releasing a shot at a closing enemy feel tense and earned, instead of the throwaway feeling of tapping a button.

OR

The physical draw-and-release gesture makes landing a shot under swarm pressure feel like a real feat of composure and precision, instead of the flat, consequence-free feeling of tapping a screen to shoot.

Before: A screen-tap shooter — hitting a target is a reflex, no real tension, no real cost to a rushed shot.
After: A physical draw under pressure — you feel your own arm shake as you pull back the bow string, and choosing a full controlled draw vs. a fast snap-release feels like a real bodily risk/reward decision, not a button choice.

---

## Win / Lose / Progression
*How does the player succeed? How do they fail? How do they move forward, levels, score, unlocks, story? If your game doesn't have a traditional win/lose, say what "doing well" looks like instead.*

There's no traditional "win" — this is an endless survival mode. "Doing well" means surviving longer and posting a higher score than your last run.

- **Fail state**: the player loses when their lives/health run out — from missed shots letting enemies reach them, or from enemies actively hitting the player. The run ends and the final score is posted to the leaderboard.
- **Within-run progression**: difficulty escalates continuously per the Escalation Curve — spawn rate increases, and enemy variety unlocks progressively (grunts → + fast → + tank → mixed swarms), with optional multi-angle spawn modifiers late-run.
- **Meta-progression**: the core long-term hook is the leaderboard/high-score chase — "one more run" design, no separate level structure or unlock tree needed for the loop to work.

---

## Reference Images
*The visual and tonal direction. Screenshots, moodboard images, art you're drawing inspiration from, sketches of your own. A picture settles arguments that paragraphs can't. For each reference, add one line on what specifically you're pulling from it, the color, the mood, a mechanic, not just "we like this."*


Reference
What we're pulling from it
[image / link]

[image / link]

TODO: add moodboard/reference art here, with one line per image on what specifically it's pulling (color, mood, mechanic).

Note: reference images are for your team's internal direction. Don't ship anyone else's art in your actual game.

---

## The Why, In One Place
*You've given reasoning throughout. Here, in two or three sentences, the overall intent: if someone remembered nothing else about your game, what's the one idea the whole thing is built around?*

Real archery, in your real room. By turning aiming and drawing into actual physical motion — pointing the phone, pulling your hand back, holding steady under pressure — the game replaces the flat, effort-free feeling of touchscreen shooters with an escalating swarm that rewards genuine physical skill: aim, timing, and draw control, not just fast reflexes on a screen.
