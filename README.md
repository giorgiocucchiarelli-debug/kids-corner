# Kids' Corner

Learning games for the family: Dino Math and Pop Star Deutsch, with kids' scores and a parents' dashboard.

Static site (plain HTML/JS). Stories live in stories.js (German) and stories-en.js (English, same order).

## Private worksheet photos
- In the isolated Kids’ Corner Supabase project, first apply `schema.sql` and
  `kid_sync.sql` if not already present. Install `supabase/worksheets.sql` once
  and deploy `worksheets` from `supabase/functions`. Its function-specific
  `verify_jwt = false` allows existing child tokens; the function itself verifies
  a child token or a Supabase user JWT for every operation. Do not use the
  MovieMedia project, make the bucket public, or expose service credentials.
- Set `WORKSHEETS_ORIGIN` if the app host changes. Test on the intended host
  with synthetic photos before setting `worksheetUploads: true` inside
  `window.KC_CONFIG` in the deployed `config.js`. Update the config asset version and
  `version.txt` when enabling. The Kids’ Corner deployment enables the feature after backend checks.
- Children from a separate device sign in with their existing child profile and
  a configured PIN. A family-authenticated device can submit a photo too. The
  parent signs in with the family account on their own device and verifies an
  authenticator code. The parent inbox never accepts a child token or parent
  PIN-only session. Use a parent-only device for the family account and
  authenticator; sign out when done on a shared device.
- Files are resized to JPEG before upload (no original metadata or filename).
  There is no automatically public URL, no AI call, and no clipboard sharing.
  The parent reviews, crops, downloads a new copy, and can delete the original.
  Always check the crop by eye and leave names, marks and school identifiers out.
- If a submission is interrupted and leaves an old `pending` row, have the
  project admin check/remove its private Storage object and mark the row
  `failed` before counting it as recovered. Remove objects through the Storage
  API, not by directly deleting `storage.objects` rows.

## Pop Star Puzzle
`puzzle.html` is a jigsaw (24 to 192 pieces) shown on eligible profiles. The pictures are drawn in code in
`puzzle-art.js` and show Leo, the site's own character. Rounds are saved as game `puzzle`, activity
`<picture>-<pieces>`, with playing time but no right or wrong answers. Half-finished puzzles stay on the device.

## Daily news (news.html)
Three short news stories a day in German and English, each with a part on how Germany reacted, two explained words, sources and two
recap questions. `context` explains the background for a child who has never heard of the topic; it is shown first, then what happened, then Germany,
and the two questions open below the text only after enough time to read it. Everything asked must be answered in the texts. Switched on for one profile by default; Parents → Games changes that. The stories are in `news/news.json`, newest day first,
at most 7 days. In `o`, the right answer comes first (the page mixes them). Rounds are saved as game `news`, activity `news-<date>`.
Rules for new stories: real news from the last day or two, each checked in at least two sources; calm and neutral, with both sides when people
disagree; no shocking details; one of the three is a lighter or hopeful topic. Run `node tests/check-news.mjs <date>` before publishing.
A new day needs no change to `version.txt`, because the page always fetches the file fresh.

## Games per child
Parents → Games sets which games each child sees, flights per day and bonus flights. It is saved in the family
record as `rewardLimit: {flights, kids:[{games, flights, bonus}]}` (an older plain number still works), because `kid_pull`
already sends that field to name + PIN devices. A new game needs an entry in `FAM.GAMES` in `family.js` and `data-game` on its home tile.

## Turbo Racers (race.html)
3D car race (three.js, everything drawn in code). `race-game.js` holds the rules and the `LEVELS` table (Mini to Champion),
`race-tracks.js` the four circuits, `race-world.js` the scenery, `race-cars.js` the cars. A race costs one ticket and counts
towards the same daily limit as Dino Sky Rescue. Coins, best times and places are kept in the child's Dino Math save as
`reward.race` and merged across devices in `FAM.mergeReward`. The first level offered depends on the child's age.
Slow devices: `pace()` lowers resolution, shadows and plants during a race. `kc-race-low` (localStorage) keeps the light version
on that device; it is also set when a race ended in a freeze (`kc-race-run` still there) or the graphics context was lost.
Change the `?v=` numbers in race.html and in the imports of the race-*.js files together.

## Robot Storm (robots.html)
First-person robot arena (three.js, everything drawn in code) for the two older children. No blood: robots burst into sparks and
parts, and the player's suit runs out of energy. `robots-game.js` holds the rules, the `LEVELS` table (Easy to Storm), the waves and the
robots' behaviour; `robots-models.js` the robots and blasters, `robots-world.js` the three arenas, `robots-fx.js` sparks and
explosions, `robots-sound.js` sounds and music. A game costs one ticket and counts towards the same daily limit as the other
reward games. Bolts and best scores are kept in the child's Dino Math save as `reward.bots` and merged in `FAM.mergeReward`.
Slow devices: `pace()`, `kc-bots-low` and `kc-bots-run` work as in Turbo Racers. `warmUp()` draws everything once before a fight, so that
no shader has to be built in the middle of it; add new kinds of robots, pick-ups or effects there.
Change the `?v=` numbers in robots.html and in the imports of the robots-*.js files together.

## Wiggle Worms (worms.html)
Worm arena (2D canvas, everything drawn in code) for all four children: eat to grow, and a worm that bumps into another one turns into
food. The other worms are played by the computer; there are no online players. `worms-sim.js` holds the rules, the `LEVELS` table (Mini to
Pro) and the other worms' behaviour without any drawing, `worms-art.js` the worms, food and gardens, `worms-game.js` controls and
menus, `worms-sound.js` sounds and music. Only Mini has a clock; the other rounds last until the lives are gone. A round costs one ticket and counts towards the same daily limit as the other reward games.
Candies and the longest worm per level are kept in the child's Dino Math save as `reward.worm` and merged in `FAM.mergeReward`.
Change the `?v=` numbers in worms.html and in the imports of the worms-*.js files together.

## Goal Stars (football.html)
3D football, eleven against eleven (three.js, everything drawn in code), switched on for one profile by default. Twelve national teams; all
players' names are invented, and number 10 of the child's team gets the name of the child's profile. `football-sim.js` holds the rules, the `LEVELS`
table (Easy to Pro) and all players' behaviour without any drawing, so it also runs in Node; `football-teams.js` the teams, flags and shirts,
`football-art.js` stadium, ball and players, `football-game.js` controls, camera, replays, menus and the cup, `football-sound.js` the crowd and whistle.
A match costs one ticket and counts towards the same daily limit as the other reward games. Coins, wins and the cup that is going on are kept in the
child's Dino Math save as `reward.foot` and merged in `FAM.mergeReward`.
Slow devices: no shadow map, all 22 players are drawn with a few instanced meshes; `pace()`, `kc-foot-low` and `kc-foot-run` work as in Turbo Racers.
Everything is drawn once behind the loading screen, so that no shader has to be built during a match; keep it that way when adding things.
Change the `?v=` numbers in football.html and in the imports of the football-*.js files together.
