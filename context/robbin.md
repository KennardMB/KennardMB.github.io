# Robbin (AR Archery)

Sources:
- Marketing: https://deverman.org/archery/
- TestFlight: https://testflight.apple.com/join/Qn7sf9zg
- Full GDD: `context/robbin-gdd.md` (attached by Kennard)

Team (GDD): aileen, brent, lilo, gusti, kean  
Context: Apple Developer Academy / iOS AR game  
Stack cues (existing case page): ARKit, Vision, SwiftUI HUD, Game Center

## Pitch (marketing + GDD)

Real-world archery, powered by your own hands. Aim through the phone, draw an invisible bowstring with your real hand, fire at targets that spawn in your actual room, and survive as the horde gets faster and denser.

Marketing one-liner: AR archery where your hand becomes the bowstring — survive an escalating falcon raid while stealing bonus apples from a greedy magical kingdom.

## Origin question

Can an iPhone’s dual-camera system simulate the authentic physical tension of archery? Aiming and drawing become physical mechanics (point the device, pull the hand back) to differentiate from touchscreen shooters.

## Fantasy frame (GDD)

Robbin is an outlaw archer raiding a magical greedy kingdom — a floating realm whose king hoards enchanted golden apples while villages below go hungry. Robbin steals magical apples and coin for the villages. Enchanted bird guards descend in hordes when he strikes.

## Core loop

TARGET SPAWN → AIM → DRAW (front-cam gesture) → RELEASE → HIT/MISS → SCORE → NEXT TARGET

Endless survival with escalating difficulty (Subway Surfer / Fruit Ninja pacing; Time Crisis DNA).

## Input contract (GDD)

- **Aim:** rear camera + phone orientation; stable center reticle (~3m line of aim).
- **Draw/release:** front camera / Vision — pinch thumb+index, midpoint travel maps to power; separate fingers to release.
- Gesture states: Ready → Drawing → Release → Arrow Returning → Ready
- Snap-release = weak/fast; full draw = full power (bodily risk/reward).

## Targets (GDD)

Practice/bounty: Winged Apple, Winged Coin Bag  
Enemy guards: Crow (grunt), Falcon (fast)

## Scoring (GDD)

Base points × combo streak (miss resets). Streak bands up to ×5 at 30+ hits.

## Win / lose

Endless — fail when lives/health run out; high score to local/Game Center leaderboard. Meta hook is the high-score chase.

## TestFlight ask (marketing)

Looking for feedback on difficulty, instruction clarity, and what would make people play more. Play footage welcome to brent@projops.io.

## Portfolio links

- Learn more: https://deverman.org/archery/
- TestFlight: https://testflight.apple.com/join/Qn7sf9zg

## Portfolio framing notes

Use only facts from these sources and the existing `/work/robbin` case page. Do not invent download numbers or ship metrics. Kennard is “kean” on the GDD team list — confirm preferred credit line with him if needed (do not invent a title beyond what’s already on the case page).
