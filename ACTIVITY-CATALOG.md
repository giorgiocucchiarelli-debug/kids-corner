# Learning activity tiles

The shared components are `attempts.js` and `attempts.css`. Add one tile per scoped, age-appropriate activity. Keep each activity ID stable as content is edited; when a new worksheet or lesson is added, give it a new ID. For daily lessons, pass the newest content first in the catalog array. Unplayed tiles appear before played tiles; retrying always starts a new attempt. Do not place student work, photos, names, answer history, or database exports in the repository.

1. After existing profile authorization, mount `KCAttempts.catalog(element, {kid, game, activities, lang, trackLang})`. An activity has `id`, `title`, optional `icon` and optional `sub`. Use `trackLang` only if versions in different languages are separate content.
2. Handle the selected tile's `data-activity`. Call `KCAttempts.start(kid, game, activityId, contentLanguage, questionCount)` once and keep the returned object for the current round. Call it again for a replay.
3. After the first graded submission for each question, call `KCAttempts.record(attempt, right, wrong, items)` with the cumulative score and answered exercise details. A correction can teach without replacing the first answer. Don't wait until the end or depend on a tab-close event.
4. At the results screen call `record` with `{done:true}` and optional stars. Until that point the parent log shows the attempt as unfinished. The service only accepts completion with all questions scored. Use zero total for an unscored activity.
5. Add a friendly subject display name where needed in the parent, tutor and score pages. Leave access checks and ownership to the shared school app and the Family database.

## Level 2 (ages 9 and 10)
`hardQ` and `HARD` in `math.html` hold the harder math topics; mixed practice takes about 70% of its questions from them. `LANG10` in `deutsch.html` holds the harder German practice.
`stories4.js` holds longer stories; a story with `q` (questions about details, right answer first) also gets the key-word task and those questions.

## Level 3 (ages 9 and 10)
Clearly above the age group. `expertQ` and `EXPERT` in `math.html`: answers are typed on a number pad, except where a question needs choices, a comma or a minus. Mixed practice takes 80% from level 3 and 20% from level 2. `GAP11`, `PERF11` and the other `...11` lists in `deutsch.html` hold the German practice.
`stories5.js` holds stories with `lv:3`: six events and five questions, some of which need thinking beyond the text.

## Level 4 (ages 9 and 10) and level 2 for ages 11 and up
`math-more.js` holds both math sets: `MORE4` for level 4 and `TEEN` for ages 11 and up. Mixed practice takes 50% level 4, 35% level 3 and 15% level 2 for ages 9 and 10, and 60% `TEEN` for ages 11 and up.
`deutsch-more.js` holds the German practice as plain lists (right answer first). `stories6.js` holds stories with `lv:4` (dino, soccer) and `lv:2` (mj, cook, with `w` for the written summary).
A wrong option must be wrong in every reading of the sentence, and a sentence to build must have only one correct word order.
