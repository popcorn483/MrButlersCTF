/* Byte City — ICT Stations, part 3: the Year 12 (GCSE Unit 4) and AS level activities. */
(function () {
  'use strict';
  var K = BC.Kit, A = BC.Arcade, el = K.el, esc = K.esc, shuffle = K.shuffle, pick = K.pick, ri = K.ri, arcade = A._arcade, blitz = A._blitz;

  // ======================================================================
  // Life Cycle Line-Up — AS 1: the systems development life cycle, changeover methods, waterfall and agile
  A.sdlc = function () {
    return arcade({ title: 'Life Cycle Line-Up', sub: 'AS 1 · Systems development', accent: '#5f8cff', pass: 200,
      intro: '<h3>Building a new system 🏗️</h3><p>Every new computer system goes through the <b>systems development life cycle</b>. Three rounds:</p><ol><li>Put the <b>stages</b> in order.</li><li>Match each <b>changeover method</b> to what happens.</li><li>Sort the features into <b>waterfall</b> or <b>agile</b>.</li></ol><p>100 points a round.</p>' },
      function (m) {
        var pts = 0;
        return K.order(m, 'Put the stages of the systems development life cycle in order.', ['Feasibility study', 'Analysis', 'Design', 'Implementation (coding)', 'Testing', 'Installation', 'Review and maintenance'])
          .then(function () { pts += 100; return K.match(m, 'Match each changeover method to what happens on the day the new system goes live.', [
            ['Direct', 'The old system stops one day and the new one starts the next'], ['Parallel', 'The old and new systems run side by side for a while'],
            ['Phased', 'The new system is brought in one part at a time'], ['Pilot', 'The new system is tried in one branch or department first']]); })
          .then(function () { pts += 100; return K.bins(m, 'Waterfall or agile?', [
            { t: 'Each stage is finished before the next one starts', bin: 'Waterfall' }, { t: 'The requirements are fixed at the start', bin: 'Waterfall' },
            { t: 'Suits a large project whose requirements will not change', bin: 'Waterfall' }, { t: 'Most of the testing happens near the end', bin: 'Waterfall' },
            { t: 'Work is done in short sprints', bin: 'Agile' }, { t: 'The client sees a working version every few weeks', bin: 'Agile' },
            { t: 'The requirements can change during the project', bin: 'Agile' }, { t: 'A small team that meets every day', bin: 'Agile' }], ['Waterfall', 'Agile']); })
          .then(function () { return pts + 100; });
      });
  };

  // ======================================================================
  // Test Data Triage — Unit 4 / AS 1: normal, boundary (extreme) and erroneous test data, against the clock
  A.testData = function () {
    var RULES = [
      { f: 'Age', lo: 11, hi: 18, unit: '', note: 'a whole number from 11 to 18' },
      { f: 'Percentage', lo: 0, hi: 100, unit: '%', note: 'a whole number from 0 to 100' },
      { f: 'Year group', lo: 8, hi: 14, unit: '', note: 'a whole number from 8 to 14' },
      { f: 'Tickets per order', lo: 1, hi: 6, unit: '', note: 'a whole number from 1 to 6' },
      { f: 'Exam mark', lo: 0, hi: 80, unit: '', note: 'a whole number from 0 to 80' }
    ];
    function gen() {
      var r = pick(RULES), kind = ri(0, 2), v, why;
      if (kind === 0) { v = ri(r.lo + 1, r.hi - 1); why = v + ' is well inside the range - normal data.'; }
      else if (kind === 1) { v = Math.random() < 0.5 ? r.lo : r.hi; why = v + ' is right on the edge of the range, and valid - boundary (extreme) data.'; }
      else { var e = ri(0, 3); v = e === 0 ? r.lo - ri(1, 5) : e === 1 ? r.hi + ri(1, 9) : e === 2 ? (ri(r.lo, r.hi) + 0.5) : pick(['ten', 'abc', '', 'N/A']); why = '“' + v + '” should be rejected - erroneous data.'; }
      return { html: '<b>' + esc(r.f) + '</b> must be ' + esc(r.note) + '.<br>Test value: <b class="mono">' + esc(v === '' ? '(blank)' : String(v)) + '</b>',
        options: [{ t: '✅ Normal', ok: kind === 0 }, { t: '📏 Boundary', ok: kind === 1 }, { t: '❌ Erroneous', ok: kind === 2 }], why: why };
    }
    return arcade({ title: 'Test Data Triage', sub: 'Testing · quick-fire', accent: '#20bf6b', pass: 160,
      intro: '<h3>Test it properly 🧪</h3><p>A good test plan uses three kinds of data:</p><ul><li><b>Normal</b> - sensible values well inside the range.</li><li><b>Boundary</b> (extreme) - values right on the edge of the range, which should be accepted.</li><li><b>Erroneous</b> - values that should be rejected: out of range, the wrong type, or blank.</li></ul><p>45 seconds - classify each test value.</p>' },
      function (m) { return blitz(m, 45, gen); });
  };

  // ======================================================================
  // Key Keeper — AS 2: databases - the vocabulary, then the relationships between tables
  A.dbKeys = function () {
    return arcade({ title: 'Key Keeper', sub: 'AS 2 · Relational databases', accent: '#f7b731', pass: 100,
      intro: '<h3>Relational databases 🗝️</h3><p>A relational database links tables together with <b>keys</b>. Two rounds:</p><ol><li>Match each term to its meaning.</li><li>Sort each pair of things by the <b>relationship</b> between them.</li></ol><p>100 points a round.</p>' },
      function (m) {
        return K.match(m, 'Match each database term to its meaning.', [
          ['Entity', 'A thing we store data about, such as a pupil or a book'], ['Attribute', 'One piece of data about an entity - a field'],
          ['Primary key', 'A field whose value is different for every record'], ['Foreign key', 'A field that links to the primary key of another table'],
          ['Composite key', 'A primary key made from two or more fields together'], ['Referential integrity', 'Every foreign key value must match a record that exists']])
          .then(function () { return K.bins(m, 'One-to-one, one-to-many or many-to-many?', [
            { t: 'A pupil has one locker; a locker belongs to one pupil', bin: 'One-to-one' }, { t: 'A car has one registration; a registration is for one car', bin: 'One-to-one' },
            { t: 'A form class has many pupils; each pupil is in one form class', bin: 'One-to-many' }, { t: 'A customer places many orders; each order is for one customer', bin: 'One-to-many' },
            { t: 'A teacher teaches many classes; each class has one teacher', bin: 'One-to-many' },
            { t: 'A pupil takes many subjects; a subject has many pupils', bin: 'Many-to-many' }, { t: 'An author writes many books; a book can have many authors', bin: 'Many-to-many' }], ['One-to-one', 'One-to-many', 'Many-to-many']); })
          .then(function () { return 200; });
      });
  };

  // ======================================================================
  // OS Control Room — AS 2: what the operating system does, and the kinds of software
  A.osJobs = function () {
    return arcade({ title: 'OS Control Room', sub: 'AS 2 · Software & operating systems', accent: '#a55eea', pass: 100,
      intro: '<h3>Inside the operating system ⚙️</h3><p>The <b>operating system</b> manages the computer’s resources so that programs and users can share them safely. Two rounds:</p><ol><li>Sort each job into the part of the OS that does it.</li><li>Match each kind of software to an example.</li></ol>' },
      function (m) {
        return K.bins(m, 'Which part of the operating system does each job?', [
          { t: 'Decides which program gets the CPU next', bin: 'Processes' }, { t: 'Lets several programs seem to run at once', bin: 'Processes' },
          { t: 'Gives each program its own space in RAM', bin: 'Memory' }, { t: 'Moves pages out to virtual memory when RAM is full', bin: 'Memory' },
          { t: 'Keeps track of where each file is stored on the disk', bin: 'Files' }, { t: 'Creates, renames and deletes folders', bin: 'Files' },
          { t: 'Asks for a username and password', bin: 'Security' }, { t: 'Stops one user opening another user’s files', bin: 'Security' },
          { t: 'Queues documents for the printer', bin: 'Devices' }, { t: 'Uses a driver to talk to a new webcam', bin: 'Devices' }], ['Processes', 'Memory', 'Files', 'Security', 'Devices'])
          .then(function () { return K.match(m, 'Match each kind of software to an example.', [
            ['Operating system', 'Manages the hardware and runs the other programs'], ['Utility software', 'Antivirus, backup or disk defragmenter'],
            ['Application software', 'A word processor or a spreadsheet for the user’s own tasks'], ['Translator', 'A compiler, an interpreter or an assembler'],
            ['Device driver', 'Lets the operating system control one model of printer']]); })
          .then(function () { return 200; });
      });
  };

  // ======================================================================
  // Trace It! — Unit 4: read a short program and work out what it prints
  A.traceIt = function () {
    function gen() {
      var k = ri(0, 4), code, ans, why;
      if (k === 0) { var n = ri(3, 6); code = 'total = 0\nfor i in range(1, ' + (n + 1) + '):\n    total = total + i\nprint(total)'; ans = n * (n + 1) / 2; why = 'It adds 1 + 2 + … + ' + n + ' = ' + ans + '.'; }
      else if (k === 1) { var a = ri(1, 3), b = ri(20, 50), x = a, steps = 0; while (x < b) { x *= 2; steps++; } code = 'x = ' + a + '\nwhile x < ' + b + ':\n    x = x * 2\nprint(x)'; ans = x; why = 'x doubles until it is no longer less than ' + b + ': it stops at ' + x + '.'; }
      else if (k === 2) { var n2 = ri(5, 11), c = 0; for (var i = 0; i < n2; i++) if (i % 2 === 0) c++; code = 'count = 0\nfor i in range(' + n2 + '):\n    if i % 2 == 0:\n        count = count + 1\nprint(count)'; ans = c; why = 'range(' + n2 + ') is 0 to ' + (n2 - 1) + '; the even numbers among them: ' + c + '.'; }
      else if (k === 3) { var w = pick(['python', 'binary', 'network', 'syntax', 'compiler', 'variable']), j = ri(0, w.length - 1); code = 'word = "' + w + '"\nprint(word[' + j + '])'; ans = w[j]; why = 'Strings count from 0, so word[' + j + '] is “' + w[j] + '”.'; }
      else { var p = ri(2, 9), q = ri(2, 9); code = 'a = ' + p + '\nb = ' + q + '\na = a + b\nb = a - b\nprint(b)'; ans = p; why = 'a becomes ' + (p + q) + ', then b = ' + (p + q) + ' - ' + q + ' = ' + p + '.'; }
      return { html: '<pre class="mono" style="text-align:left;display:inline-block;margin:0">' + esc(code) + '</pre><br><small>What does it print?</small>', ph: 'Type what it prints, then Enter',
        check: function (v) { return v.replace(/^["']|["']$/g, '').trim().toLowerCase() === String(ans).toLowerCase(); }, why: 'It prints ' + ans + '. ' + why };
    }
    return arcade({ title: 'Trace It!', sub: 'Unit 4 · Programming constructs', accent: '#26de81', pass: 100,
      intro: '<h3>Be the computer 🧠</h3><p>Programmers <b>trace</b> code to find out what it does - one line at a time, keeping track of every variable (a <b>trace table</b> helps).</p><p>60 seconds - read each short Python program and type exactly what it prints.</p>' },
      function (m) { return blitz(m, 60, gen, 20); });
  };

  // ======================================================================
  // Type Cast — Unit 4: the data type for each value
  A.dataTypes = function () {
    var V = [['42', 'Integer', 'A whole number.'], ['-7', 'Integer', 'A whole number - negatives too.'], ['2026', 'Integer', 'A whole number.'],
      ['3.14', 'Real', 'It has a decimal point: a real (float).'], ['0.5', 'Real', 'It has a decimal point: a real (float).'], ['-12.75', 'Real', 'It has a decimal point: a real (float).'],
      ['"Hello"', 'String', 'Text in quotes: a string.'], ['"42"', 'String', 'It is in quotes, so it is text - a string.'], ['"07712 345678"', 'String', 'Phone numbers are stored as strings: no sums, and the leading 0 is kept.'],
      ['"BT74 6AA"', 'String', 'A postcode: letters, digits and a space - a string.'], ['True', 'Boolean', 'Only True or False: a Boolean.'], ['False', 'Boolean', 'Only True or False: a Boolean.'],
      ["'A'", 'Character', 'A single character.'], ["'7'", 'Character', 'One character in quotes - a character, not a number.'], ["'?'", 'Character', 'A single character.']];
    var T = ['Integer', 'Real', 'String', 'Boolean', 'Character'];
    return arcade({ title: 'Type Cast', sub: 'Unit 4 · Data types', accent: '#fd9644', pass: 150,
      intro: '<h3>Choose the data type 🔤</h3><p>Every value a program stores has a <b>data type</b>: <b>integer</b>, <b>real</b> (float), <b>string</b>, <b>Boolean</b> or <b>character</b>. The type decides what you can do with it - you can add integers, but not phone numbers.</p><p>45 seconds - go!</p>' },
      function (m) { return blitz(m, 45, function () { var v = pick(V); return { html: 'What data type is <b class="mono">' + esc(v[0]) + '</b>?', options: T.map(function (t) { return { t: t, ok: t === v[1] }; }), why: v[2] }; }); });
  };
})();
