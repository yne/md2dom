#!/bin/env qjs
// Non-regression suite: `qjs tests/run.js` (exits non-zero on failure)
// Expected outputs record CURRENT behaviour, known quirks included: each blank line yields an empty <s>,
// nested list blocks are children of <ul>/<ol> instead of their <li>, quote text keeps the space after `>`.
import "./dom.js";
import md2dom from "../md2dom.js";

const render = (md, opts) => [...new md2dom(opts).parse(md)].map(n => n.outerHTML).join('');
const cases = /**@type {[string, string, object?][]}*/([
	// inline
	["**strong** __strong__", "<p><strong>strong</strong> <strong>strong</strong></p>"],
	["*em* _em_ snake_case_name", "<p><em>em</em> <em>em</em> snake_case_name</p>"],
	["st{*ron*}g em{_pha_}sis high{=li=}ght de{-le-}tion in{+ser+}tion st{~ri~}ke", "<p>st<strong>ron</strong>g em<em>pha</em>sis high<mark>li</mark>ght de<del>le</del>tion in<ins>ser</ins>tion st<s>ri</s>ke</p>"],
	["~~strike~~ ~sub~ ^sup^", "<p><s>strike</s> <sub>sub</sub> <sup>sup</sup></p>"],
	["`code *not em*` ``a`b``", "<p><code>code *not em*</code> <code>a`b</code></p>"],
	[":+1: :unknown: 10:30:45", "<p><span title=\"+1\">👍</span> :unknown: 10:30:45</p>", { emojis: { "+1": "👍" } }],
	// links
	["[rel](url) [frag](#top) [proto](//yne.fr) [web](https://x.y)", "<p><a href=\"url\">rel</a> <a href=\"#top\">frag</a> <a href=\"//yne.fr\">proto</a> <a href=\"https://x.y\">web</a></p>"],
	["[js](javascript:x) [js2]( javascript:x) [JS](JAVASCRIPT:x)", "<p><span>js</span> <span>js2</span> <span>JS</span></p>"],
	["<https://x.y> <user@mail.com> <ftp://x.y>", "<p><a href=\"https://x.y\">https://x.y</a> <a href=\"mailto:user@mail.com\">user@mail.com</a> <a href=\"ftp://x.y\">ftp://x.y</a></p>"],
	["a < b > c <script>", "<p>a &lt; b &gt; c &lt;script&gt;</p>"],
	["![logo](logo.svg) [![linked](logo.svg)](url)", "<p><img alt=\"logo\" src=\"logo.svg\"> <a href=\"url\"><img alt=\"linked\" src=\"logo.svg\"></a></p>"],
	// headers
	["# Title\n###### Six\n####### Seven", "<h1 id=\"title\">Title</h1><h6 id=\"six\">Six</h6><p>####### Seven</p>"],
	["## Hello, World!", "<h2 id=\"doc-hello-world\">Hello, World!</h2>", { idPrefix: "doc-" }],
	// paragraphs
	["line one\nline two\n\nnew para", "<p>line one\nline two</p><s></s><p>new para</p>"],
	["**Bold** start\n*em* start\n-5 degrees\n+1 vote", "<p><strong>Bold</strong> start\n<em>em</em> start\n-5 degrees\n+1 vote</p>"],
	["para\n---\nafter", "<p>para</p><hr><p>after</p>"],
	["para\n***", "<p>para</p><hr>"],
	["a\r\nb", "<p>a\nb</p>"],
	// code blocks
	["```js\nlet a = 1 < 2;\n```", "<pre><code lang=\"js\">let a = 1 &lt; 2;</code></pre>"],
	["````\n```\nnested\n```\n````", "<pre><code lang=\"\">```\nnested\n```</code></pre>"],
	// quotes
	["> quote\nlazy line", "<blockquote> quote\nlazy line</blockquote>"],
	["> **Note** bold\n> - not a list", "<blockquote> <strong>Note</strong> bold - not a list</blockquote>"],
	["> [!warning] careful\n> more", "<blockquote class=\"warning\">careful more</blockquote>"],
	["> [!note]\n> next line", "<blockquote class=\"note\"> next line</blockquote>"],
	["> one\n\n> two", "<blockquote> one\n</blockquote><s></s><blockquote> two</blockquote>"],
	// tables
	["|cell|", "<table><tr><td>cell</td></tr></table>"],
	["|A|B|\n|---|:-:|\n|1|2|", "<table><tr><th>A</th><th align=\"center\">B</th></tr><tr><td>1</td><td align=\"center\">2</td></tr></table>"],
	["|h|\n|:--|\n|l|\n\n|r|\n|--:|", "<table><tr><th align=\"left\">h</th></tr><tr><td align=\"left\">l</td></tr></table><s></s><table><tr><th align=\"right\">r</th></tr></table>"],
	["|a|\n| -5 |", "<table><tr><td>a</td></tr><tr><td> -5 </td></tr></table>"],
	["|a|b|\n|c|d|", "<table><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></table>"],
	// lists
	["- a\n- b\n* c\n+ d", "<ul><li>a</li><li>b</li></ul><s></s><ul><li>c</li></ul><s></s><ul><li>d</li></ul>"],
	["5. a\n2. b\n10. c", "<ol start=\"5\"><li>a</li><li>b</li><li>c</li></ol>"],
	["- a\n1. b", "<ul><li>a</li></ul><s></s><ol start=\"1\"><li>b</li></ol>"],
	["- a\n  - b\n    - c\n- d", "<ul><li>a</li><ul><li>b</li><ul><li>c</li></ul></ul><li>d</li></ul>"],
	["1. a\n    1. b\n  1. c\n1. d", "<ol start=\"1\"><li>a</li><ol start=\"1\"><li>b</li></ol><s></s><ol start=\"1\"><li>c</li></ol><li>d</li></ol>"],
	["- item *em*\n  continued", "<ul><li>item <em>em</em></li><p>continued</p></ul>"],
	// thematic break
	["---\n* * *\n- - -", "<hr><hr><hr>"],
]);

let failed = 0;
for (const [md, expected, opts] of cases) {
	const got = render(md, opts);
	if (got === expected) continue;
	failed++;
	console.log(`FAIL ${JSON.stringify(md)}\n  expected: ${expected}\n  got:      ${got}`);
}
console.log(`${cases.length - failed}/${cases.length} passed`);
if (failed) throw new Error(`${failed} test(s) failed`);
