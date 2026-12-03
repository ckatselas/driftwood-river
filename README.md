# Driftwood River

A C64-style castaway adventure for iPhone, built with React and Vite. It was inspired by the 1984 Jacaranda title *Raft-Away River*. All graphics, music and sound effects are new, drawn and composed in the C64's 16-colour palette and SID-like voices.

## How to play
- **Tap the map** to walk, or tap an object (a tree, bush, wreck or cave) to walk up to it.
- The map view is zoomed in and follows you. **Drag** to look around, and walking snaps it back. Small arrows at the edges show where there's more map.
- **The buttons under the map change with where you're standing.** They're your actions.
- Watch two meters. **Health** falls as you work and go hungry, and comes back when you eat berries or cooked fish. **Energy** drains with hard work and refills when you sleep at a lit fire.
- When Energy gets low you're warned. Below 20 you're too tired for heavy jobs (chopping trees, fishing, laying or repairing logs, carving), but you can still snap saplings, cut vines and eat.
- Water gives a little Health and a little Energy.
- The camp fire burns down as you play and goes out. Feed it a stick (+90s) or a log (+240s, but that's a log your raft doesn't get), and relight it with a stick and your flint. Sleeping uses up fuel too, and saplings regrow overnight so you won't run out of sticks.
- Sleeping hungry (Health under 50) only partly restores Energy, so eat before bed.
- Carrying weighs you down: logs make every step (and, to a lesser degree, every job) drain more Energy. The bag label turns yellow (HEAVY) or red (VERY HEAVY).
- Logs go down one at a time, 2 for the east crossing and 6 for the raft, so you can ferry them in smaller loads.
- You have **3 lives**. Run out of Health or Energy and you collapse, losing a life; lose all 3 and it's game over.
- Berries only grow on the island in the middle of the river. Fell the dead tree to reach it, then build your own crossing to the east bank: lay 2 logs one at a time, then tie them with rope.
- Build the raft in stages at the red-flagged stake: place 6 logs one at a time, then lash on vines. With no vines the raft has a single heart and always falls apart; with one vine it has a single heart and a 50% chance of drifting apart. Two vines make it sturdy.
- You can launch without a paddle, but you won't be able to steer.
- A failed run usually costs a day, but there's a 30% chance you nearly drown and lose a life instead.
- Every failed run damages the raft, and repairing it takes 1-2 logs. Trees don't grow back: if there isn't enough timber left for a repair, it's game over.
- River water helps less each time you drink (+6, +4, +2, +1, then nothing) and recovers after about 40 seconds or a night's rest.
- Stuck? Tap the yellow **?** in the top bar for a hint. If there are more actions than fit, tap **MORE...** to see the rest.
- In the rapids, hold **LEFT/RIGHT** or drag on the river to steer.

Progress saves automatically in the browser.

## Level 2: The Lighthouse
Make it through the rapids and the river carries you out to sea, onto a small rocky island with a dark lighthouse. You keep your hatchet, flint and fishing line.
- **Driftwood** from the beach is your kindling for fires and torches. More washes up with every tide.
- **Tides:** the tidal flats, rock pools and shipwreck can only be reached at low tide. The tide countdown is shown at the bottom-right of the map. Get caught out there when it comes in and you'll be swept ashore, losing Health and Energy.
- **Shipwreck:** pry off planks (heavy work) and search the hold for lamp oil.
- **Rock pools:** shellfish to cook, and somewhere a lost lens.
- **Lighthouse:** repair 4 rotten stairs with planks, fit the lens, fill the lamp with oil, and light it with a torch to signal a ship.
- **Dinghy:** patch it and carve oars from driftwood, then row through the reef to the ship.
- Fresh water comes only from the spring in the cliffs. The sea is too salty to drink.

## Level 3: Storm at Sea
The ship that picked you up sails into a storm and the crew are swept overboard. Each stage has to be finished before the next one unlocks.
1. **Stop the leak:** the hold floods steadily, and the gauge is shown on the map. Get a hammer from the carpenter's chest, pry 4 nails from the cargo crates, cut canvas from the torn spare sail, nail it over the leak, then work the bilge pump until the hold is dry. If the hold fills completely, you lose a life.
2. **Restore the rigging:** splice the two snapped ropes using rope from the locker and the cook's knife, free the jammed pulley with oil from the lamp store, then raise the storm sail.
3. **Steer for home:** find the captain's chart and a compass in the sea chest, set the course at the wheel, then steer through the reef in the storm.

The deck lurches and throws you about, and lightning flashes. Wading in a flooded hold and seasickness drain Energy faster. Eat stew from the galley (once a day), drink from the barrel and sleep in a hammock, but an open leak floods the hold while you sleep.

