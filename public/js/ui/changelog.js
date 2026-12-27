import { CHANGELOG, VERSION } from '../data/changelog.js';
import { esc } from './dom.js';
import { openSheet } from './sheet.js';

// Read as UTC so the day doesn't shift with the player's time zone.
const day = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function openChangelog() {
  openSheet({
    title: "What's new",
    render: () => CHANGELOG.map(r => `<section class="release">
      <h3>${esc(r.version)} · ${esc(r.title)}${r.version === VERSION ? '<span class="pill">Your version</span>' : ''}</h3>
      ${r.date ? `<p class="muted">${day(r.date)}</p>` : ''}
      <ul>${r.changes.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
    </section>`).join('')
  });
}
