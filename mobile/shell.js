// Connects the web app to the Android side (ShellPlugin.java). Runs before the
// app's own script, which looks for window.IRONLOG_BACKEND and IRONLOG_SHELL.
(() => {
  const files = window.IronLogFiles; // synchronous: see ShellPlugin.SavedFiles
  if (!files) return;
  const native = (method, options) => window.Capacitor.nativePromise('Shell', method, options || {});

  // Each saved key is one file. A failed write throws, so the app shows NOT SAVED.
  window.IRONLOG_BACKEND = {
    name: 'files',
    read: key => {
      const res = JSON.parse(files.read(key));
      if (res.error) throw new Error(res.error);
      return res.value === undefined ? null : res.value;
    },
    write: (key, value) => { const err = files.write(key, value); if (err) throw new Error(err); },
    remove: key => { const err = files.remove(key); if (err) throw new Error(err); },
    keys: () => JSON.parse(files.keys()),
  };

  window.IRONLOG_SHELL = {
    // Opens the system's save dialog. Resolves true once saved, false if cancelled.
    saveFile: async (name, text, type) => {
      const err = files.stage(text);
      if (err) throw new Error(err);
      return (await native('saveFile', { name, type })).saved;
    },
    theme: (light, background) => { native('theme', { light, background }).catch(() => {}); },
  };

  // Android's web view has no screen wake lock of its own
  const wakeLock = {
    request: async () => {
      await native('keepAwake', { on: true });
      return {
        addEventListener: () => {},
        release: () => native('keepAwake', { on: false }),
      };
    },
  };
  Object.defineProperty(navigator, 'wakeLock', { value: wakeLock, configurable: true });
})();
