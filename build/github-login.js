/**
 * GitHub-Anmeldung ueber den Geraete-Ablauf ("device flow").
 * Der Nutzer meldet sich auf github.com selbst an - hier wird kein Passwort
 * eingegeben und keines gespeichert. Zurueck kommt nur ein Zugriffs-Token.
 *
 *   node build/github-login.js
 */
const fs = require('fs');
const path = require('path');

const CLIENT_ID = '178c6fc778ccc68e1d6a';   // oeffentliche Client-ID der GitHub-CLI
const SCOPES = 'repo';
const TOKEN_DATEI = process.env.TOKEN_DATEI || path.join(__dirname, '.token');

async function post(url, daten) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(daten)
  });
  return r.json();
}

(async () => {
  const start = await post('https://github.com/login/device/code',
    { client_id: CLIENT_ID, scope: SCOPES });
  if (!start.device_code) {
    console.error('FEHLER: ' + JSON.stringify(start));
    process.exit(1);
  }

  console.log('CODE:  ' + start.user_code);
  console.log('SEITE: ' + start.verification_uri);
  console.log('gueltig fuer ' + Math.round(start.expires_in / 60) + ' Minuten');
  console.log('warte auf Bestaetigung ...');

  const bis = Date.now() + start.expires_in * 1000;
  let pause = (start.interval || 5) * 1000;
  while (Date.now() < bis) {
    await new Promise(r => setTimeout(r, pause));
    const a = await post('https://github.com/login/oauth/access_token', {
      client_id: CLIENT_ID,
      device_code: start.device_code,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
    });
    if (a.access_token) {
      fs.writeFileSync(TOKEN_DATEI, a.access_token, { mode: 0o600 });
      const me = await (await fetch('https://api.github.com/user',
        { headers: { Authorization: 'Bearer ' + a.access_token, Accept: 'application/vnd.github+json' } })).json();
      console.log('ANGEMELDET als ' + me.login);
      process.exit(0);
    }
    if (a.error === 'authorization_pending') continue;
    if (a.error === 'slow_down') { pause += 5000; continue; }
    console.error('ABGEBROCHEN: ' + (a.error_description || a.error));
    process.exit(1);
  }
  console.error('ZEIT ABGELAUFEN - bitte neu starten.');
  process.exit(1);
})();
