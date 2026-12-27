import { store, sync } from '../app.js';
import { credentialError } from '../shared/save.js';
import { ICON, cash, esc, toast } from './dom.js';
import { closeSheet, currentSheet, openSheet, refreshSheet } from './sheet.js';

const TITLE = 'Account';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** One line describing where progress is being kept. */
export function syncLine() {
  if (!store.user) return 'Saved on this phone only';
  switch (sync.status) {
    case 'syncing': return 'Syncing…';
    case 'expired': return 'Sign in again to sync';
    case 'offline': return store.pending ? `Offline, ${plural(store.pending, 'change')} waiting` : 'Offline';
    default: return store.pending ? 'Saving…' : 'Synced';
  }
}

export function openAccount() {
  let mode = 'signup';
  let msg = '', kind = '', busy = false, nick = '';
  let changing = false;
  const say = (m, k = '') => { msg = m; kind = k; };
  const redraw = () => { if (currentSheet() === TITLE) refreshSheet(); };

  async function attempt(fn, done) {
    if (busy) return;
    busy = true;
    say('One moment…');
    redraw();
    try {
      await fn();
      say('');
      done();
    } catch (e) {
      say(e.offline ? `${e.message} You can keep playing; try again when you're connected.` : e.message, 'error');
    }
    busy = false;
    redraw();
  }

  const message = () => `<div class="message ${kind}" role="alert">${esc(msg)}</div>`;

  const signInForm = expired => `
    ${expired ? `<p>Your sign-in on this phone has ended. Everything you've played is safe here and will sync once you're back in.</p>` : `
    <div class="seg"><button data-do="mode" data-v="signup" aria-pressed="${mode === 'signup'}">New account</button><button data-do="mode" data-v="login" aria-pressed="${mode === 'login'}">Sign in</button></div>`}
    <form class="stack" data-form="${mode}">
      <label class="labelled">Nickname<input class="field" name="nick" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="16" required value="${esc(nick)}"></label>
      <label class="labelled">Password<input class="field" name="pass" type="password" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}" minlength="8" maxlength="128" required></label>
      ${mode === 'signup' ? '<label class="labelled">Password again<input class="field" name="pass2" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></label>' : ''}
      ${message()}
      <button class="btn primary" ${busy ? 'disabled' : ''}>${mode === 'signup' ? 'Create account' : 'Sign in'}</button>
    </form>
    <p class="muted" style="font-size:13.5px">${mode === 'signup'
      ? `Your ${cash(store.bankroll)}, stats and notes move into the account. There's no email, so a forgotten password can't be recovered by you: keep it somewhere safe.`
      : expired ? '' : 'Loads your account here. Progress you made on this phone without an account stays put and comes back when you sign out.'}</p>`;

  const signedIn = () => `
    <div class="figures big" style="--cols:2"><div><b>${esc(store.user.nick)}</b><span>Signed in</span></div><div><b class="tabular">${cash(store.bankroll)}</b><span>Bankroll</span></div></div>
    <div class="panel row" style="align-items:center"><span class="dot ${sync.status}"></span><span>${syncLine()}${sync.status === 'synced' && sync.lastSync ? ` at ${new Date(sync.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}</span></div>
    <button class="btn primary" data-do="sync" ${sync.status === 'syncing' ? 'disabled' : ''}>Sync now</button>
    ${changing ? `<form class="stack" data-form="password">
        <input name="username" autocomplete="username" value="${esc(store.user.nick)}" hidden>
        <label class="labelled">Current password<input class="field" name="old" type="password" autocomplete="current-password" maxlength="128" required></label>
        <label class="labelled">New password<input class="field" name="pass" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></label>
        ${message()}<button class="btn primary" ${busy ? 'disabled' : ''}>Change password</button></form>`
      : `${message()}<button class="btn" data-do="change">Change password</button>`}
    <button class="btn" data-do="logout" ${busy ? 'disabled' : ''}>Sign out</button>`;

  const backup = () => `<details><summary>Backup code ${ICON.next}</summary><div class="stack" style="padding-bottom:12px">
      <p class="muted" style="font-size:13.5px">Copy a code to keep your progress anywhere, or paste one to restore it. Codes from the original Poker Noir (PN3) work too.</p>
      <textarea class="field" name="code" rows="3" aria-label="Backup code" autocapitalize="none" autocorrect="off" spellcheck="false"></textarea>
      <div class="row"><button class="btn" data-do="export">Copy my code</button><button class="btn" data-do="import">Restore</button></div></div></details>`;

  const codeBox = () => document.querySelector('#sheet [name="code"]');

  openSheet({
    title: TITLE,
    render() {
      if (!store.user) return signInForm(false) + backup();
      if (sync.status === 'expired') { mode = 'login'; nick = store.user.nick; return signInForm(true) + '<button class="btn" data-do="logout">Sign out on this phone</button>'; }
      return signedIn() + backup();
    },
    on: {
      mode: v => {
        nick = document.querySelector('#sheet [name="nick"]').value;
        mode = v;
        say('');
        redraw();
      },
      sync: () => sync.syncNow(),
      change: () => { changing = true; say(''); redraw(); },
      logout: () => attempt(() => sync.logOut(), () => toast('Signed out')),
      export: async () => {
        const box = codeBox();
        box.value = store.exportCode();
        try {
          await navigator.clipboard.writeText(box.value);
          toast('Code copied');
        } catch { box.select(); toast('Select the code and copy it'); }
      },
      import: () => {
        const code = codeBox().value;
        if (!code.trim()) return toast('Paste a code first');
        openSheet({
          title: 'Restore this backup?', render: () => `<p>It replaces the bankroll, stats, notes and settings you have now (${cash(store.bankroll)}).</p>
            <button class="btn danger" data-do="yes">Replace with backup</button><button class="btn" data-do="no">Cancel</button>`,
          on: {
            yes: () => { if (store.importCode(code)) { closeSheet(); toast('Backup restored'); } else { openAccount(); toast("That code can't be read"); } },
            no: () => openAccount()
          }
        });
      }
    },
    submit(form) {
      const f = Object.fromEntries(new FormData(form));
      if (form.dataset.form === 'password') {
        return attempt(() => sync.changePassword(f.old, f.pass), () => { changing = false; say('Password changed. Other devices have been signed out.', 'ok'); });
      }
      nick = f.nick.trim();
      const bad = mode === 'signup' && (credentialError(nick, f.pass) || (f.pass !== f.pass2 && "The passwords don't match."));
      if (bad) { say(bad, 'error'); return redraw(); }
      return mode === 'signup'
        ? attempt(() => sync.signUp(nick, f.pass), () => toast(`Welcome, ${store.user.nick}`))
        : attempt(() => sync.logIn(nick, f.pass), () => toast(`Welcome back, ${store.user.nick}`));
    }
  });
}

// Keep the sheet's status line live, unless that would wipe something being typed.
sync.subscribe(() => {
  if (currentSheet() === TITLE && !document.querySelector('#sheet form') && !codeInUse()) refreshSheet();
});
const codeInUse = () => !!document.querySelector('#sheet details[open]');
