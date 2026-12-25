export const $ = selector => document.querySelector(selector);

// Element bauen: h('button', { class: 'button', onclick }, icon('play'), 'Start').
// Text landet immer als Text im Dokument, Namen von Spielern können also kein HTML einschleusen.
export function h(tag, props = {}, ...children) {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
        if (value === undefined || value === false) continue;
        if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
        else if (key === 'style') for (const [name, setting] of Object.entries(value)) element.style.setProperty(name, setting);
        else element.setAttribute(key, value === true ? '' : value);
    }
    element.append(...children.flat().filter(child => child !== null && child !== undefined && child !== false));
    return element;
}

export function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `#i-${name}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.append(use);
    return svg;
}

export function button(name, label, onclick, props = {}) {
    return h('button', { type: 'button', class: 'button', onclick, ...props }, icon(name), label);
}

let toastTimer = 0;

export function toast(text) {
    const element = $('#toast');
    element.textContent = text;
    // Als Popover liegt der Hinweis auch über einem offenen Dialog
    element.hidePopover();
    element.showPopover();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.hidePopover(), 3200);
}
