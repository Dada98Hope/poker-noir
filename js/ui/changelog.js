import { CHANGELOG, VERSION } from '../data/changelog.js';
import { L, esc } from './dom.js';
import { lang, locale } from '../i18n.js';
import { openSheet } from './sheet.js';

// Read as UTC so the day doesn't shift with the player's time zone.
const day = iso => new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function openChangelog() {
  openSheet({
    title: L("What's new"),
    render: () => CHANGELOG.map(r => ({ ...r, ...(lang() === 'cs' ? r.cs : {}) })).map(r => `<section class="release">
      <h3>${esc(r.version)} · ${esc(r.title)}${r.version === VERSION ? `<span class="pill">${L('Your version')}</span>` : ''}</h3>
      ${r.date ? `<p class="muted">${day(r.date)}</p>` : ''}
      <ul>${r.changes.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
    </section>`).join('')
  });
}
