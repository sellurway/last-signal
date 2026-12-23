# LAST GUEST

A colourful 3D multiplayer party mystery. Ten guests attend a mansion party. Two are secretly selected as killers. Guests complete chores, watch one another, survive the blackout and vote during morning assemblies or emergency meetings.

## Current prototype

- Vite + Three.js 3D browser game.
- Slightly elevated, angled third-person camera.
- Rigged animated character loaded from the Three.js RobotExpressive GLB sample.
- Detailed mansion layout with a ballroom, kitchen, library, bedrooms, garden and service hall.
- 5-minute day, 30-second night and 60-second voting.
- Two random killers; one agreed target per night.
- Innocent blackout; killers retain vision.
- Morning death announcement.
- Emergency meetings and morning voting.
- Local practice mode with computer-controlled guests.
- Private peer-to-peer rooms using PeerJS (no dedicated game server required for this prototype).

## Run

```bash
npm install
npm run dev
```

Open the Vite URL. Choose **Play Practice** to test the full loop locally, or create a private room and share the six-character room code.

## Controls

- WASD / arrow keys: move
- E: use a nearby task
- Click a player during night (killers only): select the shared target
- Emergency button: call a meeting during daytime
- Mobile: on-screen movement and use controls

## Multiplayer notes

Private rooms use a peer-hosted session. The room creator runs the match clock and distributes game state. This is a prototype networking model, not a hardened competitive server. A production release should move role assignment, eliminations, voting and timers to a dedicated authoritative server and add moderation, reconnection handling and voice chat.

## 3D character asset

The prototype loads the animated RobotExpressive sample model from the Three.js examples CDN. Replace this sample with the final custom cartoon character GLBs before release. The mansion's furniture and architectural dressing are procedural Three.js meshes; the character is a rigged animated GLB, not a primitive placeholder.

## Deploy

Build with `npm run build` and deploy the `dist` folder as a Vite site on Vercel.


## Character assets

LAST GUEST uses 12 rigged, animated Kenney Mini Characters GLB models, distributed under CC0 1.0 via MeshCrate's model files. The in-game character studio lets players select a character, apply a style tint, and save a display name. Character models are loaded on demand.

- Original asset pack: https://kenney.nl/assets/mini-characters
- License: https://creativecommons.org/publicdomain/zero/1.0/
