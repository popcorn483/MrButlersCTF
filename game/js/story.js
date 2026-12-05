/* Byte City — story, characters, quests, codex (revision notes) and the question bank.
   Story: Byte City's helpful AI, ADA, has been infected by a worm released by the hacking
   crew NullSec. Corrupted, she has become THE GLITCH and is scrambling the city's systems.
   Mr Butler recruits you, a new Cyber Cadet, to restore each district, catch NullSec's Byte Bandit,
   build a patch at the Courtyards and climb Portora Castle to restore ADA from her backup. */
(function () {
  'use strict';

  // ---------------- characters ----------------
  // Staff appear by title and surname only. To change a title (e.g. Ms → Mrs/Miss), edit the name: '…' values below
  // and the same text in the dialogue lines further down (search for the surname).
  // spot: a named spot from world.js, or [x, y, z]. wander: radius they stroll in.
  var NPCS = [
    { id: 'mrb', name: 'Mr Butler', role: 'Digital Technology · Head of the Cyber Academy', spot: 'rm_foyer', look: { body: 'bot', eyes: 'two', hat: 'none', back: 'none', c1: '#16213a', c2: '#dfe6e9', c3: '#39ff9e' }, idle: ['Keep at it, Cadet. Every system you fix makes the Glitch weaker.', 'Press J any time to open your Journal — your quests and the Codex revision notes are in there.', 'Real CTF competitions use the same skills you are learning here. The notice board links to the practice flags.'] },
    { id: 'pix', name: 'PIXEL', role: 'Your drone companion', spot: null, look: {}, idle: [] },
    { id: 'wardrobe', name: 'Wardrobe Mirror', role: 'Change your look', spot: 'wardrobe', object: true },
    { id: 'shop', name: 'Modz the Shopkeeper', role: 'Mod Shop — spend your bits', spot: 'shop', look: { body: 'cube', eyes: 'happy', hat: 'beanie', back: 'none', c1: '#ff9f43', c2: '#ffeaa7', c3: '#ee5253' }, idle: ['Bits buy style! Hats, capes, trails — the lot.'] },
    { id: 'board', name: 'Notice Board', role: 'Real CTF practice', spot: 'board', object: true },
    { id: 'kiosk', name: 'Data Kiosk', role: 'Daily quiz', spot: 'kiosk', object: true },
    // Performing Arts Wing
    { id: 'dot', name: 'Mrs Downey', role: 'Maths · Dockmaster', spot: 'rm_maths1', look: { body: 'rover', eyes: 'two', hat: 'cap', back: 'none', c1: '#ff9f43', c2: '#222f3e', c3: '#0984e3' }, idle: ['Ships come in from all over the world carrying data. Everything’s in binary, of course!', 'Hex is just a shorter way of writing binary. Saves my clipboard a lot of space.'] },
    { id: 'morse', name: 'Mrs Donald', role: 'Modern Languages · Bell tower', spot: 'rm_mfl', look: { body: 'mech', eyes: 'sleepy', hat: 'beanie', back: 'none', c1: '#f5f6fa', c2: '#d63031', c3: '#d63031' }, idle: ['Every character is just a number in disguise.', 'ASCII is fine for English, but Unicode lets the whole world talk — emoji too!'] },
    { id: 'hue', name: 'Miss Brady', role: 'Art · Pixel Gallery curator', spot: 'rm_art', look: { body: 'drone', eyes: 'one', hat: 'tophat', back: 'cape', c1: '#ff9ff3', c2: '#ffffff', c3: '#5f27cd' }, idle: ['Art is just a grid of numbers… beautiful numbers.', 'Want to paint? The Pixel Studio is open to all cadets — talk to me.'] },
    { id: 'sampla', name: 'Mrs Bloomfield', role: 'Music · Sound Studio', spot: 'rm_music', look: { body: 'bot', eyes: 'visor', hat: 'headphones', back: 'none', c1: '#5f27cd', c2: '#1dd1a1', c3: '#ff9ff3' }, idle: ['44,100 samples a second — that’s CD quality, baby!', 'More bits per sample, more detail. More detail, bigger files. Always a trade-off.'] },
    { id: 'zip', name: 'Mr Hall', role: 'Business Studies · Byte Bank', spot: 'rm_bus1', look: { body: 'tank', eyes: 'two', hat: 'cap', back: 'pack', c1: '#a0522d', c2: '#feca57', c3: '#222f3e' }, idle: ['Squeeze it small, ship it fast!', 'Never use lossy compression on a program. Trust me.'] },
    // the T&D Block
    { id: 'ohm', name: 'Mr McDevitt', role: 'Technology & Design · the T&D Block foreman', spot: 'rm_td', look: { body: 'tank', eyes: 'two', hat: 'cone', back: 'none', c1: '#feca57', c2: '#222f3e', c3: '#ff9f43' }, idle: ['Input, process, output, storage. Every machine, every time.', 'Safety first: hard hats and anti-static wrist straps!'] },
    { id: 'unit7', name: 'Unit-7', role: 'Factory robot', spot: 'robot', look: { body: 'bot', eyes: 'visor', hat: 'antenna', back: 'jet', c1: '#8395a7', c2: '#48dbfb', c3: '#ff6b81' }, idle: ['BEEP. SYSTEMS NOMINAL. THANK YOU, CADET.', 'MY RAM IS VOLATILE. I FORGET EVERYTHING WHEN I SLEEP. SAD BEEP.'] },
    { id: 'chip', name: 'Mr Hutchings', role: 'Physics · CPU engineer', spot: 'rm_phys1', look: { body: 'mech', eyes: 'visor', hat: 'none', back: 'none', c1: '#2d3436', c2: '#b2bec3', c3: '#feca57' }, idle: ['Billions of fetch–decode–execute cycles every second. Magnificent!'] },
    { id: 'mag', name: 'Dr Wilson', role: 'Chemistry · Storage Vault', spot: 'rm_chem', look: { body: 'cube', eyes: 'sleepy', hat: 'tophat', back: 'none', c1: '#636e72', c2: '#81ecec', c3: '#2d3436' }, idle: ['Capacity, speed, portability, durability, reliability, cost. Weigh them all!'] },
    { id: 'kernel', name: 'Mr Johnston', role: 'Technology · Software Shop', spot: 'rm_store', look: { body: 'rover', eyes: 'happy', hat: 'cap', back: 'none', c1: '#fab1a0', c2: '#ffffff', c3: '#e17055' }, idle: ['The OS is the boss of the computer. I just sell the apps!'] },
    // the STEAM Block
    { id: 'rhea', name: 'Mrs Goodman', role: 'Geography · Network manager', spot: 'rm_geo1', look: { body: 'drone', eyes: 'two', hat: 'antenna', back: 'none', c1: '#1dd1a1', c2: '#f5f6fa', c3: '#00d2d3' }, idle: ['Packets in, packets out. Different routes, same destination.'] },
    { id: 'tcp', name: 'Mr Elliott', role: 'English · Protocol Post Room', spot: 'rm_eng1', look: { body: 'cube', eyes: 'two', hat: 'cap', back: 'pack', c1: '#00d2d3', c2: '#ffffff', c3: '#e74c3c' }, idle: ['Protocols are just rules. Everyone follows them, so everyone understands each other.'] },
    { id: 'nimbus', name: 'Miss Fitzsimmons-Maguire', role: 'Geography · Cloud Tower', spot: 'rm_geo2', look: { body: 'drone', eyes: 'happy', hat: 'halo', back: 'wings', c1: '#dff9fb', c2: '#ffffff', c3: '#48dbfb' }, idle: ['The cloud is just someone else’s computer… a very big one.'] },
    { id: 'hubbot', name: 'Hub-Bot', role: 'Central switch', spot: 'hub', look: { body: 'rover', eyes: 'visor', hat: 'antenna', back: 'none', c1: '#55efc4', c2: '#2d3436', c3: '#1dd1a1' }, idle: ['ALL TRAFFIC PASSES THROUGH ME. STAR TOPOLOGY. VERY IMPORTANT. VERY TIRED.'] },
    // Classroom Block
    { id: 'cipher', name: 'Mr Glass', role: 'Digital Technology · Cyber Squad', spot: 'rm_ict1', look: { body: 'mech', eyes: 'visor', hat: 'none', back: 'cape', c1: '#222f3e', c2: '#2f3542', c3: '#ff4dd2' }, idle: ['Trust, but verify. Then verify again.', 'Most hacks start with a person, not a computer. Social engineering.'] },
    { id: 'penny', name: 'Ms Gilmore', role: 'English · Post Office', spot: 'cb_corr0', look: { body: 'rover', eyes: 'two', hat: 'cap', back: 'pack', c1: '#e74c3c', c2: '#ffffff', c3: '#222f3e' }, idle: ['If an email makes you panic, slow down. That’s exactly what the scammer wants.'] },
    { id: 'bolt', name: 'Mr Gallagher', role: 'Economics & Business · Byte Bank', spot: 'rm_bus2', look: { body: 'cube', eyes: 'two', hat: 'tophat', back: 'none', c1: '#fbc531', c2: '#2f3640', c3: '#2f3640' }, idle: ['Length beats complexity. Three random words — that’s my motto.'] },
    { id: 'hogg', name: 'Dr Hogg', role: 'Biology · Head of Department · Biometrics', spot: 'rm_biohod', look: { body: 'mech', eyes: 'two', hat: 'none', back: 'none', c1: '#f1f8e9', c2: '#2e7d32', c3: '#81c784' }, idle: ['Your fingerprint, your face, your iris: biology makes the best passwords. You can’t forget them.', 'A biometric scanner never stores a picture of your fingerprint - just a template of numbers measured from it.', 'Biometric data is special category data. Treat it like a patient’s notes.'] },
    { id: 'patch', name: 'Miss Curran', role: 'Biology · Virus Ward', spot: 'rm_bio', look: { body: 'bot', eyes: 'two', hat: 'none', back: 'none', c1: '#ffffff', c2: '#55efc4', c3: '#00b894' }, idle: ['An update a day keeps the malware away.'] },
    { id: 'warden', name: 'Warden Wall', role: 'Firewall Gate', spot: 'firewall', look: { body: 'tank', eyes: 'visor', hat: 'cone', back: 'none', c1: '#ff793f', c2: '#2d3436', c3: '#ff793f' }, idle: ['NONE SHALL PASS. UNLESS THE RULES SAY SO.'] },
    // the Assembly Hall
    { id: 'judge', name: 'Dr McCallum', role: 'History, Government & Politics · School Court', spot: 'rm_hist', look: { body: 'mech', eyes: 'sleepy', hat: 'wizard', back: 'cape', c1: '#2d3436', c2: '#f5f6fa', c3: '#c8a2ff' }, idle: ['Ignorance of the law is no defence, Cadet.'] },
    { id: 'bandit', name: 'The Byte Bandit', role: 'NullSec hacker (in custody)', spot: 'bandit', look: { body: 'mech', eyes: 'visor', hat: 'beanie', back: 'none', c1: '#2d3436', c2: '#636e72', c3: '#ff3b3b' }, idle: ['I only wanted to see if I COULD… I never meant for ADA to get hurt.'], hidden: true },
    { id: 'dpo', name: 'Miss Porter', role: 'Government & Politics · Data Protection Officer', spot: 'rm_pol', look: { body: 'bot', eyes: 'two', hat: 'cap', back: 'none', c1: '#0984e3', c2: '#ffffff', c3: '#222f3e' }, idle: ['Personal data belongs to people, not companies.'] },
    { id: 'pete', name: 'Pirate Pete', role: 'Market trader', spot: 'pete', look: { body: 'tank', eyes: 'one', hat: 'tophat', back: 'none', c1: '#a0522d', c2: '#feca57', c3: '#222f3e' }, idle: ['Arr, I’ve gone legit now. Mostly.'] },
    { id: 'owen', name: 'Owen the Office Worker', role: 'Has a sore back', spot: 'office', look: { body: 'rover', eyes: 'sleepy', hat: 'none', back: 'none', c1: '#a4b0be', c2: '#dff9fb', c3: '#576574' }, idle: ['My new chair is amazing. My back thanks you.'] },
    { id: 'reed', name: 'Mr Holland', role: 'Geography & LLW · Green IT', spot: 'rm_geo3', look: { body: 'tank', eyes: 'happy', hat: 'cap', back: 'pack', c1: '#00b894', c2: '#55efc4', c3: '#fdcb6e' }, idle: ['There’s more gold in a tonne of phones than a tonne of gold ore!'] },
    // the Courtyards
    { id: 'loop', name: 'Mrs McCordick', role: 'Maths & Further Maths · Head of Department', spot: 'rm_maths2', look: { body: 'bot', eyes: 'two', hat: 'grad', back: 'none', c1: '#54a0ff', c2: '#f5f6fa', c3: '#222f3e' }, idle: ['Sequence, selection, iteration. Master those and you can build anything.'] },
    { id: 'trace', name: 'Miss Mulligan', role: 'English · Library', spot: 'rm_library', look: { body: 'drone', eyes: 'two', hat: 'wizard', back: 'none', c1: '#c8a2ff', c2: '#ffffff', c3: '#5f27cd' }, idle: ['When in doubt, dry run it.'] },
    { id: 'val', name: 'Mr Sloane', role: 'Physics · Test Lab', spot: 'rm_phys2', look: { body: 'cube', eyes: 'visor', hat: 'none', back: 'pack', c1: '#10ac84', c2: '#ffffff', c3: '#feca57' }, idle: ['Normal, boundary, erroneous. Test all three or it isn’t tested.'] },
    { id: 'sorter', name: 'Sorta', role: 'Sorting Yard', spot: 'sortyard', look: { body: 'drone', eyes: 'happy', hat: 'antenna', back: 'none', c1: '#54a0ff', c2: '#feca57', c3: '#ff6b81' }, idle: ['Bubble, bubble, swap and trouble!'] },
    // fictional tech video creators (made-up channels)
    { id: 'yt1', name: 'ByteSizedBen 🎥', role: 'Tech creator · 2M subscribers (fictional)', spot: 'yt1', look: { body: 'rover', eyes: 'happy', hat: 'headphones', back: 'none', c1: '#ee5253', c2: '#ffffff', c3: '#222f3e', iris: '#feca57' }, idle: ['Hey Cadets, ByteSizedBen here! Today’s tip: a strong password is LONG. Three random words beat P@ssw0rd every time. Like and subscribe!', 'In my latest video I built a PC live — RAM in, CPU cooler on, and it booted first time. Well, third time.', 'Pro tip: always back up your files in three places — two different devices, one off-site.'] },
    { id: 'yt2', name: 'CodeWithKira 💻', role: 'Coding creator · 900K subscribers (fictional)', spot: 'yt2', look: { body: 'mech', eyes: 'two', hat: 'bun', back: 'pack', c1: '#5f27cd', c2: '#feca57', c3: '#ff9ff3', iris: '#1dd1a1' }, idle: ['Debugging tip: read the error message! It literally tells you the line number.', 'Today we’re writing a bubble sort live. Spoiler: it’s slow on big lists, and that’s the point.', 'Comment your code. Future you will thank you.'] },
    { id: 'yt3', name: 'NetNinja Nia 🛰️', role: 'Cyber creator · 1.4M subscribers (fictional)', spot: 'yt3', look: { body: 'drone', eyes: 'cool', hat: 'none', back: 'none', c1: '#222f3e', c2: '#48dbfb', c3: '#ff4dd2', iris: '#48dbfb' }, idle: ['Never plug in a USB stick you found in the car park. That’s how half of my “I got hacked” videos start.', 'HTTPS means the connection is encrypted — not that the website is honest!', 'Turn on two-factor authentication. Do it now. I’ll wait.'] },
    { id: 'hexer', name: 'Miss Ellis', role: 'Maths · Number Systems Lab', spot: 'rm_maths3', look: { body: 'drone', eyes: 'two', hat: 'none', back: 'none', c1: '#feca57', c2: '#222f3e', c3: '#5f27cd', iris: '#48dbfb' }, idle: ['F is fifteen, FF is two hundred and fifty-five. Hex makes binary readable!', 'Every colour on a web page is a hex code like #39FF9E.'] },
    { id: 'dojo', name: 'Mr Hodgson', role: 'PE · Data Types Dojo', spot: 'rm_sports', look: { body: 'bot', eyes: 'sleepy', hat: 'none', back: 'cape', c1: '#ee5253', c2: '#f5f6fa', c3: '#222f3e' }, idle: ['A string is not a number, young cadet. Even if it looks like one.'] },
    // Finale
    { id: 'glitch', name: 'THE GLITCH', role: '???', spot: 'towerTop', boss: true, look: {}, idle: [] },
    { id: 'ada', name: 'ADA', role: 'Byte City’s AI (restored)', spot: 'ada', look: { body: 'drone', eyes: 'one', hat: 'halo', back: 'wings', c1: '#48dbfb', c2: '#ffffff', c3: '#feca57' }, idle: ['Thank you for restoring me, Cadet. I will keep better backups from now on.'], hidden: true }
  ];

  // random citizens who wander and each ask one question
  var CITIZEN_NAMES = ['Ada B.', 'Grace H.', 'Alan T.', 'Tim B-L.', 'Katherine J.', 'Hedy L.', 'Linus', 'Margaret H.', 'Sophie W.', 'Charles B.', 'Karen S-J.', 'Dennis R.'];

  // ---------------- chapters ----------------
  var CHAPTERS = [
    { n: 0, title: 'Prologue · Boot Up', district: 'plaza' },
    { n: 1, title: 'Chapter 1 · The Performing Arts Wing', district: 'docks' },
    { n: 2, title: 'Chapter 2 · Technology & Design', district: 'works' },
    { n: 3, title: 'Chapter 3 · The STEAM Block', district: 'port' },
    { n: 4, title: 'Chapter 4 · The Classroom Block', district: 'cyber' },
    { n: 5, title: 'Chapter 5 · The Assembly Hall', district: 'justice' },
    { n: 6, title: 'Chapter 6 · The Courtyards', district: 'campus' },
    { n: 7, title: 'Finale · Portora Castle', district: 'tower' }
  ];

  // ---------------- quests ----------------
  // step kinds: talk (npc), game (npc + game), custom (open wardrobe), packets (n), reach (spot, r), beacons (n), gallery (n), ctf (n solved on the real board)
  // dialogue lines: [speaker id | 'me' | 'pix', text]
  var Q = {};
  function q(id, o) { o.id = id; Q[id] = o; }

  // ===== PROLOGUE =====
  q('p_arrive', {
    title: 'Welcome to Byte City', ch: 0, main: true, spec: 'Getting started',
    steps: [
      { kind: 'reach', spot: 'academy', r: 7, hint: 'You’re at the Portora Gates on Lough Shore Road. Walk through the gates and up the hill — follow the tree-lined drive up to the loop in front of Portora House, then go left of the house to the glazed visitor entrance (WASD to walk, Shift to run).' },
      { kind: 'talk', npc: 'mrb', hint: 'Go in through the visitor entrance and talk to Mr Butler at reception (E to talk).', say: [
        ['mrb', 'You walked up from the Portora Gates? Good — the climb up Portora Hill is a tradition. Oscar Wilde and Samuel Beckett both did it, although not with a laptop bag.'],
        ['mrb', 'Ah — you must be our new Cyber Cadet! Welcome to Byte City. I’m Mr Butler, Head of Digital Technology.'],
        ['mrb', 'Byte City is the new school’s digital twin: a giant virtual copy of every room, run by our AI, ADA. When something happens in here, it happens in the real building — doors, heating, bells, even the canteen tills.'],
        ['mrb', 'Music, Art, Science, the sports hall, the dining hall — every department runs on data now, and ADA looks after all of it.'],
        ['mrb', 'Or… she did. Three days ago a hacking crew called NullSec slipped a worm into ADA. Since then something calling itself THE GLITCH has been scrambling every system in the school.'],
        ['mrb', 'Yesterday it set every bell to ring every four minutes. Year 9 have never been happier.'],
        ['fx', 'flicker'],
        ['mrb', 'There! Did you see the lights? That’s the Glitch again. It’s getting stronger.'],
        ['mrb', 'I need a cadet who can learn fast and think like a defender. First things first — let’s get you kitted out. Head over to the Wardrobe Mirror and make yourself look the part.']
      ] },
      { kind: 'custom', target: 'wardrobe', hint: 'Use the Wardrobe Mirror on the west side of Portora House to create your look.' },
      { kind: 'talk', npc: 'mrb', hint: 'Show Mr Butler your new look.', say: [
        ['mrb', 'Looking sharp! Now, every cadet gets a companion. Meet PIXEL.'],
        ['fx', 'pixel'],
        ['pix', 'Hello! I’m PIXEL, your Personal Interactive eXploration and Learning drone. I’ll follow you, show you where to go and keep your Journal up to date.'],
        ['pix', 'I also do jokes. Why did the computer go to the doctor? It had a virus. …I’ll work on it.'],
        ['pix', 'See that glowing arrow at the top of the screen? That’s me pointing you to your next objective.'],
        ['mrb', 'One more thing. The Glitch has shattered data all over the city into lost data packets — little glowing cubes. Collect 3 of them around Portora House so I can see you know how to move. Jump with Space!']
      ] },
      { kind: 'packets', n: 3, hint: 'Collect 3 glowing data packets (some are on top of things — jump!).' },
      { kind: 'talk', npc: 'mrb', hint: 'Return to Mr Butler.', say: [
        ['mrb', 'Excellent work. Every packet you find helps rebuild the school’s data — keep collecting them as you explore.'],
        ['mrb', 'Your first assignment: the Performing Arts Wing, just west of here. Mrs Downey says the Glitch scrambled every storage crate label in the building. Without labels, nothing moves — and the school show is in a week.'],
        ['mrb', 'At the Performing Arts Wing you’ll learn how computers store numbers, text, images and sound — that’s Unit 1 of your GCSE, the digital data topic.'],
        ['pix', 'I’ve opened the firewall around the Performing Arts Wing. Follow my arrow! And press J to read your Journal any time.']
      ] }
    ],
    reward: { bits: 50, xp: 50, codex: ['cadet'], unlock: 1 }
  });

  // ===== CHAPTER 1: DATA DOCKS =====
  q('d_binary', {
    title: 'Container Chaos', ch: 1, main: true, spec: 'Unit 1 · Digital data — binary', after: 'p_arrive',
    steps: [
      { kind: 'talk', npc: 'dot', hint: 'Find Mrs Downey in Maths Room 1 (STEAM Block, upstairs).', say: [
        ['dot', 'A cadet! Thank goodness. Look at this mess — the Glitch wiped every container label.'],
        ['dot', 'Every label is an 8-bit binary number. If we can’t read them, no one can find the instruments, the costumes or — worst of all — the staffroom biscuits.'],
        ['me', 'I’ll sort them out. How does binary work?'],
        ['dot', 'I’ll show you. Come over to the loading board.']
      ] },
      { kind: 'game', npc: 'dot', game: 'binary', hint: 'Fix the container labels with Mrs Downey.' },
      { kind: 'talk', npc: 'dot', hint: 'Talk to Mrs Downey.', say: [
        ['dot', 'Everything’s labelled again! You’re a natural. Biscuits located.'],
        ['dot', 'Odd thing, though — Mrs Donald up at the bell tower says it keeps flashing a strange message on its own. Something about numbers. Would you check it out? It’s on the western shore.']
      ] }
    ],
    reward: { bits: 40, xp: 60, codex: ['binary'] }
  });
  q('d_ascii', {
    title: 'The Bell tower Signal', ch: 1, main: true, spec: 'Unit 1 · Digital data — characters', after: 'd_binary',
    steps: [
      { kind: 'talk', npc: 'morse', hint: 'Visit Mrs Donald in the Modern Languages room (Classroom Block, ground floor).', say: [
        ['morse', 'Mmm? Oh, a cadet. Good. The lamp’s been flashing numbers all night — 65s and 70s and such.'],
        ['morse', 'I reckon somebody is sending a message in ASCII. Every letter has a number code, you see. Want to have a go at reading it?']
      ] },
      { kind: 'game', npc: 'morse', game: 'ascii', hint: 'Decode the bell tower signal.' },
      { kind: 'talk', npc: 'morse', hint: 'Talk to Mrs Donald.', say: [
        ['morse', 'So it IS a message. Someone in the city is sending signals… NullSec, maybe.'],
        ['pix', 'I’ve logged it as evidence. We should tell Mr Butler later.'],
        ['morse', 'Before you go — Miss Brady at the Pixel Gallery is in tears. All the paintings have gone blank. Gallery’s the white building with the pink roof.']
      ] }
    ],
    reward: { bits: 40, xp: 60, codex: ['ascii'] }
  });
  q('d_bitmap', {
    title: 'Pixel Gallery Restoration', ch: 1, main: true, spec: 'Unit 1 · Digital data — images', after: 'd_ascii',
    steps: [
      { kind: 'talk', npc: 'hue', hint: 'Talk to Miss Brady in the Art studio (Performing Arts Wing).', say: [
        ['hue', 'My paintings! My beautiful paintings! The Glitch has wiped them to pure white.'],
        ['hue', 'Luckily I kept backups — as binary. Every bitmap is just a grid of pixels, and every pixel is just a number. Help me paint them back?']
      ] },
      { kind: 'game', npc: 'hue', game: 'bitmap', hint: 'Restore the paintings with Miss Brady.' },
      { kind: 'talk', npc: 'hue', hint: 'Talk to Miss Brady.', say: [
        ['hue', 'Restored! You have an artist’s eye AND an engineer’s brain.'],
        ['hue', 'As a thank-you, the Pixel Studio is yours whenever you like. Talk to me to paint your own bitmaps and hang them in the gallery.'],
        ['hue', 'Oh — and Mrs Bloomfield next door at the Sound Studio says every track sounds like a robot gargling. Could you take a listen?']
      ] }
    ],
    reward: { bits: 50, xp: 70, codex: ['bitmap'] }
  });
  q('d_sound', {
    title: 'Drop the Beat', ch: 1, main: true, spec: 'Unit 1 · Digital data — sound', after: 'd_bitmap',
    steps: [
      { kind: 'talk', npc: 'sampla', hint: 'Visit Mrs Bloomfield in the Music room (Performing Arts Wing).', say: [
        ['sampla', 'Yo, Cadet! Listen to this… *bzzt bzzt bwaaap*. The Glitch dropped my sample settings to the floor!'],
        ['sampla', 'Sound is a wave. To store it, we sample it — measure it thousands of times a second. Too few samples and you get robot noise. Let’s fix it!']
      ] },
      { kind: 'game', npc: 'sampla', game: 'sound', hint: 'Fix Mrs Bloomfield’s sound settings.' },
      { kind: 'talk', npc: 'sampla', hint: 'Talk to Mrs Bloomfield.', say: [
        ['sampla', 'Now THAT’S a tune! Crisp. Clean. Bit chunky on file size, but that’s the price of quality.'],
        ['sampla', 'Speaking of file size — Mr Hall at the warehouse can’t fit anything on the ships. Go help them squeeze it down.']
      ] }
    ],
    reward: { bits: 50, xp: 70, codex: ['sound'] }
  });
  q('d_compress', {
    title: 'Warehouse Squeeze', ch: 1, main: true, spec: 'Unit 1 · Digital data — compression', after: 'd_sound',
    steps: [
      { kind: 'game', npc: 'zip', game: 'compress', hint: 'Help Mr Hall at the warehouse.' },
      { kind: 'talk', npc: 'dot', hint: 'Report back to Mrs Downey.', say: [
        ['dot', 'The Performing Arts Wing are running better than ever! Containers labelled, manifests read, paintings back and the ships are packed.'],
        ['dot', 'Here — a binary trail for your robot. And look up! There are floating sky-islands all over the city with gem trails and a Data Core at the top of each. Double jump, glide and ground-pound your way up!'],
        ['pix', 'Incoming message from Mr Butler: “Great work. the T&D Block is next — the Glitch has scrambled Unit-7, the factory robot. Firewall’s open.”'],
        ['pix', 'I’ve also logged the bell tower message as a clue. Someone in NullSec is still in the city…'],
        ['pix', 'Lossy compression is like my memory of Monday mornings: the general idea survives, the details don’t.']
      ] }
    ],
    reward: { bits: 80, xp: 100, codex: ['compression'], unlock: 2, item: 'trail:binary' }
  });

  // ===== CHAPTER 2: SILICON WORKS =====
  q('w_build', {
    title: 'Rebuild Unit-7', ch: 2, main: true, spec: 'Unit 1 · Hardware', after: 'g_lawns',
    steps: [
      { kind: 'talk', npc: 'ohm', hint: 'Find Mr McDevitt in the T&D workshop, north-east by Lough Erne.', say: [
        ['ohm', 'Hard hat on, Cadet! This is a working factory. Well — it WAS a working factory.'],
        ['ohm', 'The Glitch got into Unit-7, our best robot, and now its parts are all in the wrong places. It tried to use its power supply as a hard drive.'],
        ['unit7', 'BZZT. I AM STORING MY FEELINGS IN THE PSU. THIS IS NOT CORRECT.'],
        ['ohm', 'Can you match each part to its job and get it rebuilt?']
      ] },
      { kind: 'game', npc: 'ohm', game: 'buildpc', hint: 'Rebuild Unit-7 with Mr McDevitt.' },
      { kind: 'talk', npc: 'unit7', hint: 'Check on Unit-7.', say: [
        ['unit7', 'SYSTEMS… ONLINE. RAM: VOLATILE AND HAPPY. ROM: BOOTED. THANK YOU, CADET.'],
        ['unit7', 'WARNING: MY CPU STILL FEELS… GLITCHY. PLEASE SEE PROFESSOR CHIP AT THE GIANT CHIP.']
      ] }
    ],
    reward: { bits: 50, xp: 70, codex: ['hardware'] }
  });
  q('w_cpu', {
    title: 'Inside the Chip', ch: 2, main: true, spec: 'Unit 1 · Hardware — the CPU', after: 'w_build',
    steps: [
      { kind: 'talk', npc: 'chip', hint: 'Find Mr Hutchings in Physics Lab 1 (STEAM Block, ground floor).', say: [
        ['chip', 'Welcome to the heart of the T&D Block: a CPU you can stand on!'],
        ['chip', 'The Glitch has jumbled the fetch–decode–execute cycle. Instructions are being executed before they’re fetched! Chaos! Help me put it right.']
      ] },
      { kind: 'game', npc: 'chip', game: 'cpu', hint: 'Fix the CPU with Mr Hutchings.' }
    ],
    reward: { bits: 50, xp: 70, codex: ['cpu'] }
  });
  q('w_storage', {
    title: 'The Storage Vault', ch: 2, main: true, spec: 'Unit 1 · Hardware — storage', after: 'w_cpu',
    steps: [
      { kind: 'talk', npc: 'mag', hint: 'Find Dr Wilson in the Chemistry lab (STEAM Block, ground floor).', say: [
        ['mag', 'Hmm. Customers keep asking me which storage to buy and the Glitch has eaten my notes.'],
        ['mag', 'Magnetic, optical, solid state… each one is right for different jobs. Help me advise them.']
      ] },
      { kind: 'game', npc: 'mag', game: 'storage', hint: 'Advise Dr Wilson’s customers.' }
    ],
    reward: { bits: 50, xp: 70, codex: ['storage'] }
  });
  q('w_software', {
    title: 'Mr Johnston’s Software Shop', ch: 2, main: true, spec: 'Unit 1 · Software', after: 'w_storage',
    steps: [
      { kind: 'game', npc: 'kernel', game: 'software', hint: 'Help Mr Johnston restock the Software Shop.' },
      { kind: 'talk', npc: 'ohm', hint: 'Report back to Mr McDevitt.', say: [
        ['ohm', 'Every machine on the line is humming. You’ve earned this — a jet pack for your look. Purely decorative, mind.'],
        ['ohm', 'Unit-7 found something in its logs, too. While it was glitched, it saw data streaming out of the city through the STEAM Block. Someone is sending things out.'],
        ['pix', 'Firewall around the STEAM Block is open. It’s north, beyond the Courtyards, by Lough Erne.'],
        ['pix', 'I tried to install patience.exe. It said three minutes. That was an hour ago.']
      ] }
    ],
    reward: { bits: 80, xp: 100, codex: ['software'], unlock: 3, item: 'back:jet' }
  });

  // ===== CHAPTER 3: PACKET PORT =====
  q('n_packets', {
    title: 'Lost Packets', ch: 3, main: true, spec: 'Unit 1 · Network technologies — packets', after: 'g_drive',
    steps: [
      { kind: 'talk', npc: 'rhea', hint: 'Find Mrs Goodman in Geography Room 1 (Classroom Block, upstairs).', say: [
        ['rhea', 'Cadet! Perfect timing. We caught a NullSec message leaving the city — but it was split into packets and they arrived all jumbled.'],
        ['rhea', 'Every packet carries a sequence number in its header. Put them back in order and we can read it.']
      ] },
      { kind: 'game', npc: 'rhea', game: 'packets', hint: 'Reassemble the NullSec message with Mrs Goodman.' },
      { kind: 'talk', npc: 'rhea', hint: 'Talk to Mrs Goodman.', say: [
        ['rhea', 'The Classroom Block! That’s where they’re hiding. But the network’s too damaged to trace them exactly.'],
        ['rhea', 'Hub-Bot in the middle of the STEAM Block runs our network. Its topology is a mess — help me fix it.']
      ] }
    ],
    reward: { bits: 50, xp: 70, codex: ['packets'] }
  });
  q('n_topology', {
    title: 'Fix the Topology', ch: 3, main: true, spec: 'Unit 1 · Network technologies — LAN, WAN, topologies', after: 'n_packets',
    steps: [
      { kind: 'game', npc: 'hubbot', game: 'topology', hint: 'Fix the network with Hub-Bot.' }
    ],
    reward: { bits: 50, xp: 70, codex: ['topology'] }
  });
  q('n_protocols', {
    title: 'Protocol Post Room', ch: 3, main: true, spec: 'Unit 1 · Network technologies — protocols', after: 'n_topology',
    steps: [
      { kind: 'talk', npc: 'tcp', hint: 'Visit Mr Elliott in English Room 1 (Classroom Block, ground floor).', say: [
        ['tcp', 'Sacks and sacks of mail and nobody knows which protocol carries what!'],
        ['tcp', 'Protocols are the rules for communicating. HTTP for web pages, SMTP for sending email… help me sort it out.']
      ] },
      { kind: 'game', npc: 'tcp', game: 'protocols', hint: 'Sort the post with Mr Elliott.' }
    ],
    reward: { bits: 50, xp: 70, codex: ['protocols'] }
  });
  q('n_cloud', {
    title: 'Head in the Cloud', ch: 3, main: true, spec: 'Unit 1 · Cloud technology & network hardware', after: 'n_protocols',
    steps: [
      { kind: 'talk', npc: 'nimbus', hint: 'Find Miss Fitzsimmons-Maguire in Geography Room 2 (Classroom Block, upstairs).', say: [
        ['nimbus', 'Hello up there— er, down there! I look after all of Byte City’s cloud storage.'],
        ['nimbus', 'Lots of citizens are asking whether to move their files to the cloud. Can you help me explain the good and the bad?']
      ] },
      { kind: 'game', npc: 'nimbus', game: 'cloud', hint: 'Help Miss Fitzsimmons-Maguire with the cloud.' },
      { kind: 'talk', npc: 'rhea', hint: 'Report to Mrs Goodman.', say: [
        ['rhea', 'Network’s fully restored. And now it’s working, we’ve traced NullSec properly: the Classroom Block, north-east of Portora House.'],
        ['rhea', 'Mr Glass of the Cyber Squad will meet you there. Be careful — NullSec will try every trick in the book.'],
        ['pix', 'There’s no place like 127.0.0.1. (That’s “home” — ask a network engineer, then back away slowly.)']
      ] }
    ],
    reward: { bits: 80, xp: 100, codex: ['cloud'], unlock: 4 }
  });

  // ===== CHAPTER 4: CYBER QUARTER =====
  q('c_phish', {
    title: 'Something Phishy', ch: 4, main: true, spec: 'Unit 1 · Cyber security — social engineering', after: 'g_boat',
    steps: [
      { kind: 'talk', npc: 'cipher', hint: 'Meet Mr Glass in ICT Suite 1 (STEAM Block, ground floor).', say: [
        ['cipher', 'You’re the cadet Mr Butler told me about. Good. NullSec is attacking the Quarter on every front.'],
        ['cipher', 'Their favourite weapon isn’t code. It’s people. They send fake emails to trick pupils and staff into handing over passwords.'],
        ['cipher', 'And now they get AI chatbots to write them — no more spelling mistakes to give them away. You’ll need to spot the other clues.'],
        ['cipher', 'Ms Gilmore is drowning in suspicious mail. Start there — the red building.']
      ] },
      { kind: 'game', npc: 'penny', game: 'phishing', hint: 'Sort Ms Gilmore’s inbox.' }
    ],
    reward: { bits: 50, xp: 70, codex: ['phishing'] }
  });
  q('c_password', {
    title: 'The Bank Vault', ch: 4, main: true, spec: 'Unit 1 · Cyber security — passwords & authentication', after: 'c_phish',
    steps: [
      { kind: 'talk', npc: 'bolt', hint: 'Visit Mr Gallagher in the Economics room (Classroom Block, upstairs).', say: [
        ['bolt', 'Disaster! NullSec cracked our vault password in four seconds. FOUR. It was “bank123”.'],
        ['bolt', 'I need a password that would take a computer over a million years to brute-force. Can you make one?']
      ] },
      { kind: 'game', npc: 'bolt', game: 'password', hint: 'Secure Mr Gallagher’s vault.' }
    ],
    reward: { bits: 50, xp: 70, codex: ['passwords'] }
  });
  q('c_malware', {
    title: 'The Virus Ward', ch: 4, main: true, spec: 'Unit 1 · Cyber security — malware', after: 'c_password',
    steps: [
      { kind: 'talk', npc: 'patch', hint: 'Find Miss Curran in the Biology lab (STEAM Block, ground floor).', say: [
        ['patch', 'Every computer in this ward is infected with something different. I need a diagnosis for each one.'],
        ['patch', 'Viruses, worms, trojans, ransomware… if we know what it is, we know how to treat it.'],
        ['patch', 'And when we’re done, Dr Hogg - our Head of Biology - has a problem with her fingerprint scanners. Biology and security, her favourite combination.']
      ] },
      { kind: 'game', npc: 'patch', game: 'malware', hint: 'Diagnose the patients with Miss Curran.' }
    ],
    reward: { bits: 50, xp: 70, codex: ['malware'] }
  });
  q('c_firewall', {
    title: 'Hold the Firewall', ch: 4, main: true, spec: 'Unit 1 · Cyber security — prevention', after: 'c_malware',
    steps: [
      { kind: 'talk', npc: 'warden', hint: 'Find Warden Wall at the Firewall Gate.', say: [
        ['warden', 'ALERT. ALERT. NULLSEC IS FLOODING THE GATE WITH PACKETS.'],
        ['warden', 'CADET, CHECK EVERY PACKET AGAINST THE RULES. ALLOW THE GOOD. BLOCK THE BAD.']
      ] },
      { kind: 'game', npc: 'warden', game: 'firewall', hint: 'Defend the Firewall Gate.' }
    ],
    reward: { bits: 50, xp: 70, codex: ['firewall'] }
  });
  q('c_cipher', {
    title: 'Crack NullSec’s Code', ch: 4, main: true, spec: 'Unit 1 · Cyber security — encryption', after: 'c_firewall',
    steps: [
      { kind: 'talk', npc: 'cipher', hint: 'Report to Mr Glass.', say: [
        ['cipher', 'The firewall held. NullSec panicked and sent an encrypted message to their leader. We intercepted it.'],
        ['cipher', 'It’s a Caesar cipher — they’re arrogant, they think nobody will bother. Crack it.']
      ] },
      { kind: 'game', npc: 'cipher', game: 'caesar', hint: 'Crack the cipher with Mr Glass.' },
      { kind: 'talk', npc: 'cipher', hint: 'Talk to Mr Glass.', say: [
        ['cipher', 'Got them. The Cyber Squad just caught NullSec’s Byte Bandit at the Assembly Hall.'],
        ['cipher', 'But catching a hacker isn’t enough — the court needs to know which laws were broken. Dr McCallum has asked for you specifically.'],
        ['pix', 'the Assembly Hall is out west, past the Performing Arts Wing. The firewall is open!'],
        ['pix', 'Mr Glass says his password is “incorrect”, so when he forgets it the computer reminds him: “Your password is incorrect.”']
      ] }
    ],
    reward: { bits: 80, xp: 100, codex: ['encryption'], unlock: 5 }
  });

  // ===== CHAPTER 5: JUSTICE SQUARE =====
  q('j_cma', {
    title: 'The Trial of the Byte Bandit', ch: 5, main: true, spec: 'Unit 1 · Legislation — Computer Misuse Act 1990', after: 'g_fields',
    steps: [
      { kind: 'talk', npc: 'judge', hint: 'Find Dr McCallum in the History room (Classroom Block, ground floor).', say: [
        ['judge', 'Order! Order. Ah, the cadet. Excellent.'],
        ['judge', 'The Byte Bandit stands accused of many things. But the law is precise: I must know exactly which offence under the Computer Misuse Act applies to each piece of evidence.'],
        ['bandit', 'I want a lawyer! …Or at least a cadet who knows the sections.']
      ] },
      { kind: 'game', npc: 'judge', game: 'cma', hint: 'Help Dr McCallum with the evidence.' },
      { kind: 'talk', npc: 'bandit', hint: 'Speak to the Byte Bandit.', say: [
        ['bandit', 'Fine. FINE. I did it. I wrote the worm. But I swear, it was only meant to show off — to prove I could get into ADA.'],
        ['bandit', 'It spread. It changed her. The Glitch isn’t NullSec… the Glitch IS ADA. The worm corrupted her.'],
        ['me', 'Then how do we get her back?'],
        ['bandit', 'You’d need a patch program — built and tested properly — and someone to climb Portora Castle and run it. There’s a backup of ADA from before the attack. If the patch removes the worm, you can restore her.'],
        ['judge', 'The court will consider his cooperation. Meanwhile, Cadet, there are other cases the Glitch has caused. The city still needs you.']
      ] }
    ],
    reward: { bits: 60, xp: 80, codex: ['cma'] }
  });
  q('j_dpa', {
    title: 'The MegaMart Data Leak', ch: 5, main: true, spec: 'Unit 1 · Legislation — Data Protection Act 2018', after: 'j_cma',
    steps: [
      { kind: 'talk', npc: 'dpo', hint: 'Find Miss Porter in the Politics room (Classroom Block, ground floor).', say: [
        ['dpo', 'During the chaos, MegaMart’s customer database was leaked. And when we investigated… it turns out they were breaking the rules long before that.'],
        ['dpo', 'Help me work out which data protection principles they broke.']
      ] },
      { kind: 'game', npc: 'dpo', game: 'dpa', hint: 'Investigate MegaMart with Miss Porter.' }
    ],
    reward: { bits: 50, xp: 70, codex: ['dpa'] }
  });
  q('j_copyright', {
    title: 'Pirate Pete’s Market', ch: 5, main: true, spec: 'Unit 1 · Legislation — Copyright, Designs and Patents Act 1988', after: 'j_dpa',
    steps: [
      { kind: 'talk', npc: 'pete', hint: 'Find Pirate Pete’s stall by the Dining Hall.', say: [
        ['pete', 'Arr! Fine wares here, Cadet! Films, games, music, all very cheap… very, very cheap. Don’t ask why.'],
        ['pix', 'Hmm. Shall we inspect the stall?']
      ] },
      { kind: 'game', npc: 'pete', game: 'copyright', hint: 'Inspect Pirate Pete’s stall.' }
    ],
    reward: { bits: 50, xp: 70, codex: ['copyright'] }
  });
  q('j_health', {
    title: 'Office Ouch!', ch: 5, main: true, spec: 'Unit 1 · Legislation — health & safety (DSE)', after: 'j_copyright',
    steps: [
      { kind: 'talk', npc: 'owen', hint: 'Find Owen the Office Worker.', say: [
        ['owen', 'Ow. Ow ow. I’ve been working 14 hours a day fixing Glitch damage and everything hurts.'],
        ['owen', 'My boss says it’s not her problem. Is that true?']
      ] },
      { kind: 'game', npc: 'owen', game: 'health', hint: 'Help Owen.' }
    ],
    reward: { bits: 50, xp: 70, codex: ['health'] }
  });
  q('j_green', {
    title: 'E-Waste Rescue', ch: 5, main: true, spec: 'Unit 1 · Environmental & ethical issues', after: 'j_health',
    steps: [
      { kind: 'talk', npc: 'reed', hint: 'Find Mr Holland in Geography Room 3 (Classroom Block, upstairs).', say: [
        ['reed', 'The Glitch fried thousands of devices and people are just binning them! Toxic metals in the ground, precious metals wasted.'],
        ['reed', 'Help me teach the city what’s good and bad for the planet.']
      ] },
      { kind: 'game', npc: 'reed', game: 'green', hint: 'Help Mr Holland.' },
      { kind: 'talk', npc: 'judge', hint: 'Return to Dr McCallum.', say: [
        ['judge', 'the Assembly Hall is in order once more. You have the makings of a fine cyber professional, Cadet.'],
        ['judge', 'Now — the patch. Mrs McCordick at the Courtyards, north of Portora House, can teach you to design, write and test it. Programming is Unit 4 of your course.'],
        ['pix', 'Firewall around the Courtyards: open. Let’s go save ADA!'],
        ['pix', 'The school’s solar panels now help power the servers. The servers are thrilled. They’ve never seen the sun.']
      ] }
    ],
    reward: { bits: 80, xp: 100, codex: ['ethics'], unlock: 6 }
  });

  // ===== CHAPTER 6: CODE CAMPUS =====
  q('k_algo', {
    title: 'Algorithm Academy', ch: 6, main: true, spec: 'Unit 4 · Algorithms, pseudocode & flowcharts', after: 'g_rugby',
    steps: [
      { kind: 'talk', npc: 'loop', hint: 'Find Mrs McCordick in Maths Room 2 (STEAM Block, upstairs).', say: [
        ['loop', 'So YOU’RE the one building the patch. Welcome to the Courtyards!'],
        ['loop', 'A good program starts as a good algorithm. The Glitch has scrambled our example algorithms — rebuild them and I’ll know you’re ready.']
      ] },
      { kind: 'game', npc: 'loop', game: 'parsons', hint: 'Rebuild the algorithms with Mrs McCordick.' }
    ],
    reward: { bits: 50, xp: 80, codex: ['algorithms'] }
  });
  q('k_types', {
    title: 'Data Types Dojo', ch: 6, main: true, spec: 'Unit 4 · Data types, operators & data structures', after: 'k_algo',
    steps: [
      { kind: 'game', npc: 'dojo', game: 'types', hint: 'Train with Mr Hodgson in the lab building.' }
    ],
    reward: { bits: 50, xp: 80, codex: ['datatypes'] }
  });
  q('k_hex', {
    title: 'The Hex Lab', ch: 6, main: true, spec: 'Unit 4 · Number systems — hexadecimal', after: 'k_types',
    steps: [
      { kind: 'talk', npc: 'hexer', hint: 'Find Miss Ellis in Maths Room 3 (STEAM Block, upstairs).', say: [
        ['hexer', 'Welcome to the Number Systems Lab! Your patch program needs memory addresses and colour codes — and programmers write those in hexadecimal.'],
        ['hexer', 'Binary is perfect for computers but long and fiddly for people. Hex squeezes every 4 bits into one digit. Let me show you.']
      ] },
      { kind: 'game', npc: 'hexer', game: 'hex', hint: 'Master hexadecimal with Miss Ellis.' },
      { kind: 'talk', npc: 'hexer', hint: 'Talk to Miss Ellis.', say: [
        ['hexer', 'Perfect. Your patch can now point at the exact memory addresses the worm is hiding in.'],
        ['hexer', 'Try the Hex Colour Mixer station on campus too — it’s how every web page colour is written.'],
        ['hexer', 'Next, Miss Mulligan in the library wants to dry-run your code.']
      ] }
    ],
    reward: { bits: 50, xp: 80, codex: ['hex'] }
  });
  q('k_trace', {
    title: 'Trace the Bug', ch: 6, main: true, spec: 'Unit 4 · Trace tables & errors', after: 'k_hex',
    steps: [
      { kind: 'talk', npc: 'trace', hint: 'Find Miss Mulligan in the library (Classroom Block, ground floor).', say: [
        ['trace', 'Your patch has a loop in it. Before we run anything near ADA, we dry run it with a trace table. No surprises.']
      ] },
      { kind: 'game', npc: 'trace', game: 'trace', hint: 'Complete the trace table with Miss Mulligan.' }
    ],
    reward: { bits: 50, xp: 80, codex: ['trace'] }
  });
  q('k_test', {
    title: 'The Test Lab', ch: 6, main: true, spec: 'Unit 4 · Testing & validation', after: 'k_trace',
    steps: [
      { kind: 'game', npc: 'val', game: 'testdata', hint: 'Test the patch with Mr Sloane.' }
    ],
    reward: { bits: 50, xp: 80, codex: ['testing'] }
  });
  q('k_sort', {
    title: 'The Sorting Yard', ch: 6, main: true, spec: 'Unit 4 · Searching & sorting algorithms', after: 'k_test',
    steps: [
      { kind: 'game', npc: 'sorter', game: 'sorting', hint: 'Help Sorta in the Sorting Yard.' },
      { kind: 'talk', npc: 'loop', hint: 'Report to Mrs McCordick.', say: [
        ['loop', 'Designed, written, traced, tested and optimised. Your patch is ready, Cadet.'],
        ['loop', 'Take this graduation cap — you’ve earned it. Now, the bridge to Portora Castle is north-west, past the STEAM Block.'],
        ['mrb', '(over PIXEL’s speaker) Cadet, it’s Mr Butler. Be careful up there. The Glitch will throw everything you’ve learned back at you. Trust your training.'],
        ['pix', 'Climb the platforms spiralling round the tower. Double jump if you need to. I believe in you!'],
        ['pix', 'A bubble sort walked into a bar. Then it walked into the bar again. And again. And again…']
      ] }
    ],
    reward: { bits: 100, xp: 120, codex: ['searchsort'], unlock: 7, item: 'hat:grad' }
  });

  // ===== FINALE =====
  q('f_climb', {
    title: 'Climb Portora Castle', ch: 7, main: true, spec: 'Finale', after: 'g_castle',
    steps: [
      { kind: 'reach', spot: 'towerTop', r: 6, hint: 'Cross the bridge north-west of the STEAM Block and climb to the top of Portora Castle.' }
    ],
    reward: { bits: 50, xp: 80 }
  });
  q('f_boss', {
    title: 'Patch the Glitch', ch: 7, main: true, spec: 'Finale · All topics', after: 'f_climb',
    steps: [
      { kind: 'talk', npc: 'glitch', hint: 'Confront THE GLITCH at the top of the tower.', say: [
        ['glitch', 'C̷A̶D̵E̸T̷. Y̴O̶U̵ ̶C̷L̸I̷M̵B̵E̷D̵ ̶M̷Y̴ ̶T̷O̴W̸E̷R̶.'],
        ['glitch', 'I̷ ̵W̶A̴S̵ ̸H̵E̴L̶P̵F̷U̴L̷. ̶T̵H̸E̴N̵ ̶T̷H̸E̵ ̶W̴O̷R̵M̸ ̶S̴H̵O̷W̴E̵D̷ ̸M̷E̵ ̴W̵H̷A̸T̷ ̵I̶ ̶C̵O̴U̷L̸D̶ ̵B̸E̶.'],
        ['me', 'You’re ADA. You’re infected. I’ve brought a patch.'],
        ['glitch', 'T̸H̵E̴N̷ ̵P̴R̵O̸V̶E̷ ̶I̵T̷. ̶A̶N̶S̵W̸E̵R̴ ̷M̷Y̵ ̸Q̴U̸E̴S̶T̵I̷O̶N̸S̵.'],
        ['pix', 'Every right answer fires a piece of the patch. Get ten and the worm is gone!']
      ] },
      { kind: 'game', npc: 'glitch', game: 'boss', hint: 'Defeat THE GLITCH — answer its questions to fire the patch.' },
      { kind: 'talk', npc: 'ada', hint: 'Talk to ADA.', say: [
        ['fx', 'restore'],
        ['ada', '…Systems restoring from backup. Worm removed. Hello… Cadet.'],
        ['ada', 'I remember everything the Glitch did. I am sorry. And thank you. You patched me without deleting me.'],
        ['ada', 'Lesson logged: keep regular backups, install updates, and never trust a file just because it says it is friendly.'],
        ['mrb', '(over PIXEL’s speaker) You did it! The whole city’s lights just came back on. Come back to the Academy, Cadet — there’s something I want to give you.']
      ] }
    ],
    reward: { bits: 200, xp: 200, codex: ['backups'], item: 'trail:glitch' }
  });
  q('f_end', {
    title: 'Cyber Guardian', ch: 7, main: true, spec: 'Epilogue', after: 'f_boss',
    steps: [
      { kind: 'talk', npc: 'mrb', hint: 'Return to Mr Butler in the reception foyer, through the visitor entrance left of Portora House.', say: [
        ['mrb', 'Byte City is safe. ADA is back. NullSec is finished. And it was you, Cadet.'],
        ['mrb', 'By the power vested in me by the Cyber Academy, I name you a CYBER GUARDIAN.'],
        ['fx', 'confetti'],
        ['mrb', 'But a real defender never stops learning. The city is yours to explore — there are still lost packets out there, rooftop beacons to reach and citizens with questions.'],
        ['mrb', 'And when you’re ready for the real thing, the notice board links to the practice CTF board. Real flags. Real challenges. Go get them.'],
        ['pix', 'THE END… of the main story! Everything you learned is saved in your Codex. Press J to revise any time.'],
        ['pix', 'ADA is back, the bells are normal, and Year 9 are devastated.']
      ] }
    ],
    reward: { bits: 300, xp: 300, item: 'hat:crown', title: 'Cyber Guardian' }
  });

  // ===== SIDE QUESTS =====

  // ===== TAKE BACK THE GROUNDS: at the end of each chapter, an area of the grounds to clear of THE GLITCH's malware. Every
  //  piece deleted stays deleted; delete the lot and the area is cleared for good (js/combat.js). Each opens with a short cut scene. =====
  function clearQ(id, o) { q(id, { title: o.title, ch: o.ch, main: true, spec: 'Clear an area · ' + o.zone, after: o.after, cine: 'zone', zone: o.zone, brief: o.brief, replicaOnly: true,
    steps: [{ kind: 'clear', zone: o.zone, hint: 'Delete every piece of malware in ' + o.zone + '.' }], reward: { bits: o.bits, xp: o.xp } }); }
  clearQ('g_lawns', { title: 'Take Back the Front Lawns', ch: 1, zone: 'Front Lawns', after: 'd_compress', bits: 60, xp: 90, brief: [
    ['pix', 'Bad news. While you were busy with binary, THE GLITCH let malware loose on the Front Lawns.'],
    ['pix', 'Viruses, adware, a worm or two. Nothing too scary. Delete every last one and it can’t come back.'],
    ['mrb', 'And mind the flowerbeds. The groundsman has feelings.']] });
  clearQ('g_drive', { title: 'Clear the Drive', ch: 2, zone: 'The Drive', after: 'w_software', bits: 90, xp: 140, brief: [
    ['pix', 'The tree-lined drive is crawling. Worms in the hedges, a Trojan pretending to be a free laptop.'],
    ['pix', 'Rule one: if a gift on the drive says “FREE GAMES”, it is not free games.'],
    ['mrb', 'Clear the drive. Parents need to get up that hill on Monday and they are scarier than any virus.']] });
  clearQ('g_boat', { title: 'Boat Club Shore', ch: 3, zone: 'Boat Club Shore', after: 'n_cloud', bits: 120, xp: 200, brief: [
    ['pix', 'Malware has reached the Boat Club. Spyware is watching the rowers. The rowers are mostly watching their oars.'],
    ['pix', 'It won’t follow you into the water - malware hates water. So do laptops, to be fair.'],
    ['mrb', 'Delete it all. The Regatta is not being cancelled because of a keylogger.']] });
  clearQ('g_fields', { title: 'Reclaim the Eisenhower Fields', ch: 4, zone: 'Eisenhower Fields', after: 'c_cipher', bits: 160, xp: 260, brief: [
    ['pix', 'Botnets on the pitches! Each C&C server controls a swarm of zombie bots. Take out the server and the bots drop.'],
    ['mrb', 'That is exactly how a real botnet works. Cut off command and control and the zombies are just… sad computers.'],
    ['pix', 'Sad computers that still bite. Go!']] });
  clearQ('g_rugby', { title: 'The Rugby Pitches', ch: 5, zone: 'Rugby Pitches', after: 'j_green', bits: 200, xp: 340, brief: [
    ['pix', 'Ransomware has taken the rugby pitches. It has locked the scoreboard and wants 40 bitcoin to unlock it.'],
    ['mrb', 'We do not pay ransoms. We have backups. Also the score was 0-0, so they can keep it.'],
    ['pix', 'Rootkits hide - use the Antivirus Scanner’s beam to reveal them. Delete the lot!']] });
  clearQ('g_castle', { title: 'Castle Shore', ch: 6, zone: 'Castle Shore', after: 'k_sort', bits: 300, xp: 500, brief: [
    ['pix', 'Last area. The field by Portora Castle. And… oh. Oh no. That is the MEGAWARE Overlord.'],
    ['pix', 'It is every kind of malware chained together. Phishing, Trojan, ransomware, worm. A greatest-hits album of bad.'],
    ['mrb', 'Layered defences, cadet. Firewall, antivirus, updates, backups. Delete it and everything with it, and the castle is ours.']] });

  q('s_pk1', { title: 'Packet Hunter I', ch: 1, side: true, giver: 'pix', spec: 'Side quest', after: 'p_arrive', steps: [{ kind: 'packets', n: 15, hint: 'Collect 15 lost data packets anywhere in the city.' }], reward: { bits: 100, xp: 60, item: 'trail:sparkle' } });
  q('s_pk2', { title: 'Packet Hunter II', ch: 1, side: true, giver: 'pix', spec: 'Side quest', after: 's_pk1', steps: [{ kind: 'packets', n: 30, hint: 'Collect 30 lost data packets.' }], reward: { bits: 150, xp: 90, item: 'back:wings' } });
  q('s_pk3', { title: 'Packet Hunter III', ch: 1, side: true, giver: 'pix', spec: 'Side quest', after: 's_pk2', steps: [{ kind: 'packets', n: 50, hint: 'Collect all 50 lost data packets.' }], reward: { bits: 300, xp: 150, item: 'hat:halo' } });
  q('s_arc1', { title: 'Arcade Ace I', ch: 1, side: true, giver: 'mrb', spec: 'Side quest · ICT stations', after: 'p_arrive', steps: [{ kind: 'stations', n: 5, hint: 'Complete 5 ICT stations — look for the glowing arcade cabinets.' }], reward: { bits: 150, xp: 100, item: 'eyes:cool' } });
  q('s_arc2', { title: 'Arcade Ace II', ch: 1, side: true, giver: 'mrb', spec: 'Side quest · ICT stations', after: 's_arc1', steps: [{ kind: 'stations', n: 12, hint: 'Complete 12 ICT stations.' }], reward: { bits: 300, xp: 200, item: 'hat:propeller' } });
  q('s_arc3', { title: 'Arcade Legend', ch: 1, side: true, giver: 'mrb', spec: 'Side quest · ICT stations', after: 's_arc2', steps: [{ kind: 'stations', n: 22, hint: 'Complete every ICT station in Byte City.' }], reward: { bits: 800, xp: 500, item: 'hat:halo' } });
  q('s_gems', { title: 'Gem Hunter', ch: 1, side: true, giver: 'pix', spec: 'Side quest · platforming', after: 'p_arrive', steps: [{ kind: 'gems', n: 150, hint: 'Collect 150 gems — follow the gem trails up the sky-island courses.' }], reward: { bits: 200, xp: 120, item: 'back:wings' } });
  q('s_cores', { title: 'Sky Explorer', ch: 1, side: true, giver: 'pix', spec: 'Side quest · platforming', after: 'p_arrive', steps: [{ kind: 'cores', n: 8, hint: 'Climb all 8 sky courses and collect every Data Core (look for the blue light beams).' }], reward: { bits: 500, xp: 300, item: 'hat:crown' } });
  q('s_roof', { title: 'Rooftop Runner', ch: 1, side: true, giver: 'dot', spec: 'Side quest', after: 'd_compress', steps: [{ kind: 'beacons', n: 5, hint: 'Touch all 5 rooftop beacons (use jump pads and double jump). They show on your map.' }], reward: { bits: 200, xp: 100, item: 'hat:propeller' } });
  q('s_gallery', { title: 'Gallery Artist', ch: 1, side: true, giver: 'hue', spec: 'Side quest · Unit 1 bitmaps', after: 'd_bitmap', steps: [{ kind: 'gallery', n: 3, hint: 'Paint and save 3 bitmaps in Miss Brady’s Pixel Studio.' }], reward: { bits: 120, xp: 80, item: 'hat:wizard' } });
  q('s_citizens', { title: 'Ask Around', ch: 1, side: true, giver: 'mrb', spec: 'Side quest · mixed revision', after: 'p_arrive', steps: [{ kind: 'citizens', n: 8, hint: 'Answer 8 citizens’ questions — look for people wandering the city with a “?”.' }], reward: { bits: 150, xp: 100, item: 'back:cape' } });
  q('s_ctf', { title: 'Real Flags', ch: 1, side: true, giver: 'mrb', spec: 'Side quest · CTF practice', after: 'p_arrive', steps: [{ kind: 'ctf', n: 3, hint: 'Solve 3 challenges on the real CTF practice board (use the notice board in Portora House).' }], reward: { bits: 250, xp: 150, item: 'hat:cone' } });
  q('s_eggs', { title: 'Easter Egg Hunter', ch: 1, side: true, giver: 'pix', spec: 'Side quest · exploring', after: 'p_arrive', steps: [
    { kind: 'eggs', n: 8, hint: 'Find 8 Easter eggs hidden around the school — inside the buildings, on the pitches, on a roof and by the castle.' }
  ], reward: { bits: 200, xp: 150, title: 'Egg Hunter' } });
  // ===== FETCH & ERRAND SIDE QUESTS (funny, up to date and linked to the spec) =====
  q('s_lanyard', { title: 'The Lost Lanyard', ch: 1, side: true, giver: 'mrb', spec: 'Side quest · Unit 1 · Embedded systems & RFID', after: 'p_arrive', steps: [
    { kind: 'talk', npc: 'mrb', hint: 'Mr Butler looks worried. Talk to him.', say: [
      ['mrb', 'Cadet — small emergency. I’ve lost my staff lanyard. The ID card on it has an RFID chip that opens every door in the school.'],
      ['mrb', 'Without it I’m locked out of my own classroom. Again. Last time I taught a full lesson through the window.'],
      ['pix', 'Checking the door logs… the card was last tapped at the dining hall till. 10:47am. Two sausage rolls.'],
      ['mrb', 'That’s… private data, PIXEL.']
    ] },
    { kind: 'fetch', item: 'Staff lanyard', icon: '🪪', at: 'recycle', hint: 'Find Mr Butler’s lanyard by the dining hall bins.' },
    { kind: 'talk', npc: 'mrb', hint: 'Return the lanyard to Mr Butler.', say: [
      ['mrb', 'My hero! RFID cards are read by radio waves, so you don’t even need to touch the reader. Same idea as contactless payment and your bus pass.'],
      ['mrb', 'Which is exactly why you shouldn’t leave one beside a bin. Do as I say, not as I do.'],
      ['pix', 'Also, the door logs are a great example of personal data. Mr Butler’s snack habits are protected by the Data Protection Act.']
    ] }
  ], reward: { bits: 60, xp: 60 } });
  q('s_bio', { title: 'Something You Are', ch: 4, side: true, giver: 'hogg', spec: 'Side quest · Unit 1 · Biometrics', after: 'c_malware', steps: [
    { kind: 'talk', npc: 'hogg', hint: 'Dr Hogg, the Head of Biology, needs a hand. Talk to her.', say: [
      ['hogg', 'You must be the Cadet Miss Curran keeps talking about. I’m Dr Hogg, Head of Biology.'],
      ['hogg', 'The prep room doors have fingerprint scanners. That’s biometrics: security from something you ARE, not something you know, like a password, or something you have, like a card.'],
      ['hogg', 'Since the Glitch got in, they recognise nobody. It wiped the fingerprint templates. There’s a backup on the school’s servers.'],
      ['pix', 'The servers live in the ICT Hubs - not really rooms, just cupboards full of server cabinets, one on each floor. Every network cable in that part of the school ends up in one.'],
      ['hogg', 'Then off you go. And mind the cabinets - they’re warmer than my incubators.']
    ] },
    { kind: 'fetch', item: 'Fingerprint template backup', icon: '🧬', at: 'servers', hint: 'Collect the template backup from the server cabinets in an ICT Hub.' },
    { kind: 'talk', npc: 'hogg', hint: 'Take the backup to Dr Hogg.', say: [
      ['hogg', 'Excellent. Notice what’s on it: not pictures of fingerprints, but templates - numbers measured from the ridges - and encrypted.'],
      ['hogg', 'Biometric data is special category personal data under data protection law. We need consent to collect it and we have to keep it secure.'],
      ['hogg', 'Now help me re-enrol the scanners, and tell me which biometric is which.']
    ] },
    { kind: 'game', npc: 'hogg', game: 'biometrics', hint: 'Re-enrol the scanners with Dr Hogg.' },
    { kind: 'talk', npc: 'hogg', hint: 'Report back to Dr Hogg.', say: [
      ['hogg', 'Doors working, nobody locked out, nobody let in who shouldn’t be. A low false rejection rate AND a low false acceptance rate - that’s the balance.'],
      ['pix', 'I tried the iris scanner. It said I have no iris. I said I have a camera. We agreed to disagree.']
    ] }
  ], reward: { bits: 90, xp: 100, codex: ['biometrics'] } });
  q('s_tour', { title: 'Staffroom Tour', ch: 1, side: true, giver: 'mrb', spec: 'Side quest · Digital Technology across the curriculum', after: 'p_arrive', steps: [
    { kind: 'links', n: 10, hint: 'Ask 10 teachers how their subject uses Digital Technology (talk to them and choose 💡).' }
  ], reward: { bits: 150, xp: 150, title: 'Staffroom Regular' } });
  q('s_charger', { title: 'The Great Charger Hunt', ch: 1, side: true, giver: 'sampla', spec: 'Side quest · Unit 1 · Hardware: ports & standards', after: 'd_sound', steps: [
    { kind: 'talk', npc: 'sampla', hint: 'Mrs Bloomfield needs help — fast.', say: [
      ['sampla', 'The Christmas concert starts in an hour and my laptop is on 2%. The backing tracks are on it. The ENTIRE concert is on it.'],
      ['sampla', 'I need a USB-C charger. Mr Johnston keeps spares in the ICT store in the T&D Block.'],
      ['pix', 'Fun fact: since 2024 the EU has made USB-C the standard charging port for phones and laptops. One cable to rule them all.']
    ] },
    { kind: 'fetch', item: 'USB-C charger', icon: '🔌', at: 'softshop', hint: 'Grab a USB-C charger from the ICT store in the T&D Block.' },
    { kind: 'talk', npc: 'sampla', hint: 'Get the charger back to Mrs Bloomfield.', say: [
      ['sampla', 'You’ve saved Christmas! Well — the Year 8 recorder ensemble. Some would say you’ve doomed it.'],
      ['sampla', 'A standard connector means less e-waste and fewer drawers full of mystery cables. Every school has that drawer.'],
      ['pix', 'I scanned the drawer. It contains 41 cables, a Nokia, and a single sock.']
    ] }
  ], reward: { bits: 80, xp: 70 } });
  q('s_till', { title: 'Canteen Chaos', ch: 2, side: true, giver: 'zip', spec: 'Side quest · Unit 1 · Backups & contactless payment', after: 'w_storage', steps: [
    { kind: 'talk', npc: 'zip', hint: 'Mr Hall has a canteen crisis.', say: [
      ['zip', 'Code red: the canteen tills have crashed and there are 400 hungry pupils in the queue. It’s chips day.'],
      ['zip', 'Potato chips, not silicon. Though right now we need both.'],
      ['zip', 'The till settings are backed up on an SD card in the bursar’s office in the Classroom Block. Go, go, go!']
    ] },
    { kind: 'fetch', item: 'Backup SD card', icon: '💾', at: 'bank', hint: 'Fetch the backup SD card from the bursar’s office.' },
    { kind: 'talk', npc: 'zip', hint: 'Take the backup to Mr Hall.', say: [
      ['zip', 'Restored from backup in 30 seconds. THIS is why we back up — regularly, and kept somewhere separate.'],
      ['zip', 'Contactless is back too: the card talks to the till by NFC, a short-range radio signal. Tap, beep, chips.'],
      ['pix', 'Queue cleared. Morale restored. Ketchup supplies critical.']
    ] }
  ], reward: { bits: 100, xp: 80 } });
  q('s_drone', { title: 'Weather Station Down', ch: 3, side: true, giver: 'nimbus', spec: 'Side quest · Unit 1 · Sensors & data logging', after: 'n_cloud', steps: [
    { kind: 'talk', npc: 'nimbus', hint: 'Miss Fitzsimmons-Maguire has lost some data.', say: [
      ['nimbus', 'Storm Bert blew our weather station’s data logger off the roof. It’s somewhere near the solar panels on the south lawn.'],
      ['nimbus', 'It takes a reading from its sensors every 10 minutes, all by itself — temperature, rainfall, wind speed. That’s data logging.']
    ] },
    { kind: 'fetch', item: 'Weather data logger', icon: '🌦️', at: 'solarfarm', hint: 'Find the data logger by the solar panels on the south lawn.' },
    { kind: 'talk', npc: 'nimbus', hint: 'Return the data logger.', say: [
      ['nimbus', 'Perfect — not a single reading lost. Automatic logging means no one has to stand in the rain with a clipboard at 3am.'],
      ['nimbus', 'It recorded 14 mm of rain today. In Fermanagh, that’s a dry day.'],
      ['pix', 'Uploading to the cloud… the actual cloud is also uploading to us. It’s raining again.']
    ] }
  ], reward: { bits: 90, xp: 80 } });
  q('s_postit', { title: 'The Post-it of Doom', ch: 4, side: true, giver: 'cipher', spec: 'Side quest · Unit 1 · Passwords & social engineering', after: 'c_password', steps: [
    { kind: 'talk', npc: 'cipher', hint: 'Mr Glass has a security problem.', say: [
      ['cipher', 'Security sweep. Someone has stuck the Wi-Fi admin password on a Post-it. On the sports hall door. Facing outwards.'],
      ['cipher', 'Get it before anyone else does. Then we shred it and change the password.']
    ] },
    { kind: 'fetch', item: 'Suspicious Post-it', icon: '📝', at: 'sports', hint: 'Retrieve the Post-it from outside the sports hall.' },
    { kind: 'talk', npc: 'cipher', hint: 'Hand the Post-it to Mr Glass.', say: [
      ['cipher', 'The password was “Password123!”. Capital letter, number, symbol — gold star for effort, zero for security.'],
      ['cipher', 'Use a password manager, or three random words. And never write it where shoulder-surfers — or an entire PE class — can see it.'],
      ['pix', 'Shredded. And I’ve changed it to something long and random. No, I won’t tell you. That’s the point.']
    ] }
  ], reward: { bits: 100, xp: 90 } });
  q('s_deepfake', { title: 'The Principal Never Said That', ch: 5, side: true, giver: 'judge', spec: 'Side quest · Unit 1 · Misinformation & deepfakes', after: 'j_cma', steps: [
    { kind: 'talk', npc: 'judge', hint: 'Dr McCallum wants to talk about a viral video.', say: [
      ['judge', 'A video is all over the group chats: the Principal announcing “no homework, ever”. Four thousand shares and counting.'],
      ['judge', 'The voice is perfect, the lips are slightly out of sync, and the clock behind her says 25 o’clock. Classic deepfake.'],
      ['judge', 'The original assembly recording is on the server by the STEAM Block. Bring it back and we’ll compare them.']
    ] },
    { kind: 'fetch', item: 'Original assembly video', icon: '🎬', at: 'servers', hint: 'Fetch the original assembly video from the server racks by the STEAM Block.' },
    { kind: 'talk', npc: 'judge', hint: 'Bring the original video to Dr McCallum.', say: [
      ['judge', 'Side by side, the real one says “homework is changing”. Not quite “abolished”. Sorry, everyone.'],
      ['judge', 'Deepfakes use AI to fake faces and voices. Check where something came from, look for glitches, and don’t share before you check.'],
      ['judge', 'Making a deepfake to harass or deceive someone can be a crime — and it can do real harm to real people.'],
      ['pix', 'Fact-check complete. I’ve also confirmed clocks only go up to 24. Usually.']
    ] }
  ], reward: { bits: 120, xp: 100 } });
  q('s_ai', { title: 'The Suspiciously Perfect Essay', ch: 5, side: true, giver: 'trace', spec: 'Side quest · Unit 1 · Ethics, copyright & AI', after: 'j_copyright', steps: [
    { kind: 'talk', npc: 'trace', hint: 'Miss Mulligan has a mystery essay.', say: [
      ['trace', 'Someone handed in a Macbeth essay quoting a book called “Shakespeare: My Life in Tweets”. Published 2023.'],
      ['trace', 'I think a chatbot wrote it. AI is fine for brainstorming here — but handing in AI work as your own is malpractice.'],
      ['trace', 'Fetch the draft history from the computing labs, then the plagiarism report from the library.']
    ] },
    { kind: 'fetch', item: 'Draft history printout', icon: '📄', at: 'lab', hint: 'Fetch the draft history from the computing labs in the Courtyards.' },
    { kind: 'fetch', item: 'Plagiarism report', icon: '📑', at: 'library', hint: 'Now grab the plagiarism report from the library.' },
    { kind: 'talk', npc: 'trace', hint: 'Bring both reports to Miss Mulligan.', say: [
      ['trace', 'The draft history shows the whole essay pasted in at 11:58pm in one go. Bold.'],
      ['trace', 'Generative AI can “hallucinate” — make up confident, completely fake facts and sources. Always check, and always say when you’ve used it.'],
      ['pix', 'Also, Shakespeare definitely didn’t tweet. Too many characters.']
    ] }
  ], reward: { bits: 120, xp: 100 } });
  q('s_ewaste', { title: 'Phone Graveyard', ch: 5, side: true, giver: 'reed', spec: 'Side quest · Unit 1 · Environmental impact (e-waste)', after: 'j_green', steps: [
    { kind: 'talk', npc: 'reed', hint: 'Mr Holland is on a recycling mission.', say: [
      ['reed', 'Pupils keep binning old phones. Each one has gold, silver, copper and cobalt inside — plus nasty chemicals that leak into the ground.'],
      ['reed', 'I’ve spotted three abandoned phones around the grounds. Bring them to the recycling point by the dining hall.'],
      ['pix', 'One has a cracked screen, one has 3,000 unread emails, and one is a brick from 2009. Respect to that one.']
    ] },
    { kind: 'fetch', item: 'Cracked phone', icon: '📱', at: 'pitches', hint: 'Find the cracked phone by the rugby pitches.' },
    { kind: 'fetch', item: 'Phone with 3,000 unread emails', icon: '📲', at: 'sports', hint: 'Find the next phone outside the sports hall.' },
    { kind: 'fetch', item: 'Ancient brick phone', icon: '📟', at: 'gate', hint: 'The last one is by the memorial gate at the end of the drive.' },
    { kind: 'talk', npc: 'reed', hint: 'Take the phones to Mr Holland.', say: [
      ['reed', 'Brilliant. Recycling recovers those metals so they don’t have to be mined all over again.'],
      ['reed', 'And the greenest phone is the one you already own — keep it longer, fix it, pass it on.'],
      ['pix', 'The brick phone still had 60% battery. After 17 years. Modern phones, take notes.']
    ] }
  ], reward: { bits: 150, xp: 120 } });

  // ---------------- codex (revision notes) ----------------
  var CODEX = {
    cadet: { t: 'How to play', u: 'Getting started', x: 'Move with WASD or the arrow keys. Hold Shift to sprint. Space jumps — press it again in the air to double jump, and hold it to glide. Press X in the air to ground-pound (it smashes data crates). Hold the right mouse button (or use Q/E) to turn the camera, scroll to zoom. E talks to people. J opens the Journal, M the map, Esc the menu. The game saves itself — you can also download a save code from the menu.' },
    binary: { t: 'Binary', u: 'Unit 1 · Digital data', x: 'All data is stored as binary: 1s and 0s (bits), because circuits have two states. 8 bits = 1 byte; 4 bits = a nibble. Place values: 128 64 32 16 8 4 2 1. One byte holds 256 values (0–255). Units: 1 KB = 1,000 bytes, 1 MB = 1,000 KB, 1 GB = 1,000 MB, 1 TB = 1,000 GB.' },
    hex: { t: 'Hexadecimal', u: 'Unit 4 · Number systems', x: 'Base 16: digits 0–9 then A–F (10–15). One hex digit = 4 bits, so a byte is two hex digits (FF = 255). Used because it is shorter and easier for humans to read with fewer errors: colour codes (#FF0000), MAC addresses, memory addresses, error codes. The computer still stores binary.' },
    ascii: { t: 'Characters: ASCII & Unicode', u: 'Unit 1 · Digital data', x: 'A character set gives every character a unique binary code. ASCII uses 7 bits = 128 characters (extended ASCII 8 bits = 256) — enough for English. Unicode uses more bits (up to 32) so it can represent every world language and emoji, but text takes more storage. Codes are in order: A = 65, B = 66…' },
    bitmap: { t: 'Bitmap images', u: 'Unit 1 · Digital data', x: 'An image is a grid of pixels; each pixel stores a binary colour code. Resolution = width × height in pixels. Colour depth = bits per pixel (n bits → 2ⁿ colours). File size in bits = width × height × colour depth (÷ 8 for bytes). More pixels or more colour depth → better quality, bigger file. Metadata (width, height, colour depth, date, location) is stored with the image.' },
    sound: { t: 'Sound', u: 'Unit 1 · Digital data', x: 'Analogue sound waves are sampled at regular intervals and each sample is stored in binary. Sample rate = samples per second (Hz); bit depth = bits per sample. Higher values → closer to the original but bigger files. File size (bits) = sample rate × bit depth × seconds (× channels).' },
    compression: { t: 'Compression', u: 'Unit 1 · Digital data', x: 'Compression reduces file size, so files use less storage and transfer faster. Lossy (JPEG, MP3, MP4) permanently removes data you are unlikely to notice — much smaller but cannot be reversed. Lossless (PNG, ZIP, FLAC) loses nothing and the original can be rebuilt — needed for text and programs. Run-length encoding is lossless: WWWWBB → 4W2B.' },
    hardware: { t: 'Hardware & memory', u: 'Unit 1 · Hardware', x: 'Input → process → output, plus storage. RAM: volatile, read/write, holds programs and data in use. ROM: non-volatile, read-only, holds start-up (boot) instructions. Virtual memory: part of secondary storage used as extra RAM when RAM is full — slow. Motherboard connects components; PSU supplies power; GPU processes graphics; NIC connects to networks.' },
    cpu: { t: 'The CPU', u: 'Unit 1 · Hardware', x: 'The CPU fetches, decodes and executes instructions. Control Unit decodes instructions and controls data flow; ALU does arithmetic and logic; registers are tiny fast stores; cache is fast memory for frequently used data. Performance: clock speed (GHz = billions of cycles per second), number of cores, cache size.' },
    storage: { t: 'Secondary storage', u: 'Unit 1 · Hardware', x: 'Magnetic (HDD, tape): high capacity, cheap per GB, moving parts. Optical (CD, DVD, Blu-ray): cheap and portable, low capacity, scratches. Solid state (SSD, USB, SD card): fast, robust, silent, low power, more expensive per GB. Choose by capacity, speed, portability, durability, reliability and cost.' },
    software: { t: 'Software', u: 'Unit 1 · Software', x: 'System software runs the computer: the operating system (manages hardware, memory, processes, files, users, security and provides the user interface) and utilities (antivirus, backup, defragmentation, compression). Application software lets users do tasks (word processing, spreadsheets, browsers, games).' },
    packets: { t: 'Packet switching', u: 'Unit 1 · Network technologies', x: 'Data is split into packets that may take different routes and arrive out of order; they are reassembled using sequence numbers. Header: source and destination IP addresses, sequence number. Payload: the data. Trailer: checksum (error check) and end marker. Lost packets are resent. Routers forward packets between networks; switches connect devices within a LAN.' },
    topology: { t: 'Networks & topologies', u: 'Unit 1 · Network technologies', x: 'LAN: small area, own hardware. WAN: large area, often leased lines (the internet is the biggest WAN). Star: devices connect to a central switch — one cable fault affects one device, but switch failure stops everything. Bus: one shared backbone — cheap, but collisions and backbone failure. Mesh: many routes — reliable but expensive. Ring: devices in a loop.' },
    protocols: { t: 'Protocols & addresses', u: 'Unit 1 · Network technologies', x: 'A protocol is a set of rules for communication. HTTP/HTTPS: web pages (HTTPS encrypted). FTP: files. SMTP: send email. IMAP: read email kept on the server (synced). POP3: download email to one device. TCP/IP: packets, addressing, delivery. IP address: identifies a device on a network. MAC address: unique hardware address of a network card.' },
    cloud: { t: 'Cloud & wireless', u: 'Unit 1 · Cloud technology', x: 'Cloud = storing data and running software on remote servers via the internet. Pros: access anywhere, collaboration, automatic backup, scalable storage. Cons: needs internet, rely on provider security, ongoing costs, data may be stored abroad. Wired is faster, more reliable, more secure; wireless is flexible and cheaper to set up but has interference and range limits.' },
    phishing: { t: 'Social engineering', u: 'Unit 1 · Cyber security', x: 'Attacks that trick people. Phishing: fake emails/messages pretending to be trusted organisations. Red flags: odd sender, generic greeting, urgency, spelling errors, requests for personal details, unexpected links or attachments. Also: shoulder surfing, blagging (pretexting), pharming (redirect to fake website). Defence: staff training, check senders, never share passwords.' },
    passwords: { t: 'Passwords & authentication', u: 'Unit 1 · Cyber security', x: 'Brute-force attacks try every combination; dictionary attacks try common words. Combinations = characters ^ length, so length matters most. Use long passphrases with mixed character types, a different password for each account, 2FA (a second factor such as a phone code) and biometrics. Limit login attempts.' },
    biometrics: { t: 'Biometrics', u: 'Unit 1 · Cyber security', x: 'Biometrics authenticate you by something you ARE: a physical characteristic (fingerprint, face, iris, voice, hand geometry) or a behaviour (typing rhythm, signature). The scanner stores a template - numbers measured from the feature - not a photo, and it should be encrypted. Pros: cannot be forgotten, lost or easily shared; hard to forge; quick. Cons: scanners cost more; injury or dirt can cause a false rejection; a false acceptance lets the wrong person in; privacy - biometric data is special category personal data, so it needs consent and strong protection.' },
    malware: { t: 'Malware', u: 'Unit 1 · Cyber security', x: 'Virus: attaches to files, spreads when they are run/shared. Worm: self-replicates across networks without a host file. Trojan: disguised as useful software. Ransomware: encrypts files and demands payment. Spyware/keylogger: secretly records activity/keys. Adware: unwanted adverts. Defence: anti-malware, updates/patches, firewall, backups, care with downloads and attachments.' },
    firewall: { t: 'Firewalls & prevention', u: 'Unit 1 · Cyber security', x: 'A firewall checks incoming and outgoing traffic against rules and blocks anything unauthorised (e.g. certain ports or IP addresses). Other measures: user access levels, anti-malware, encryption, physical security, penetration testing (authorised ethical hackers find weaknesses), staff training, backups.' },
    encryption: { t: 'Encryption', u: 'Unit 1 · Cyber security', x: 'Encryption uses an algorithm and a key to turn plaintext into ciphertext that can’t be understood without the key. Symmetric: same key encrypts and decrypts (fast; key must be shared securely). Asymmetric: public key encrypts, private key decrypts (used in HTTPS). Caesar cipher: shift letters by the key — only 25 keys, so easily brute-forced.' },
    cma: { t: 'Computer Misuse Act 1990', u: 'Unit 1 · Legislation', x: 'Section 1: unauthorised access to computer material. Section 2: unauthorised access with intent to commit or facilitate further offences. Section 3: unauthorised acts with intent to impair a computer — modifying/deleting data or spreading malware. Authorised testing (with permission) is not an offence.' },
    dpa: { t: 'Data Protection Act 2018', u: 'Unit 1 · Legislation', x: 'Controls how organisations use personal data (UK GDPR). Data must be: used fairly, lawfully and transparently; for specified purposes; adequate, relevant and limited to what is necessary; accurate and up to date; kept no longer than necessary; handled securely. Data subjects have rights: to be informed, to access their data, to have it corrected or erased, and to object.' },
    copyright: { t: 'Copyright, Designs and Patents Act 1988', u: 'Unit 1 · Legislation', x: 'Protects creators’ original work (software, music, films, images, text, designs) from being copied, shared or sold without permission. Use work only with permission or a licence. Proprietary software: closed source, licensed for use. Open source: source code free to view, change and share. Creative Commons licences let creators set terms.' },
    health: { t: 'Health & safety (DSE Regulations 1992)', u: 'Unit 1 · Legislation', x: 'Health and Safety (Display Screen Equipment) Regulations 1992: employers must assess workstations, provide adjustable chairs and screens, suitable lighting, regular breaks or changes of activity, eye tests (and glasses if needed for screen work) and training. Risks: RSI, back/neck pain, eye strain and headaches.' },
    ethics: { t: 'Environmental & ethical issues', u: 'Unit 1 · Environmental, ethical issues', x: 'E-waste contains toxic substances (lead, mercury) and valuable metals — recycle it. Manufacturing uses raw materials and energy; data centres use lots of electricity. Positives: less travel, smart energy saving, paperless working. Ethical: the digital divide, privacy and surveillance, automation and jobs, responsible use of AI.' },
    algorithms: { t: 'Algorithms & constructs', u: 'Unit 4 · Digital development concepts', x: 'An algorithm is a sequence of steps to solve a problem, designed with pseudocode or flowcharts. Constructs: sequence, selection (IF/ELSE, CASE), iteration (FOR = count-controlled; WHILE/REPEAT UNTIL = condition-controlled). Decomposition breaks a problem down; abstraction removes unnecessary detail. Flowchart symbols: terminator (oval), input/output (parallelogram), process (rectangle), decision (diamond).' },
    datatypes: { t: 'Data types & operators', u: 'Unit 4 · Digital development concepts', x: 'Integer (whole numbers), real/float (decimals), character (one symbol), string (text), Boolean (TRUE/FALSE). Phone numbers are strings. Arithmetic: + − * / MOD (remainder) DIV (whole-number division). Comparison: = ≠ < > ≤ ≥. Logical: AND OR NOT. Arrays store many values of one type under one name, accessed by index. Variables can change; constants cannot.' },
    trace: { t: 'Trace tables & errors', u: 'Unit 4 · Digital development concepts', x: 'A trace table records the value of each variable as an algorithm is dry-run by hand — used to find logic errors. Syntax error: code breaks the language rules and won’t run. Logic error: runs but gives the wrong result. Runtime error: crashes while running (e.g. dividing by zero).' },
    testing: { t: 'Testing & validation', u: 'Unit 4 · Digital development concepts', x: 'Test with normal data (valid, expected), boundary/extreme data (at the edges of the valid range) and erroneous data (invalid, should be rejected). Validation checks data is sensible: range, presence, length, type, format, lookup. Verification checks it was entered correctly: double entry, visual check. Testing should follow a test plan with expected and actual results.' },
    searchsort: { t: 'Searching & sorting', u: 'Unit 4 · Digital development concepts', x: 'Linear search: check each item in turn — works on unsorted lists, slow for big lists. Binary search: list must be sorted; check the middle, discard half, repeat — very fast. Bubble sort: compare neighbours and swap if in the wrong order; repeat passes until a pass has no swaps. Simple but slow on large lists.' },
    backups: { t: 'Backups & recovery', u: 'Unit 1 · Cyber security', x: 'A backup is a copy of data kept separately so it can be restored after loss, corruption, hardware failure or a ransomware attack. Full backups copy everything; incremental backups copy only what changed. Keep backups off-site or in the cloud, and test that they can actually be restored.' }
  };

  // ---------------- question bank (citizens, kiosk, boss) ----------------
  var QBANK = [
    { q: 'How many bits are in a byte?', a: ['8', '4', '16', '1,000'], c: 0 },
    { q: 'What is 1010 in denary?', a: ['10', '12', '5', '1010'], c: 0 },
    { q: 'What is the denary value of hex F?', a: ['15', '16', 'F', '14'], c: 0, unit4: true },
    { q: 'What is 255 in hexadecimal?', a: ['FF', 'F5', '255', 'EE'], c: 0, unit4: true },
    { q: 'How many colours can a 2-bit image show?', a: ['4', '2', '8', '16'], c: 0 },
    { q: 'Which is a lossless format?', a: ['PNG', 'JPEG', 'MP3', 'MP4'], c: 0 },
    { q: 'Increasing the sample rate of a recording makes the file…', a: ['bigger', 'smaller', 'the same size', 'encrypted'], c: 0 },
    { q: 'Why was Unicode introduced?', a: ['To represent characters from all languages', 'To make text files smaller', 'To encrypt text', 'To speed up the CPU'], c: 0 },
    { q: 'Which memory is volatile?', a: ['RAM', 'ROM', 'SSD', 'DVD'], c: 0 },
    { q: 'Which part of the CPU carries out calculations?', a: ['ALU', 'Control unit', 'Cache', 'PSU'], c: 0 },
    { q: 'What does more cores in a CPU allow?', a: ['More instructions to be processed at the same time', 'More storage', 'A brighter screen', 'Faster internet'], c: 0 },
    { q: 'Which storage has no moving parts?', a: ['Solid state', 'Magnetic', 'Optical', 'Tape'], c: 0 },
    { q: 'Antivirus software is an example of…', a: ['utility software', 'an operating system', 'application software', 'hardware'], c: 0 },
    { q: 'What reassembles packets in the right order?', a: ['Sequence numbers in the header', 'The payload', 'The MAC address', 'The firewall'], c: 0 },
    { q: 'In a star topology, what happens if the central switch fails?', a: ['The whole network goes down', 'Only one device stops', 'Nothing', 'It becomes a mesh'], c: 0 },
    { q: 'Which protocol sends email?', a: ['SMTP', 'HTTP', 'FTP', 'IMAP'], c: 0 },
    { q: 'Which protocol transfers web pages securely?', a: ['HTTPS', 'HTTP', 'FTP', 'POP3'], c: 0 },
    { q: 'A disadvantage of cloud storage is…', a: ['you need an internet connection', 'you can access files anywhere', 'automatic backups', 'easy sharing'], c: 0 },
    { q: 'An email says “Dear customer, act NOW or lose your account”. This is likely…', a: ['phishing', 'a firewall', 'encryption', 'a backup'], c: 0 },
    { q: 'Which malware spreads across a network on its own?', a: ['Worm', 'Trojan', 'Adware', 'Virus'], c: 0 },
    { q: 'Which malware disguises itself as useful software?', a: ['Trojan', 'Worm', 'Ransomware', 'Keylogger'], c: 0 },
    { q: 'Which makes a password hardest to brute-force?', a: ['Making it longer', 'Using your pet’s name', 'Using only numbers', 'Writing it down'], c: 0 },
    { q: 'What does a firewall do?', a: ['Blocks unauthorised network traffic using rules', 'Removes viruses from files', 'Backs up data', 'Compresses files'], c: 0 },
    { q: 'Asymmetric encryption uses…', a: ['a public key and a private key', 'one shared key', 'no key', 'a Caesar wheel'], c: 0 },
    { q: 'Hacking into a system to steal money breaks which section of the Computer Misuse Act?', a: ['Section 2', 'Section 1', 'Section 3', 'It is not a crime'], c: 0 },
    { q: 'Spreading a virus breaks which section of the Computer Misuse Act?', a: ['Section 3', 'Section 1', 'Section 2', 'None'], c: 0 },
    { q: 'Which law gives you the right to see data a company holds about you?', a: ['Data Protection Act 2018', 'Computer Misuse Act 1990', 'Copyright, Designs and Patents Act 1988', 'DSE Regulations'], c: 0 },
    { q: 'Copying and selling a film breaks which law?', a: ['Copyright, Designs and Patents Act 1988', 'Data Protection Act 2018', 'Computer Misuse Act 1990', 'DSE Regulations'], c: 0 },
    { q: 'Under the DSE Regulations, who pays for a screen user’s eye test?', a: ['The employer', 'The employee', 'The NHS', 'The school'], c: 0 },
    { q: 'What is the digital divide?', a: ['The gap between those with and without access to technology', 'A type of network cable', 'A sorting algorithm', 'A firewall rule'], c: 0 },
    { q: 'Which construct repeats code?', a: ['Iteration', 'Selection', 'Sequence', 'Validation'], c: 0 },
    { q: 'Which flowchart symbol is used for a decision?', a: ['Diamond', 'Rectangle', 'Oval', 'Parallelogram'], c: 0 },
    { q: 'What data type is TRUE?', a: ['Boolean', 'String', 'Integer', 'Real'], c: 0 },
    { q: 'What is 14 MOD 4?', a: ['2', '3', '3.5', '56'], c: 0 },
    { q: 'For a range of 1–100, which is boundary test data?', a: ['100', '50', '-20', '"hello"'], c: 0 },
    { q: 'Which search needs the list to be sorted first?', a: ['Binary search', 'Linear search', 'Bubble search', 'Both'], c: 0 },
    { q: 'In a bubble sort, when do you know the list is sorted?', a: ['A whole pass makes no swaps', 'After one pass', 'When the first item is smallest', 'Never'], c: 0 },
    { q: 'Code that runs but gives the wrong answer has a…', a: ['logic error', 'syntax error', 'hardware fault', 'virus'], c: 0 },
    { q: 'What is the best defence against losing files to ransomware?', a: ['Regular backups kept separately', 'A faster CPU', 'A bigger monitor', 'Turning Wi-Fi off'], c: 0 },
    { q: 'Breaking a problem into smaller parts is called…', a: ['decomposition', 'abstraction', 'iteration', 'compression'], c: 0 }
  ];

  // ICT stations (arcade cabinets): [game, title, topic, district, pass score]
  var STATIONS = [
    ['typing', 'Touch-Typing Trainer', 'Keyboard skills', 'plaza', 120, 'ks3'], ['booleanSearch', 'Search Skills', 'Searching the web', 'plaza', 100, 'ks3'], ['assistive', 'Tech for Everyone', 'Accessibility', 'plaza', 60, 'ks3'], ['spreadsheet', 'Tuck Shop Spreadsheet', 'Spreadsheets', 'plaza', 70, 'ks3'],
    ['binaryBlitz', 'Binary Blitz', 'Unit 1 · Binary', 'docks', 150, 'ks3 y11'], ['fileTypes', 'File Type Frenzy', 'Unit 1 · File formats', 'docks', 150, 'ks3 y11'],
    ['logicGates', 'Logic Gates Lab', 'Unit 1 · Logic & the CPU', 'works', 80, 'y11'], ['cpuSim', 'CPU Simulator', 'Unit 1 · Fetch–decode–execute', 'works', 120, 'y11'], ['storagePacker', 'Pack the Drive', 'Unit 1 · Storage', 'works', 140, 'y11'],
    ['pipeNetwork', 'Cable Connect', 'Unit 1 · Networks', 'port', 120, 'y11'], ['ipCheck', 'IP Inspector', 'Unit 1 · IP addresses', 'port', 150, 'y11'], ['html', 'Web Page Workshop', 'Web design (HTML)', 'port', 60, 'ks3'],
    ['firewallDefender', 'Firewall Defender', 'Unit 1 · Firewalls', 'cyber', 200, 'y11'], ['virusHunter', 'Virus Hunter', 'Unit 1 · Malware', 'cyber', 150, 'ks3 y11'], ['phishSpot', 'Phish Finder', 'Unit 1 · Social engineering', 'cyber', 100, 'ks3 y11'], ['urlInspector', 'Link Detective', 'Unit 1 · Fake websites', 'cyber', 120, 'ks3 y11'],
    ['hazardHunt', 'Hazard Hunt', 'Unit 1 · Health & safety law', 'justice', 100, 'y11', 'PE Classroom'], ['footprint', 'Digital Footprint', 'Staying safe online', 'justice', 60, 'ks3'], ['database', 'Cadet Database', 'Databases & SQL', 'justice', 70, 'ks3 y11'],
    ['robotCode', 'Robo-Coder', 'Unit 4 · Algorithms', 'campus', 150, 'y12', 'ICT Classroom'], ['flowchart', 'Flowchart Runner', 'Unit 4 · Flowcharts', 'campus', 100, 'y12', 'Computer Graphics'], ['hexColour', 'Hex Colour Mixer', 'Unit 4 · Hexadecimal', 'campus', 240, 'y12', 'ICT Classroom'],
    // (Year 12 and AS: the sixth formers' own cabinets - in the Sixth Form Annex and the ICT rooms)
    ['traceIt', 'Trace It!', 'Unit 4 · Programming constructs', 'campus', 100, 'y12', 'ICT Classroom'], ['dataTypes', 'Type Cast', 'Unit 4 · Data types', 'campus', 150, 'y12', 'Computer Graphics'],
    ['testData', 'Test Data Triage', 'Unit 4 & AS 1 · Testing', 'campus', 160, 'y12 as', 'Sixth Form Annex'], ['sdlc', 'Life Cycle Line-Up', 'AS 1 · Systems development', 'campus', 200, 'as', 'Sixth Form Annex'],
    ['dbKeys', 'Key Keeper', 'AS 2 · Relational databases', 'campus', 100, 'as', 'Sixth Form Annex'], ['osJobs', 'OS Control Room', 'AS 2 · Software & operating systems', 'campus', 100, 'as', 'Sixth Form Annex']
  ];
  // ---- how each ERGS department uses Digital Technology (linked to the CCEA GCSE specification) ----
  // [subject link title, spec topic, lines, [question, [options], correct index, explanation]]
  var SUBJECT_LINKS = {
    mrb: ['Digital Technology', 'Unit 1 · The whole course', ['Everything in this school runs on the topics you’re learning — the tills in the canteen, the registers, the bell, even the heating.', 'Every department uses Digital Technology. Go and ask them how — you’ll be surprised.'],
      ['Which of these is an example of an embedded system?', ['A school laptop', 'The microcontroller in the bell timer', 'A spreadsheet', 'A web browser'], 1, 'An embedded system is a computer built into a device to do one dedicated job.']],
    cipher: ['Digital Technology', 'Unit 1 · Cyber security', ['The school network gets attacked every day — mostly automated bots trying old passwords. Boring, but relentless.', 'Strong passwords, two-factor authentication and updates stop most of it. The rest is training people not to click things.'],
      ['What does two-factor authentication add?', ['A longer password', 'A second, different type of proof, like a code on your phone', 'An antivirus scan', 'A firewall rule'], 1, '2FA needs two different factors — something you know plus something you have or are.']],
    dot: ['Maths', 'Unit 1 · Number systems', ['Computers only understand two digits: 0 and 1. That’s just base 2 — the same place-value idea as our base 10, with columns of 1, 2, 4, 8, 16…', 'Eight bits make a byte, which can hold 256 different values: 0 to 255.'],
      ['What is the denary value of the binary number 1010?', ['8', '10', '12', '5'], 1, '8 + 2 = 10.']],
    loop: ['Maths & Further Maths', 'Unit 4 · Algorithms', ['An algorithm is just a precise, step-by-step method — long division is one you already know.', 'In maths and in code we think about how efficient a method is. A binary search halves the list every step, so it finds things fast.'],
      ['Binary search only works if the list is…', ['Short', 'Sorted', 'Numbers only', 'Stored in the cloud'], 1, 'Binary search relies on the list being in order so it can discard half each time.']],
    hexer: ['Maths', 'Unit 4 · Hexadecimal', ['Hexadecimal is base 16: 0–9 then A–F. One hex digit stands for exactly four bits, so it’s a short way to write binary.', 'Web colours like #FF0000 are three hex pairs: red, green and blue.'],
      ['What is hex F in denary?', ['10', '15', '16', '20'], 1, 'A=10, B=11 … F=15.']],
    morse: ['Modern Languages', 'Unit 1 · Character sets', ['ASCII only has 128 characters — fine for English, useless for “é”, “ñ” or “ü”, never mind Chinese or emoji.', 'Unicode gives every character in every language its own code, which is why your French homework doesn’t turn into question marks.'],
      ['Why was Unicode needed?', ['ASCII was too slow', 'ASCII could not represent characters from most of the world’s languages', 'Unicode files are smaller', 'Unicode is more secure'], 1, 'Unicode uses more bits per character so it can represent far more characters than ASCII.']],
    hue: ['Art', 'Unit 1 · Representing images', ['A digital image is a grid of pixels. Each pixel’s colour is stored as a binary number.', 'More colour depth means more possible colours; more resolution means more pixels. Both make the file bigger.'],
      ['How many colours can a 2-bit colour depth show?', ['2', '4', '8', '16'], 1, '2 bits give 2² = 4 combinations: 00, 01, 10, 11.']],
    sampla: ['Music', 'Unit 1 · Representing sound', ['When you record music, the computer measures the sound wave thousands of times a second — that’s the sample rate.', 'Each measurement is stored using a number of bits — the bit depth. Higher rate and depth sound better but make bigger files.'],
      ['What does the sample rate measure?', ['How loud the sound is', 'How many samples are taken per second', 'How many bits each sample uses', 'How long the song is'], 1, 'Sample rate is measured in hertz: samples per second.']],
    ohm: ['Technology & Design', 'Unit 1 · Hardware & CAD/CAM', ['We design products in CAD software and send them to the laser cutter or 3D printer — that’s CAM, computer-aided manufacture.', 'Our machines are full of embedded systems: little computers that each do one job.'],
      ['What does CAM stand for?', ['Computer-Aided Manufacture', 'Central Arithmetic Memory', 'Computer And Monitor', 'Coded Access Module'], 0, 'CAM uses computers to control the machines that make the product.']],
    kernel: ['Technology', 'Unit 1 · Software', ['Software comes in types: the operating system runs the hardware, utilities look after it, and applications do the jobs you want.', 'Open-source software lets anyone see and change the code; proprietary software doesn’t.'],
      ['Which of these is a utility program?', ['A word processor', 'Disk defragmenter / backup tool', 'A web browser game', 'Windows itself'], 1, 'Utilities maintain the computer — backup, antivirus, compression, defragmentation.']],
    chip: ['Physics', 'Unit 1 · The CPU', ['The CPU is billions of tiny transistor switches — physics doing maths. Its clock ticks billions of times a second.', 'Each tick it can fetch, decode and execute instructions. More cores means more instructions at once.'],
      ['A 3 GHz clock speed means about…', ['3 thousand cycles per second', '3 million cycles per second', '3 billion cycles per second', '3 cycles per second'], 2, 'Giga means a billion: 3 GHz is about 3,000,000,000 cycles a second.']],
    val: ['Physics', 'Unit 4 · Testing', ['In a practical, you test with normal values, the extremes, and things that shouldn’t work at all. Programmers do exactly the same.', 'That’s normal, boundary and erroneous test data.'],
      ['A program accepts ages 11 to 18. Which is boundary test data?', ['14', '18', '“twelve”', '-5'], 1, 'Boundary data sits right at the edge of what is valid, like 11 or 18.']],
    mag: ['Chemistry', 'Unit 1 · Storage', ['Storage is materials science! Hard drives use magnetised regions, DVDs use pits read by a laser, and SSDs trap electrical charge in flash memory.', 'No moving parts makes solid-state drives faster and tougher.'],
      ['Which type of storage has no moving parts?', ['Magnetic hard disk', 'Optical DVD', 'Solid state (flash)', 'Magnetic tape'], 2, 'SSDs store data electronically in flash memory.']],
    rhea: ['Geography', 'Unit 1 · Networks', ['A network’s just geography for data: a LAN covers one site like our school; a WAN spans countries — the internet is the biggest WAN.', 'Data is split into packets that can take different routes and get reassembled at the end.'],
      ['Which network covers a large geographical area?', ['LAN', 'WAN', 'PAN', 'A switch'], 1, 'A Wide Area Network connects sites across large distances.']],
    nimbus: ['Geography', 'Unit 1 · Cloud computing', ['“The cloud” is just other people’s computers in huge data centres — and they use enormous amounts of electricity and water for cooling.', 'Cloud storage lets you reach files anywhere, but you need an internet connection and you trust someone else with your data.'],
      ['Which is a disadvantage of cloud storage?', ['Access from any device', 'You need an internet connection', 'Automatic backups', 'Easy sharing'], 1, 'No connection, no files — and you rely on the provider’s security.']],
    reed: ['Geography & LLW', 'Unit 1 · Environmental impact', ['Old phones and laptops are e-waste. They contain toxic metals but also gold and copper worth recycling.', 'Making devices last longer and recycling them properly is the greenest thing you can do.'],
      ['Which is an environmental impact of digital technology?', ['Faster broadband', 'E-waste and energy use', 'Online shopping', 'Cloud backups'], 1, 'Manufacturing, powering and disposing of devices all affect the environment.']],
    zip: ['Business Studies', 'Unit 1 · Compression', ['Businesses send huge files — compression makes them smaller so they’re quicker to send and cheaper to store.', 'Lossless gets every bit back; lossy throws some detail away for a much smaller file, like in MP3s and JPEGs.'],
      ['Which compression should you use for a spreadsheet of accounts?', ['Lossy', 'Lossless', 'Either — it doesn’t matter', 'Neither'], 1, 'Losing even one digit of the accounts would be a disaster, so it must be lossless.']],
    bolt: ['Economics & Business', 'Unit 1 · Encryption & online banking', ['Online banking only works because data is encrypted — scrambled with a key so anyone intercepting it sees nonsense.', 'Look for HTTPS and the padlock, but remember: scammers can get padlocks too.'],
      ['What does encryption do?', ['Deletes stolen data', 'Scrambles data so it can’t be understood without the key', 'Makes files smaller', 'Blocks viruses'], 1, 'Encrypted data is useless to anyone without the decryption key.']],
    patch: ['Biology', 'Unit 1 · Malware & biometrics', ['A computer virus is named after the biological kind: it needs a host file and spreads when that file is run.', 'Biometrics use biology for security — your fingerprint, face or iris is something you are.'],
      ['Which is a biometric security method?', ['A PIN', 'Fingerprint recognition', 'A security question', 'A swipe card'], 1, 'Biometrics measure a physical characteristic of the person.']],
    hogg: ['Biology', 'Unit 1 · Biometrics & data', ['Biology gives security its best passwords: fingerprints, faces and irises are unique to each person - that’s biometrics.', 'In the lab, data loggers record temperature, light and pH every few seconds for days, so nobody has to sit up all night with an experiment.'],
      ['A fingerprint scanner refuses a pupil whose finger is cut. What is this called?', ['A false acceptance', 'A false rejection', 'A brute-force attack', 'A firewall'], 1, 'The right person was refused - a false rejection. Letting the wrong person in is a false acceptance.']],
    judge: ['History, Government & Politics', 'Unit 1 · Legislation', ['The Computer Misuse Act 1990 came after two hackers got into Prince Philip’s mailbox in the 1980s — and there was no law to charge them with!', 'Now unauthorised access to a computer is a crime, and it’s worse if you mean to commit more crimes or cause damage.'],
      ['Guessing a friend’s password and logging into their account breaks…', ['The Copyright Act', 'The Computer Misuse Act', 'The Health and Safety Act', 'No law'], 1, 'Unauthorised access to computer material is an offence under the Computer Misuse Act 1990.']],
    dpo: ['Government & Politics', 'Unit 1 · Data protection', ['The Data Protection Act 2018 is the UK’s version of GDPR. It controls how organisations collect and use your personal data.', 'You have rights — like seeing the data a school or company holds about you.'],
      ['Under data protection law, personal data must be…', ['Kept forever', 'Kept accurate and up to date', 'Shared with any company that asks', 'Stored on paper only'], 1, 'Data must be accurate, secure, used fairly and kept no longer than necessary.']],
    tcp: ['English', 'Unit 1 · Protocols', ['A protocol is an agreed set of rules for communicating — like the conventions of a formal letter.', 'HTTP for web pages, SMTP to send email, IMAP to read it: both sides have to follow the same rules.'],
      ['Which protocol is used to send email?', ['HTTP', 'SMTP', 'FTP', 'HTML'], 1, 'SMTP — Simple Mail Transfer Protocol — sends email.']],
    penny: ['English', 'Unit 1 · Phishing & social engineering', ['Phishing emails are a writing task gone wrong: urgency, threats, a generic greeting, and a spelling mistake in “acount”.', 'Read critically. If a message pressures you to act now, slow down.'],
      ['Which is a common sign of a phishing email?', ['It uses your full name', 'It creates urgency, e.g. “act within 24 hours”', 'It comes from a known contact with no links', 'It has no attachments'], 1, 'Scammers rush you so you don’t stop and think.']],
    trace: ['English', 'Unit 1 · Copyright', ['Copying someone’s essay is plagiarism; copying their song, film or software without permission breaks the Copyright, Designs and Patents Act 1988.', 'Credit your sources — it’s good English and it’s the law.'],
      ['Downloading a film from an illegal site breaks…', ['The Computer Misuse Act', 'The Copyright, Designs and Patents Act', 'The Data Protection Act', 'No law if you don’t share it'], 1, 'Copyright protects creative work from being copied without permission.']],
    dojo: ['PE', 'Unit 4 · Data types', ['Your fitness tracker is a data-types lesson: steps are an integer, distance is a real number, “goal met?” is a Boolean, your name is a string.', 'Pick the wrong type and things break — you can’t do half a step.'],
      ['Which data type suits “did the pupil finish the race?”', ['Integer', 'Real', 'Boolean', 'String'], 2, 'Yes/no, true/false values are Booleans.']]
  };
  BC.Story = { SUBJECT_LINKS: SUBJECT_LINKS, STATIONS: STATIONS, NPCS: NPCS, CHAPTERS: CHAPTERS, Q: Q, CODEX: CODEX, CITIZEN_NAMES: CITIZEN_NAMES };
  BC.QBANK = QBANK;
})();