## Level 4: Inside the Whale
Just as you reach the harbour, a giant whale rises and swallows the ship whole. You wake up in the dark inside its mouth. Each stage unlocks the next.
1. **Light:** fill the lantern from the leaking oil barrel and light it with your flint, or scoop glowing plankton into a jar. The jar is dimmer but never runs out.
2. **Stop the gulps:** every 40 seconds the whale gulps, and the tongue drags you towards the throat. Get swallowed and you lose Health. Wedge a spar where the jaws hinge to stop it.
3. **Build a glider** on the dry flat spot: lay 3 spars, lash the frame with rope, stretch 2 canvas wings, then carve a rudder from a plank.
4. **Make it sneeze:** once the glider is built, the next gulp washes in a seagull feather. Pick it up and tickle the blowhole with it.
- **Finale:** the spout blasts you out of the blowhole. Glide down to the beach, dodging gulls and gusts. If you crash, the whale scoops you up again and the glider needs a spar to repair.
- Each gulp washes in fish and spars. You can cook fish over the lantern, drink from the water barrel and sleep in the dry fold of the cheek.

## Level 5: Mysterious Volcano
Blown into the crater, you land in a dark cave beneath the hole you fell through. Sunlight falls on a bronze mirror. Lava is the barrier now, and there are no flames: light is everything.
- **Mirrors:** tap ROTATE to turn one 45°. Angle them to bounce the beam from mirror to mirror, over lava and through gaps in walls. Each cave lights up as the beam reaches it. Some mirrors need fixing first: wipe off the ash, chip away the lava crust (hatchet), clear the rubble, or knock a seized pivot loose with a rock.
- **The landing cave:** load 3 rocks into a counterweight basket to lower a stone bridge over the lava.
- **The grotto:** find a magnifying glass and dry moss, stuff the moss into the roots blocking the tunnel, and focus the sunbeam on them to burn through. The glass also roasts mushrooms and fish in the beam.
- **The temple:** whispers in the dark and drifting spirit lights. Shine the light onto the altar to raise a ghostly priest, who shows four glyphs (in a new order every time you start the level). Turn the statues to match and touch the altar. Get it wrong and an icy wind knocks you back.
- **The sun chamber:** set the red gem from the altar in its pedestal to turn the light red, then aim it at the carved sun to reveal the way out.
- The heat near the lava drains Energy faster. Water drips from the ceiling, mushrooms regrow overnight, and you sleep on a dry ledge.
- **The boulder run:** step into the exit and a huge round boulder breaks loose behind you. Drag left and right to run down the narrow, winding tunnel, dodging stalagmites and glowing lava cracks. You speed up as you go. Each hit lets the boulder gain on you, and three hits means it catches you: you wake back at the tunnel mouth, a day later, or lose a life if you're unlucky. Reach daylight to escape the volcano and tumble down into Level 6.

## Level 6: Festival of the Sun
You tumble out of the boulder tunnel onto a hillside above a village of thatched huts, maize terraces and a great pyramid. A drought is killing the crops, and the villagers think you're a spirit from the volcano. Win their trust and a canoe to the coast.
- **Bring back the water:** make a digging stick (branch + stone) and clear the rockfalls from the canals. Each wooden sluice gate sends the water either into its terrace or on down the canal. Soak all four terraces, but turn each gate back in time: overwater a terrace and its wall bursts, and you'll have to rebuild it with stones. One wall starts out broken.
- **The market:** once the maize is green you can trade. Earn cacao beans by grinding maize at the water-powered mill (carve it a new peg, and send the water all the way down to turn the wheel), picking cacao pods, carrying water to the cistern, and picking coffee. Borrow the pickers' basket by the guest hut, strip the red fruit from the coffee bushes (they ripen again every 30 seconds, and fully overnight), and sell it at the food stall for a bean each. It's light work, so you can do it when you're tired. Buy tamales (3), a blanket (4, and nights are cold without one), a clay jar (2), rope (3) and a quetzal-feather headdress (10). Prices creep up by a bean every two days as the festival approaches, by 2 at most.
- **The ball game:** give the captain the headdress, then beat him on the ball court. Tap HIT as the ball reaches your hip: dead centre sends it through the stone ring. First to 3. The prize is his obsidian blade.
- **The calendar stone:** ask the elders which day the festival falls on this year, haul the three rings round with rope to match, then watch the pyramid's shadow at noon. The date changes every time you start the level. The sun crosses the sky through the day, and the midday heat makes you thirsty.
- **The canoe race:** cut the festival canoe free with the obsidian blade and race the ball team down the jungle river, dodging rocks, crocodiles and the rival canoe itself (paddle into it and you'll be shoved away and take a knock). Every knock costs you ground. Reach the bay first to board the trading boat.

## Messages
Text never scrolls away unread. The panel shows as many lines as your screen has room for, and when more arrive than it holds, the extra lines wait their turn while a blinking arrow shows there's more. Tap the message panel, or take an action, to hurry it along.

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
