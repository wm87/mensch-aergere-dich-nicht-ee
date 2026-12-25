import { $, button, h } from './dom.js';

// Ein einziger Dialog für alles, was sich über das Spiel legt
const dialog = $('#sheet');

$('#sheet-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
});

export function openSheet(title, ...content) {
    $('#sheet-title').textContent = title;
    $('#sheet-body').replaceChildren(...content);
    if (!dialog.open) dialog.showModal();
    $('#sheet-body').scrollTop = 0;
}

export function closeSheet() {
    dialog.close();
}

export function confirmSheet(title, text, confirmLabel, onConfirm) {
    openSheet(title,
        h('p', { class: 'lead' }, text),
        h('div', { class: 'actions' },
            button('close', 'Abbrechen', closeSheet),
            button('check', confirmLabel, () => {
                closeSheet();
                onConfirm();
            }, { class: 'button primary' })));
}

// Reiter: [{ label, content: () => Element }]
export function tabs(items) {
    const body = h('div', { class: 'tab-body' });
    const buttons = items.map(({ label, content }, index) => h('button', { type: 'button', role: 'tab', onclick: () => select(index) }, label));

    function select(index) {
        buttons.forEach((tab, i) => tab.setAttribute('aria-selected', i === index));
        body.replaceChildren(items[index].content());
    }
    select(0);
    return [h('div', { class: 'tabs', role: 'tablist' }, buttons), body];
}
