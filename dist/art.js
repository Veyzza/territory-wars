'use strict';
// Two-tone emblems for menus and controls.
const glyphs={
 play:'<path fill="currentColor" d="M7 4L20 12 7 20Z"/>',
 pause:'<path stroke-width="4" d="M8 5V19 M16 5V19"/>',
 next:'<path d="M9 5l7 7-7 7"/>',prev:'<path d="M15 5l-7 7 7 7"/>',
 close:'<path d="M5 5l14 14M19 5L5 19"/>',
 settings:'<path d="M10 2h4l.6 2.8 2 .9L19 4.5l2 3.6-2 2.1v3.6l2 2.1-2 3.6-2.4-1.2-2 .9L14 22h-4l-.6-2.8-2-.9L5 19.5l-2-3.6 2-2.1v-3.6L3 8.1 5 4.5l2.4 1.2 2-.9Z"/><circle cx="12" cy="12" r="3"/>',
 sound:'<path fill="currentColor" d="M2 9h4l6-5v16l-6-5H2Z"/><path d="M16 8Q20 12 16 16M19 5Q26 12 19 19"/>',
 mute:'<path fill="currentColor" d="M2 9h4l6-5v16l-6-5H2Z"/><path d="M16 9l6 6m0-6-6 6"/>',
 map:'<path fill="#ffe1a0" d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3Z"/><path fill="#edb954" d="M9 2v17l6 3V5Z"/><path stroke="#b65631" stroke-width="1.7" d="M16 10l4 4m0-4-4 4M5 15l1-2 3-1" />',
 bolt:'<path fill="#ffd24b" d="M14 1L4 14h7l-1 9L21 9h-8Z"/>',
 trophy:'<path stroke="#ffcd52" stroke-width="2.3" d="M6 5H2q0 8 6 8m10-8h4q0 8-6 8M12 14v5M7 21h10"/><path stroke="#fff1a7" fill="#ffb626" d="M6 3h12q0 12-6 12T6 3Z"/><path stroke="#fff5c3" d="M9 6l.6 3"/>',
 up:'<path fill="#62ea9a" stroke="#d3ffce" d="M12 2l10 10h-6v5H8v-5H2Z"/><path stroke="#89efb0" stroke-width="3" d="M8 21h8"/>',
 shield:'<path fill="#7eaafa" stroke="#ffe494" d="M3 5l9-3 9 3q0 13-9 17Q3 18 3 5Z"/><path fill="#4367d5" stroke="none" d="M12 4l7 2q0 10-7 14Z"/><path fill="#ffcf4c" stroke="none" d="M12 6l3 5-3 5-3-5Z"/>',
 stats:'<path stroke="#acf3ff" fill="#33bddc" d="M3 20v-8h4v8zm7 0V4h4v16zm7 0V9h4v11Z"/>',
 coin:'<circle cx="12" cy="12" r="10" stroke="#ffed97" fill="#ffb521"/><circle cx="12" cy="12" r="7" stroke="#e78b11"/><path fill="#fff49e" stroke="none" d="M12 5l4.6 7L12 19l-4.6-7Z"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 018 0v3M12 14v3"/>',
 check:'<path stroke-width="3" d="M4 13l5 5L20 6"/>', all:'<path fill="currentColor" d="M3 18V7l5 5 4-9 4 9 5-5v11z"/><path d="M4 21h16"/>',
 reset:'<path d="M4 9a9 9 0 1 1 1 9M4 3v6h6"/>',
 help:'<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 116 0c0 3-3 2-3 5m0 3v.2"/>',
 infinity:'<path d="M12 12C3-3-3 21 7 17c3-1 7-9 10-10 10-4 4 20-5 5Z"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 home:'<path d="M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',
 clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'
};
function icon(k,size=24){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+glyphs[k]+'</svg>'}
const logo=`<svg class="logo" viewBox="0 0 530 290" aria-label="Territory Wars">
<defs>
<linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fffab5"/><stop offset=".44" stop-color="#ffdf53"/><stop offset=".47" stop-color="#ffc438"/><stop offset="1" stop-color="#ff9022"/></linearGradient>
<linearGradient id="ice" x2="0" y2="1"><stop stop-color="white"/><stop offset=".56" stop-color="#ffffef"/><stop offset=".58" stop-color="#e4f6ff"/><stop offset="1" stop-color="#9ad1fd"/></linearGradient>
<path id="star" d="M0 -16L5 -6 17 -5 8 4 10 16 0 10 -10 16 -8 4 -17 -5 -5 -6Z"/>
<g id="crown" stroke-linejoin="round"><path d="M-39-29L-19-12 0-40 19-12 39-29 31 5H-31Z"/><path d="M-30 13H30" stroke-width="7" stroke-linecap="round"/><circle cx="-39" cy="-29" r="5"/><circle cx="39" cy="-29" r="5"/><circle cy="-40" r="5"/></g>
<text id="line1" x="265" y="151" textLength="487" lengthAdjust="spacingAndGlyphs" font-size="102">TERRITORY</text>
<text id="line2" x="265" y="255" textLength="363" lengthAdjust="spacingAndGlyphs" font-size="141">WARS</text></defs>
<g transform="translate(265,57)" fill="url(#gold)" stroke="#0a2956" stroke-width="9">
<use href="#crown"/><use href="#crown" stroke="#ffe063" stroke-width="2"/><path fill="#2181ee" stroke="#fff89b" stroke-width="2" d="M0-23l7 10-7 10-7-10Z"/>
<path fill="#ffe291" stroke="none" d="M-53 0L-188 5 -53 8Zm106 0L188 5 53 8Z"/></g>
<g font-family="Royal,sans-serif" font-weight="700" text-anchor="middle" stroke-linejoin="round" letter-spacing="-3" transform="rotate(-3 265 160) skewX(-3)">
<g stroke="#071d44" stroke-width="22" transform="translate(0 10)"><use href="#line1"/><use href="#line2"/></g>
<g stroke="#0b315d" stroke-width="18"><use href="#line1"/><use href="#line2"/></g>
<use href="#line1" fill="#4579ad" stroke="#4579ad" stroke-width="5" y="6"/>
<use href="#line1" fill="url(#ice)" stroke="url(#ice)" stroke-width="3.5"/>
<use href="#line2" fill="#bc501e" stroke="#bc501e" stroke-width="6" y="7"/>
<use href="#line2" fill="url(#gold)" stroke="url(#gold)" stroke-width="4"/>
<g fill="url(#gold)" stroke="#092952" stroke-width="7" paint-order="stroke"><use href="#star" x="51" y="210"/><use href="#star" x="482" y="210"/></g></g></svg>`;
