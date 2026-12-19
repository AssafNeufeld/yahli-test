# יהלי במבחן האיים

A static Hebrew game for the grade 7 maths review dated 20 December 2026. The production site is the game directory. All scripts, fonts and artwork are local. Serve over HTTP to load the ES modules.

## Preview and checks

Run `node verify.mjs` with Node 22 or later. Run `python3 -m http.server 8080` from this directory and open http://localhost:8080/game/. Use the same browser and origin for continued progress. Clearing site data deletes progress.

## Publish with GitHub Pages

1. Create a repository named `yahli-test` and push this project, including the hidden .github directory, to its main branch.
2. In Settings → Pages → Build and deployment choose GitHub Actions.
3. In Actions → Publish Yahli Test choose Run workflow on main. Further pushes to main run the same checks and deployment.
4. Open the URL in the deployment summary, typically https://OWNER.github.io/yahli-test/. Open it in Safari on the iPad. Sharing the URL starts a fresh profile on another device.

## Coverage and scoring

|Review page|Island|Practice|
|---|---|---|
|1|מספרים מכוונים|Absolute value, opposite and reciprocal numbers, signs and parentheses, inverse pyramid, signed chains, word problems, zero and one, fractions and division|
|2|מערכת הצירים|Ordered pairs, axes, quadrants, horizontal and vertical lengths, perimeter and area, maps and routes|
|2|זוויות|Sums, differences, straight angles, adjacent and vertical angles, bisectors, identification and diagram selection|
|3|משולשים מיוחדים|Side and angle classification, equal sides, vertex and base angles, perimeter and angle calculations|

The original sheet lists skills. All questions are original. Drawing is assessed by selecting and interpreting diagrams. Exam duration defaults to two assumed 45-minute periods. Grades count first attempts. A retry teaches the solution. XP rewards difficulty and streaks. The coverage indicator counts latest correct responses with weights 1, 2 and 3 divided by all available weights.

מבחן השליטה requires two successful 35-minute rounds of 16 questions, with at least 14 correct overall and at least 3 of 4 per island in each round. Each round uses two medium and two hard questions per topic. The second qualifying round excludes the first round's question families. Open מבחן השליטה after both passes to share the local record by text or print it. The certificate is a personal learning record, without identity verification or proctoring.
