// Makes www/index.html for the packaged app: the real ../index.html with
// shell.js placed ahead of the app's own script. Nothing else is changed.
const fs = require('fs');
const path = require('path');

const page = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const shell = fs.readFileSync(path.join(__dirname, 'shell.js'), 'utf8');
const at = page.indexOf('<script>');
if (at < 0) throw new Error('index.html has no <script> to put the shell in front of');
if (shell.includes('</script')) throw new Error('shell.js must not contain a closing script tag');

const www = path.join(__dirname, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www);
fs.writeFileSync(path.join(www, 'index.html'), `${page.slice(0, at)}<script>\n${shell}</script>\n${page.slice(at)}`);
