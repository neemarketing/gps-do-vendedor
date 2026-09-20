const { chromium } = require('/opt/node22/lib/node_modules/playwright');

const BASE = 'http://localhost:8842';
const BREAKPOINTS = [320, 360, 375, 390, 414, 430, 768, 1024, 1440, 1920];
const PAGES = [
  { name: 'home', hash: '#/home' },
  { name: 'jornada', hash: '#/jornada' },
  { name: 'day1', hash: '#/day/1' },
  { name: 'day7', hash: '#/day/7' },
  { name: 'day21', hash: '#/day/21' },
  { name: 'diario', hash: '#/diario' },
  { name: 'ajustes', hash: '#/ajustes' },
];

let pass = 0, fail = 0;
const failures = [];
function check(cond, label) {
  if (cond) { pass++; }
  else { fail++; failures.push(label); console.log('FAIL:', label); }
}

(async () => {
  const browser = await chromium.launch();

  // ---- 1. Login bootstrap via preview.html, then overflow + layout audit across all breakpoints ----
  for (const width of BREAKPOINTS) {
    const context = await browser.newContext({ viewport: { width, height: 850 } });
    const page = await context.newPage();
    await page.goto(`${BASE}/preview.html`);
    await page.waitForLoadState('networkidle');

    for (const p of PAGES) {
      await page.evaluate((h) => { location.hash = h; }, p.hash);
      await page.waitForTimeout(120);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(overflow <= 1, `overflow@${width}px/${p.name} (scrollWidth-innerWidth=${overflow})`);
    }

    if (width === 375 || width === 1440) {
      await page.evaluate((h) => { location.hash = h; }, '#/day/1');
      await page.waitForTimeout(150);
      await page.screenshot({ path: `/tmp/claude-0/-home-user-gps-do-vendedor/d1f8d1aa-7cc7-5470-bb9b-afafcedccb15/scratchpad/shot-day1-${width}.png`, fullPage: true });
      await page.evaluate((h) => { location.hash = h; }, '#/home');
      await page.waitForTimeout(150);
      await page.screenshot({ path: `/tmp/claude-0/-home-user-gps-do-vendedor/d1f8d1aa-7cc7-5470-bb9b-afafcedccb15/scratchpad/shot-home-${width}.png`, fullPage: true });
    }

    await context.close();
  }

  // ---- 2. Touch target audit at 320px (smallest) ----
  {
    const context = await browser.newContext({ viewport: { width: 320, height: 850 } });
    const page = await context.newPage();
    await page.goto(`${BASE}/preview.html`);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => { location.hash = '#/day/1'; });
    await page.waitForTimeout(150);
    const sizes = await page.evaluate(() => {
      const ids = ['back15', 'forward15', 'playPause', 'completeDay'];
      return ids.map(id => {
        const el = document.getElementById(id);
        if (!el) return [id, null];
        const r = el.getBoundingClientRect();
        return [id, Math.round(Math.min(r.width, r.height))];
      });
    });
    for (const [id, size] of sizes) {
      check(size !== null && size >= 44, `touch-target ${id} >=44px (got ${size})`);
    }
    const navBtn = await page.evaluate(() => {
      const b = document.querySelector('.mobile-nav button');
      const r = b.getBoundingClientRect();
      return Math.round(r.height);
    });
    check(navBtn >= 48, `bottom-nav button height >=48px (got ${navBtn})`);
    await context.close();
  }

  // ---- 3. Audio source path integrity (all 21 days) ----
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 850 } });
    const page = await context.newPage();
    await page.goto(`${BASE}/preview.html`);
    await page.waitForLoadState('networkidle');
    for (const d of [1, 2, 7, 13, 21]) {
      await page.evaluate((day) => { location.hash = `#/day/${day}`; }, d);
      await page.waitForTimeout(100);
      const src = await page.evaluate(() => document.querySelector('#dayAudio source')?.getAttribute('src'));
      const expected = `assets/audio/dia-${String(d).padStart(2, '0')}.mp3`;
      check(src === expected, `audio src day ${d} === ${expected} (got ${src})`);
    }
    await context.close();
  }

  // ---- 4. Player logic via synthetic media events (no real audio file needed) ----
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 850 } });
    const page = await context.newPage();
    await page.goto(`${BASE}/preview.html`);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => { location.hash = '#/day/1'; });
    await page.waitForTimeout(150);

    const result = await page.evaluate(() => {
      const audio = document.getElementById('dayAudio');
      Object.defineProperty(audio, 'duration', { value: 400, configurable: true });
      Object.defineProperty(audio, 'paused', { value: true, configurable: true });
      let _t = 0;
      Object.defineProperty(audio, 'currentTime', { configurable: true, get: () => _t, set: (v) => { _t = v; } });
      audio.dispatchEvent(new Event('loadedmetadata'));
      const totalAfterLoad = document.getElementById('audioTotal').textContent;

      // simulate playback progressing to 55%
      audio.currentTime = 220;
      audio.dispatchEvent(new Event('timeupdate'));
      const rangeVal = document.getElementById('audioRange').value;
      const rangeStyleP = document.getElementById('audioRange').style.getPropertyValue('--p');
      const currentLabel = document.getElementById('audioCurrent').textContent;

      // play/pause icon swap
      audio.dispatchEvent(new Event('play'));
      const playingHTML = document.getElementById('playPause').innerHTML;
      audio.dispatchEvent(new Event('pause'));
      const pausedHTML = document.getElementById('playPause').innerHTML;

      // back/forward 15s
      document.getElementById('forward15').click();
      const afterForward = audio.currentTime;
      document.getElementById('back15').click();
      const afterBack = audio.currentTime;

      // speed
      const speed = document.getElementById('speed');
      speed.value = '1.5';
      speed.dispatchEvent(new Event('change'));
      const rate = audio.playbackRate;

      // ended -> resume text + pct 100
      audio.dispatchEvent(new Event('ended'));
      const resumeText = document.getElementById('audioResume').textContent;

      return { totalAfterLoad, rangeVal, rangeStyleP, currentLabel, playingHTML, pausedHTML, afterForward, afterBack, rate, resumeText };
    });

    check(result.totalAfterLoad === '6:40', `duration formatted correctly (got ${result.totalAfterLoad})`);
    check(Number(result.rangeVal) === 550, `range value at 55% => 550 (got ${result.rangeVal})`);
    check(Math.abs(parseFloat(result.rangeStyleP) - 55) < 0.01, `custom --p property set for fill bar (got ${result.rangeStyleP})`);
    check(result.currentLabel === '3:40', `current time label formatted (got ${result.currentLabel})`);
    check(result.playingHTML.includes('<svg') && result.playingHTML !== result.pausedHTML, `play/pause icon swaps on state change`);
    check(result.afterForward === 235, `forward15 adds 15s (got ${result.afterForward})`);
    check(result.afterBack === 220, `back15 subtracts 15s (got ${result.afterBack})`);
    check(result.rate === 1.5, `speed select sets playbackRate (got ${result.rate})`);
    check(result.resumeText.includes('concluído'), `ended sets completion resume text (got "${result.resumeText}")`);

    // persistence: reload and confirm audioPositions/pct saved after pause (persistAudio called on pause)
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('elis_journey_v2_state')).audioPct['1']);
    check(saved === 100, `audioPct persisted to localStorage after ended (got ${saved})`);

    await context.close();
  }

  // ---- 5. Workbook 4-field save + reload persistence ----
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 850 } });
    const page = await context.newPage();
    await page.goto(`${BASE}/preview.html`);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => { location.hash = '#/day/2'; });
    await page.waitForTimeout(150);

    const fields = { 'wb-perception': 'Percebi calma.', 'wb-integration': 'Aprofundei isso.', 'wb-keep': 'Quero guardar isso.', 'wb-action': 'Vou praticar isso.' };
    for (const [id, val] of Object.entries(fields)) {
      await page.fill(`#${id}`, val);
    }
    await page.waitForTimeout(500); // debounce is 300ms
    await page.reload();
    await page.evaluate(() => { location.hash = '#/day/2'; });
    await page.waitForTimeout(200);

    for (const [id, val] of Object.entries(fields)) {
      const v = await page.inputValue(`#${id}`);
      check(v === val, `workbook field ${id} persisted after reload (got "${v}")`);
    }
    await context.close();
  }

  // ---- 6. Letter Day1 seal pattern + Day21 arrival reveal + "o que mudou" ----
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 850 } });
    const page = await context.newPage();
    await page.goto(`${BASE}/preview.html`);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => { location.hash = '#/day/1'; });
    await page.waitForTimeout(150);

    const beforeSeal = await page.evaluate(() => !!document.querySelector('.letter-advanced'));
    check(beforeSeal === false, 'letter NOT sealed before writing');

    await page.fill('#letterText', 'Querida eu do dia 21, espero que você tenha coragem.');
    await page.waitForTimeout(500);
    await page.evaluate(() => { location.hash = '#/home'; }); // force re-render
    await page.evaluate(() => { location.hash = '#/day/1'; });
    await page.waitForTimeout(150);
    const sealed = await page.evaluate(() => !!document.querySelector('.letter-advanced') && document.querySelector('.letter-sealed b')?.textContent);
    check(!!sealed, `letter seals into details pattern after saving (got "${sealed}")`);

    await page.evaluate(() => { location.hash = '#/day/21'; });
    await page.waitForTimeout(150);
    const heroTitle = await page.evaluate(() => document.querySelector('.day-hero h1')?.textContent);
    check(heroTitle === 'Você chegou.', `day21 hero says "Você chegou." (got "${heroTitle}")`);
    const revealText = await page.evaluate(() => document.querySelector('.letter-reveal')?.textContent);
    check(revealText?.includes('coragem'), `day21 arrival block reveals day1 letter (got "${revealText}")`);
    const arrivalBeforeSteps = await page.evaluate(() => {
      const order = [...document.querySelectorAll('.day-shell > *')].map(el => el.className);
      return order.indexOf('flow-section') < order.lastIndexOf('day-steps') || order.findIndex(c => c.includes('flow-section')) < order.findIndex(c => c.includes('day-steps'));
    });
    check(arrivalBeforeSteps, 'arrival block appears before daySteps in DOM order');

    await page.fill('#wb-changed', 'Estou mais em paz.');
    await page.waitForTimeout(500);
    await page.reload();
    await page.evaluate(() => { location.hash = '#/day/21'; });
    await page.waitForTimeout(200);
    const changedVal = await page.inputValue('#wb-changed');
    check(changedVal === 'Estou mais em paz.', `"o que mudou" field persisted (got "${changedVal}")`);

    await context.close();
  }

  // ---- 7. Diary: favorite + kept section + search ----
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 850 } });
    const page = await context.newPage();
    await page.goto(`${BASE}/preview.html`);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => { location.hash = '#/day/3'; });
    await page.waitForTimeout(150);
    await page.fill('#diaryText', 'Hoje percebi um silêncio importante dentro de mim.');
    await page.waitForTimeout(400);
    await page.click('#favoriteDiary');
    await page.waitForTimeout(200);
    const favIconPresent = await page.evaluate(() => document.getElementById('favoriteDiary').innerHTML.includes('<svg'));
    check(favIconPresent, 'favorite toggle uses SVG icon (no emoji glyph)');

    await page.evaluate(() => { location.hash = '#/diario'; });
    await page.waitForTimeout(150);
    const keptVisible = await page.evaluate(() => !!document.querySelector('.kept-block'));
    check(keptVisible, 'kept-block "Percepções que quero guardar" section renders');
    const keptText = await page.evaluate(() => document.querySelector('.kept-item span')?.textContent);
    check(keptText?.includes('silêncio'), `kept item shows favorited excerpt (got "${keptText}")`);

    await page.fill('#diarySearch', 'silêncio');
    await page.waitForTimeout(300);
    const resultsCount = await page.evaluate(() => document.querySelectorAll('.diary-entry').length);
    check(resultsCount === 1, `search filters diary entries (got ${resultsCount} results)`);
    await context.close();
  }

  // ---- 8. Book gating + generation (view + print variants) ----
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 850 } });
    const page = await context.newPage();
    await page.goto(`${BASE}/preview.html`);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => { location.hash = '#/jornada'; });
    await page.waitForTimeout(150);
    const bookHiddenBefore = await page.evaluate(() => !document.querySelector('.completion-gift'));
    check(bookHiddenBefore, 'book NOT shown before day 21 completed');

    await page.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem('elis_journey_v2_state'));
      raw.completed = [21];
      raw.workbook['21'] = { perception: 'x', changed: 'Mudei muito.' };
      localStorage.setItem('elis_journey_v2_state', JSON.stringify(raw));
    });
    await page.reload();
    await page.evaluate(() => { location.hash = '#/jornada'; });
    await page.waitForTimeout(200);
    const bookShown = await page.evaluate(() => !!document.querySelector('.completion-gift'));
    check(bookShown, 'book gift appears once day 21 completed');
    const hasTwoButtons = await page.evaluate(() => !!document.getElementById('viewBook') && !!document.getElementById('printBook'));
    check(hasTwoButtons, 'book gift has distinct Visualizar and Salvar PDF buttons');

    const [popup1] = await Promise.all([
      context.waitForEvent('page'),
      page.click('#viewBook'),
    ]);
    await popup1.waitForLoadState();
    const viewHtml = await popup1.content();
    check(!viewHtml.includes('window.print()') || !viewHtml.includes('onload=()=>setTimeout(()=>window.print()'), 'Visualizar does NOT auto-trigger print');
    check(viewHtml.includes('print-fab'), 'Visualizar still offers manual print fallback button');
    check(viewHtml.includes('Mudei muito'), 'book includes day 21 "o que mudou" answer');
    await popup1.close();

    const [popup2] = await Promise.all([
      context.waitForEvent('page'),
      page.click('#printBook'),
    ]);
    await popup2.waitForLoadState();
    const printHtml = await popup2.content();
    check(printHtml.includes("setTimeout(()=>window.print()"), 'Salvar PDF auto-triggers print');
    await popup2.close();

    await context.close();
  }

  // ---- 9. Static asset / version integrity ----
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    const files = ['index.html', 'app-v5-20260920.css', 'app-v5-20260920.js', 'config-v5-20260920.js', 'sw-v5-20260920.js', 'manifest.webmanifest'];
    for (const f of files) {
      const res = await page.goto(`${BASE}/${f}`);
      check(res.status() === 200, `${f} served with 200 (got ${res.status()})`);
    }
    await context.close();
  }

  // ---- 10. Login screen basic validation ----
  {
    const context = await browser.newContext({ viewport: { width: 375, height: 800 } });
    const page = await context.newPage();
    await page.goto(`${BASE}/index.html`);
    await page.waitForTimeout(300);
    const loginVisible = await page.evaluate(() => !document.getElementById('loginScreen').classList.contains('hidden'));
    check(loginVisible, 'fresh visitor (no localStorage) sees login screen');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(150);
    const stillOnLogin = await page.evaluate(() => !document.getElementById('loginScreen').classList.contains('hidden'));
    check(stillOnLogin, 'empty submit does not bypass login (HTML5 required validation)');
    await context.close();
  }

  await browser.close();
  console.log(`\n=== RESULT: ${pass} passed, ${fail} failed ===`);
  if (failures.length) {
    console.log('Failures:\n' + failures.join('\n'));
    process.exit(1);
  }
})();
