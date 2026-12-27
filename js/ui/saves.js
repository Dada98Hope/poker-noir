// The saved game: one slot in this browser, and moving it to another device.
import { store } from '../app.js';
import { locale } from '../i18n.js';
import { openPending } from './career.js';
import { ICON, L, cash, esc, fmt, toast } from './dom.js';
import { closeSheet, isSheetOpen, openSheet, refreshSheet } from './sheet.js';

const handsIn = state => state.stats.quick.hands + state.stats.tourney.hands;
const when = ts => new Date(ts).toLocaleString(locale(), { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

/** One line saying where progress is kept. */
export const saveLine = () => (store.broken ? L("This browser isn't saving") : L('Saved on this device'));

const PROBLEM = {
  unreadable: "That isn't a Poker Noir save, or part of it is missing.",
  older: 'That save is older than your progress here. You can only move forward.',
  same: 'That is the save you already have here.',
  legacy: 'Backups from older versions only work before you have played a hand.'
};

export function openSave() {
  let msg = '', open = false;
  const redraw = () => { if (isSheetOpen()) refreshSheet(); };

  async function load(text) {
    if (!text.trim()) return toast(L('Paste a code first'));
    const found = await store.inspect(text);
    if (found.error) { msg = L(PROBLEM[found.error]); return redraw(); }
    confirmLoad(found.save);
  }

  openSheet({
    title: () => L('Saved game'),
    render: () => `
      <div class="figures big" style="--cols:2">
        <div><b class="tabular">${cash(store.career.bank)}</b><span>${L('Bankroll')}</span></div>
        <div><b class="tabular">${fmt(handsIn(store.state))}</b><span>${L('Hands played')}</span></div></div>
      <div class="panel save-state"><i class="dot ${store.broken ? 'expired' : 'synced'}"></i><span>${store.broken ? L("This browser isn't saving") : L('Last saved {when}', { when: when(store.savedAt) })}</span></div>
      <p class="muted">${store.broken
        ? L('Private browsing or full storage can cause this. Copy the save below before you close the game.')
        : L('The game saves by itself after every action. There is one save, and it is always overwritten, so a lost hand stays lost.')}</p>
      <button class="btn primary" data-do="save">${ICON.save} ${L('Save now')}</button>
      <label class="labelled">${L('Your nickname')}<input class="field" data-in="name" maxlength="16" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${L('You')}" value="${esc(store.cfg.heroName === 'You' ? '' : store.cfg.heroName)}"></label>
      <div class="group"><h3>${L('Move to another device')}</h3>
        <p class="muted">${L('Save a file or copy a code here, then load it on the other device. It includes your seat at the table.')}</p>
        <div class="row"><button class="btn" data-do="file">${L('Save as a file')}</button><button class="btn" data-do="copy">${L('Copy as a code')}</button></div></div>
      <div class="group"><h3>${L('Load a save')}</h3>
        ${msg ? `<div class="message error" role="alert">${esc(msg)}</div>` : ''}
        <div class="row"><button class="btn" data-do="pick">${L('Open a file')}</button><button class="btn" data-do="paste" aria-expanded="${open}">${L('Paste a code')}</button></div>
        <input type="file" id="save-file" accept=".txt,text/plain" hidden>
        ${open ? `<textarea class="field" id="save-code" rows="3" aria-label="${L('Save code')}" autocapitalize="none" autocorrect="off" spellcheck="false"></textarea><button class="btn primary" data-do="load">${L('Load this code')}</button>` : ''}</div>`,
    on: {
      save: () => { const ok = store.saveNow(); refreshSheet(); toast(ok ? L('Game saved') : L("This browser isn't saving")); },
      file: async () => {
        const file = new File([await store.exportCode()], 'poker-noir-save.txt', { type: 'text/plain' });
        // Phones get the share sheet (AirDrop, messages, files); computers download.
        if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
          try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
        }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10e3);
        toast(L('Save file downloaded'));
      },
      copy: async () => {
        const code = await store.exportCode();
        try {
          await navigator.clipboard.writeText(code);
          toast(L('Code copied'));
        } catch {
          open = true;
          refreshSheet();
          const box = document.getElementById('save-code');
          box.value = code;
          box.select();
          toast(L('Select the code and copy it'));
        }
      },
      pick: () => {
        const input = document.getElementById('save-file');
        input.onchange = async () => { if (input.files[0]) load((await input.files[0].text()).slice(0, 5e6)); };
        input.click();
      },
      paste: () => { open = !open; msg = ''; refreshSheet(); if (open) document.getElementById('save-code').focus(); },
      load: () => load(document.getElementById('save-code').value)
    },
    input: { name: v => store.setCfg({ heroName: v.trim() || 'You' }) }
  });
}

function confirmLoad(save) {
  const col = (title, state) => `<div class="panel"><h3>${title}</h3><b class="tabular">${cash(state.career.bank)}</b><span class="muted tabular">${L('{n} {n:hand|hands}', { n: handsIn(state) })}</span></div>`;
  openSheet({
    title: () => L('Replace your save?'),
    render: () => `<div class="versus">${col(L('This device now'), store.state)}${col(L('The save you are loading'), save.state)}</div>
      <p>${L("There is only one save slot, so what's on this device now is overwritten. This can't be undone.")}</p>
      <button class="btn danger" data-do="yes">${L('Overwrite and load')}</button><button class="btn" data-do="no">${L('Cancel')}</button>`,
    on: {
      yes: () => { store.replace(save); closeSheet(); toast(L('Save loaded')); openPending(); },
      no: openSave
    }
  });
}
