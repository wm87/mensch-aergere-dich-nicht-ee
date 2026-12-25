import { h } from './dom.js';
import { RULES } from './rules-text.js';
import { openSheet } from './sheet.js';

// Links die Nummern wie auf dem Brett, daneben groß die gewählte Regel
export function openRules(number = 1) {
    const detail = h('article', { class: 'rule' });
    const chips = RULES.map(({ title }, index) =>
        h('button', { type: 'button', 'aria-label': `Regel ${index + 1}: ${title}`, onclick: () => show(index + 1) }, index + 1));

    function show(selected) {
        const { title, text, duty } = RULES[selected - 1];
        chips.forEach((chip, index) => chip.setAttribute('aria-pressed', index + 1 === selected));
        detail.replaceChildren(
            h('span', { class: 'rule-number', 'aria-hidden': 'true' }, selected),
            h('h3', {}, title),
            h('p', {}, duty && h('strong', { class: 'duty' }, 'Pflicht'), text));
    }

    show(number);
    openSheet('Spielregeln', h('div', { class: 'rules' }, h('div', { class: 'rule-chips' }, chips), detail));
}
