// Minimal DOM shim: only what md2dom.js needs, so tests run under QuickJS (`qjs test/test.js`)
const esc = (s, re = /[&<>]/g) => String(s).replace(re, c => `&${{ '&': 'amp', '<': 'lt', '>': 'gt', '"': 'quot' }[c]};`);
const VOID = new Set(['hr', 'img', 'br']);
// properties that the real DOM reflects as attributes (others, like span.href, stay JS expandos)
const REFLECT = { '*': { id: 'id', className: 'class', title: 'title', lang: 'lang' }, a: { href: 'href' }, img: { src: 'src', alt: 'alt' }, ol: { start: 'start' }, td: { align: 'align' }, th: { align: 'align' } };

class Node { childNodes = [] }
globalThis.Text = class Text extends Node {
	constructor(data = '') { super(); this.data = String(data) }
	get outerHTML() { return esc(this.data) }
};
class Element extends Node {
	constructor(tagName) { super(); Object.defineProperty(this, 'tagName', { value: tagName }) }
	append(...nodes) { for (const n of nodes) this.appendChild(typeof n == 'string' ? new Text(n) : n) }
	appendChild(n) { this.childNodes.push(n); return n }
	removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); return n }
	querySelectorAll(sel) {
		if (sel != ':scope>p:empty') throw new Error(`dom shim: unsupported selector ${sel}`);
		return this.childNodes.filter(n => n.tagName == 'p' && n.childNodes.every(c => c instanceof Text && !c.data));
	}
	get outerHTML() {
		const map = { ...REFLECT['*'], ...REFLECT[this.tagName] };
		const attrs = Object.keys(this).filter(k => k in map).map(k => ` ${map[k]}="${esc(this[k], /[&"]/g)}"`).join('');
		return `<${this.tagName}${attrs}>` + (VOID.has(this.tagName) ? '' : this.childNodes.map(c => c.outerHTML).join('') + `</${this.tagName}>`);
	}
}
globalThis.document = { createElement: tagName => new Element(tagName) };
