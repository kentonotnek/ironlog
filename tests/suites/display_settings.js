// Highlight colour in both themes, and the brightness and contrast sliders.
(async function () {
  const out = [];
  let fails = 0;
  function eq(name, got, want) {
    const g = JSON.stringify(got), w = JSON.stringify(want);
    if (g === w) out.push('ok   ' + name);
    else { fails++; out.push('FAIL ' + name + '\n       got  ' + g + '\n       want ' + w); }
  }
  const $ = id => document.getElementById(id);
  const cssVar = n => document.documentElement.style.getPropertyValue(n);
  const hue = hex => {
    const [r, g, b] = hexToRgb(hex), hi = Math.max(r, g, b), d = hi - Math.min(r, g, b);
    return 60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4);
  };
  const slide = (k, v) => { const el = $('tone-' + k); el.value = v; el.oninput(); el.onchange(); };

  try {
    // ═══ Stylesheet rules ═══
    const css = document.querySelector('style').textContent;
    const body = css.slice(css.indexOf('}') + 1);
    eq('no literal greys or fixed green', (body.match(/#[0-9a-f]{3,6}\b/gi) || []).filter(h => /^#(.)\1\1$|^#(..)\2\2$|^#3a7000$/i.test(h)), []);
    const used = [...new Set([...body.matchAll(/--g-([0-9a-f]{2})/g)].map(m => m[1]))].sort();
    eq('every grey used is one the settings adjust', used.filter(x => !GREYS.includes(parseInt(x, 16))), []);
    eq('standard settings leave greys as designed', ['dark', 'light'].map(t => GREYS.filter(v => toneGrey(v, t) !== v)), [[], []]);

    // ═══ Highlight colour ═══
    setTheme('dark');
    $('swatch-blue').click();
    eq('dark theme shows the colour itself', cssVar('--accent'), '#47c8ff');
    setTheme('light');
    const shown = Object.keys(ACCENTS).filter(a => a !== 'mono').map(a => { $('swatch-' + a).click(); return cssVar('--accent'); });
    eq('light theme: each choice looks different', new Set(shown).size, 6);
    eq('light theme: same hue as chosen', shown.map((h, i) => Math.abs(hue(h) - hue(Object.values(ACCENTS)[i])) < 3), Array(6).fill(true));
    eq('light theme: readable on the page', shown.map(h => contrastRatio(h, '#f4f4f4') >= 4.5), Array(6).fill(true));
    const probe = $('build-save-btn');
    probe.style.transition = 'none';
    eq('light theme: buttons use it', rgbToHex(getComputedStyle(probe).backgroundColor.match(/\d+/g).map(Number)), shown[5]);

    $('swatch-mono').click();
    eq('light theme: black', [cssVar('--accent'), cssVar('--on-accent'), $('swatch-mono').classList.contains('active')], ['#000000', '#fff', true]);
    setTheme('dark');
    eq('the same choice is white in the dark theme', [cssVar('--accent'), cssVar('--on-accent')], ['#ffffff', '#000']);
    settings.accent = 'yellow';
    loadSettings();
    eq('the choice is remembered', settings.accent, 'mono');

    // ═══ Brightness and contrast ═══
    for (const t of ['dark', 'light']) {
      setTheme(t);
      const page = PAGE_GREY[t];
      const ratio = v => contrastRatio(greyHex(v, t), greyHex(page, t));
      const before = [0x77, 0x88, 0x99].map(ratio);
      slide('contrast', 5);
      eq(t + ': contrast makes dim text stand out more', [0x77, 0x88, 0x99].map((v, i) => ratio(v) > before[i] * 1.25), [true, true, true]);
      slide('contrast', -5);
      eq(t + ': less contrast softens it', [0x77, 0x88, 0x99].map((v, i) => ratio(v) < before[i]), [true, true, true]);
      let ordered = true;
      for (let b = -5; b <= 5; b++) for (let c = -5; c <= 5; c++) {
        settings.tone[t] = { brightness: b, contrast: c };
        for (let i = 1; i < GREYS.length; i++) if (toneGrey(GREYS[i], t) < toneGrey(GREYS[i - 1], t)) ordered = false;
      }
      eq(t + ': greys never swap order', ordered, true);
      resetTone();
      slide('brightness', 5);
      const up = toneGrey(page, t);
      slide('brightness', -5);
      eq(t + ': brightness moves the page', up > page && toneGrey(page, t) < page, true);
      resetTone();
    }

    // Each theme keeps its own, it is saved, and it travels in a backup
    setTheme('dark'); slide('contrast', 4);
    setTheme('light'); slide('contrast', 2);
    eq('sliders show the current theme', [$('tone-contrast').value, $('tone-contrast-val').textContent], ['2', '+2']);
    const want = { dark: { brightness: 0, contrast: 4 }, light: { brightness: 0, contrast: 2 } };
    eq('saved', Store.getJSON(SETTINGS_KEY).tone, want);
    eq('in the backup', buildBackup().settings.tone, want);
    resetTone();
    eq('reset affects this theme only', settings.tone, { dark: want.dark, light: { brightness: 0, contrast: 0 } });
    Store.setJSON(SETTINGS_KEY, { tone: { dark: { contrast: 99, brightness: 'x' }, light: null } });
    loadSettings();
    eq('bad saved values are ignored', settings.tone.dark, want.dark);
  } catch (e) { fails++; out.push('EXCEPTION ' + e.stack); }
  if (window.__errs && __errs.length) { fails++; out.push('PAGE ERRORS ' + __errs.join(' | ')); }
  out.push(fails ? `RESULT: ${fails} FAILED` : 'RESULT: ALL PASSED');
  $('test-out').textContent = '@@START\n' + out.join('\n') + '\n@@END';
})();
