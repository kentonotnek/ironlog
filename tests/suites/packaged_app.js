// What the page does differently inside a packaged app, using a stand-in for the
// Android side (mobile/shell.js provides the real one).
(async function () {
  const out = [];
  let fails = 0;
  function eq(name, got, want) {
    const g = JSON.stringify(got), w = JSON.stringify(want);
    if (g === w) out.push('ok   ' + name);
    else { fails++; out.push('FAIL ' + name + '\n       got  ' + g + '\n       want ' + w); }
  }
  const $ = id => document.getElementById(id);
  const tabs = [...document.querySelectorAll('#tabs .tab-btn')];
  const toast = () => $('toast').classList.contains('show') ? $('toast').textContent : null;
  const clearToast = () => $('toast').classList.remove('show');

  try {
    // ═══ Back button ═══
    eq('nothing open: back leaves the app', handleBack(), false);
    tabs[2].click();
    eq('back goes to the Log tab', [handleBack(), tabs[0].classList.contains('active'), $('panel-log').classList.contains('active')], [true, true, true]);
    tabs[2].click();
    openSettings();
    eq('back closes settings first', [handleBack(), $('settings-drawer').classList.contains('open'), tabs[2].classList.contains('active')], [true, false, true]);
    handleBack();
    eq('then there is nothing left', handleBack(), false);

    builderClear();
    $('build-ex-input').value = 'Dips';
    builderAddExercise();
    state.builder.exercises[0].tempo = '3-1';
    builderStartPacer();
    eq('back closes the pacer', [!!pacer, handleBack(), !!pacer, $('pacer').classList.contains('open')], [true, true, false, false]);
    builderClear();

    // ═══ Saving files ═══
    let answer = async () => true;
    const saved = [], themes = [];
    window.IRONLOG_SHELL = {
      saveFile: (name, text, type) => { saved.push({ name, text, type }); return answer(); },
      theme: (light, background) => themes.push([light, background]),
    };
    Store.remove('ironlog_last_backup');

    answer = async () => false;
    clearToast();
    await backupNow();
    eq('a cancelled save is not counted as a backup', [saved.length, Store.get('ironlog_last_backup'), toast()], [1, null, null]);

    answer = async () => { throw new Error('disk full'); };
    await backupNow();
    eq('a failed save says so and is not counted', [Store.get('ironlog_last_backup'), toast()], [null, 'Could not save the file. Try another place.']);

    answer = async () => true;
    clearToast();
    await backupNow();
    const last = saved[saved.length - 1];
    eq('a finished save is counted', [!!Store.get('ironlog_last_backup'), toast(), last.type, parseBackup(last.text).ok], [true, 'Backup saved', 'application/json', true]);

    exportIcs();
    exportLog();
    eq('calendar and log exports use the same dialog', saved.slice(-2).map(s => [s.name, s.type]), [['iron-log-calendar.ics', 'text/calendar'], ['workout-log.md', 'text/plain']]);

    // ═══ Theme ═══
    setTheme('light');
    setTheme('dark');
    eq('the system bars follow the theme', themes, [[true, '#f4f4f4'], [false, '#0f0f0f']]);
    delete window.IRONLOG_SHELL;
  } catch (e) { fails++; out.push('EXCEPTION ' + e.stack); }
  if (window.__errs && __errs.length) { fails++; out.push('PAGE ERRORS ' + __errs.join(' | ')); }
  out.push(fails ? `RESULT: ${fails} FAILED` : 'RESULT: ALL PASSED');
  $('test-out').textContent = '@@START\n' + out.join('\n') + '\n@@END';
})();
