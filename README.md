# Driftwood River

A C64-style castaway adventure for iPhone, built with React and Vite. It was inspired by the 1984 Jacaranda title *Raft-Away River*. All graphics, music and sound effects are new, drawn and composed in the C64's 16-colour palette and SID-like voices.

## How to play
- **Tap the map** to walk, or tap an object (a tree, bush, wreck or cave) to walk up to it.
- **The buttons under the map change with where you're standing.** They're your actions.
- Watch your energy. Eat berries or cooked fish, and rest at a lit fire to start a new day.
- You have **3 lives**. Run out of energy and you collapse, losing a life; lose all 3 and it's game over.
- Berries only grow on the island in the middle of the river. Fell the dead tree to reach it, then build your own crossing to the east bank: lay 2 logs, then tie them with rope.
- Build the raft in stages at the red-flagged stake: place 6 logs, then lash on vines. With no vines the raft has a single heart and always falls apart; with one vine it has a single heart and a 50% chance of drifting apart. Two vines make it sturdy.
- You can launch without a paddle, but you won't be able to steer.
- A failed run usually costs a day, but there's a 30% chance you nearly drown and lose a life instead.
- Every failed run damages the raft, and repairing it takes 1-2 logs. Trees don't grow back: if there isn't enough timber left for a repair, it's game over.
- River water helps less each time you drink (+6, +4, +2, +1, then nothing) and recovers after about 40 seconds or a night's rest.
- Stuck? Tap **HINT**.
- In the rapids, hold **LEFT/RIGHT** or drag on the river to steer.

Progress saves automatically in the browser.

## Run locally
```
npm install
npm run dev
```

## Deploy to GitHub Pages
1. Push this folder to a GitHub repo on the `main` branch.
2. In the repo, go to **Settings → Pages → Source** and choose **GitHub Actions**.
3. The included workflow builds and publishes it to `https://<user>.github.io/<repo>/`.

Tip: on iPhone, use Share → **Add to Home Screen** to run it full-screen.
`npm run build:single` makes a single self-contained `index.html` in `dist-single/`.
