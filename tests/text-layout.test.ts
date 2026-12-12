import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { templateSvg } from '../supabase/functions/_shared/artwork.ts';
import { WORDS_LAYOUT, layoutSubtitle, layoutWords, textWidthEm } from '../supabase/functions/_shared/textLayout.ts';
import type { TemplateId } from '../supabase/functions/_shared/artwork.ts';

const TEMPLATES: TemplateId[] = ['big-word', 'two-line', 'chest'];
const INPUTS = [
  // short
  'HI', 'GOOD VIBES', 'BONNES ONDES',
  // long phrases
  'HAPPY BIRTHDAY TO MY BEST FRIEND', 'JOYEUX ANNIVERSAIRE MON CHER AMI', "PAS AUJOURD'HUI MERCI BEAUCOUP",
  // accented capitals
  'ÉCOLE À PARIS', 'ÊTRE ÇA OÙ ÉLÈVE ÀÉ', 'À LA BONNE HEURE ÉTÉ',
  // single very long words
  'ANTIDISESTABLISHMENTARIANISM', 'ANTICONSTITUTIONNELLEMENT', 'ÉLÈVEÉLÈVEÉLÈVEÉLÈVEÉLÈVE', 'MMMMMMMMMMMMMMMMMMMM',
  // mixed
  'SUPERCALIFRAGILISTIC WORD', '  spaced   out  words ', '',
];

const wordsOf = (s: string) => s.normalize('NFC').trim().split(/\s+/).filter(Boolean);

describe('custom words layout', () => {
  for (const template of TEMPLATES) {
    for (const input of INPUTS) {
      it(template + ': ' + JSON.stringify(input), () => {
        const spec = WORDS_LAYOUT[template];
        const layout = layoutWords(input, spec);
        const words = wordsOf(input);
        // Every word appears whole and in order: breaks only happen at spaces.
        assert.deepEqual(layout.lines.flatMap((line) => line.split(' ')), words);
        // Each line fits the width.
        for (const line of layout.lines) assert.ok(textWidthEm(line) * layout.fontSize <= spec.maxWidth + 1e-6, line);
        // Never more lines than allowed, never larger than the base size.
        assert.ok(layout.lines.length <= spec.maxLines);
        assert.ok(layout.fontSize <= spec.baseSize + 1e-9 && layout.fontSize > 0);
      });
    }
  }

  it('BONNES ONDES in the big-word layout becomes BONNES / ONDES, not BONNE / S / ONDES', () => {
    const layout = layoutWords('BONNES ONDES', WORDS_LAYOUT['big-word']);
    assert.deepEqual(layout.lines, ['BONNES', 'ONDES']);
    assert.ok(layout.fontSize > 0.6);
  });

  it('short text keeps the base size on one line', () => {
    assert.deepEqual(layoutWords('HI', WORDS_LAYOUT['big-word']).lines, ['HI']);
    assert.equal(layoutWords('HI', WORDS_LAYOUT['big-word']).fontSize, 1);
    assert.deepEqual(layoutWords('GOOD VIBES', WORDS_LAYOUT.chest).lines, ['GOOD VIBES']);
  });

  it('a single very long word shrinks and stays on one line', () => {
    const layout = layoutWords('ANTICONSTITUTIONNELLEMENT', WORDS_LAYOUT['big-word']);
    assert.deepEqual(layout.lines, ['ANTICONSTITUTIONNELLEMENT']);
    assert.ok(layout.fontSize < 0.5);
  });

  it('balances wrapped lines', () => {
    const layout = layoutWords('HAPPY BIRTHDAY TO YOU', WORDS_LAYOUT['big-word']);
    assert.ok(layout.lines.length >= 2);
    const widths = layout.lines.map(textWidthEm);
    assert.ok(Math.max(...widths) / Math.min(...widths) < 2.2, layout.lines.join(' | '));
  });

  it('the subtitle stays on one line and shrinks when too wide', () => {
    assert.equal(layoutSubtitle('short', 3.05, 0.4).fontSize, 0.4);
    const long = layoutSubtitle('a very long second line of words here', 3.05, 0.4);
    assert.ok(long.fontSize < 0.4);
    assert.ok(textWidthEm(long.text) * long.fontSize <= 3.05 + 1e-6);
  });
});

describe('print SVG uses the same lines', () => {
  const decode = (s: string) => s.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&apos;', "'");
  for (const template of TEMPLATES) {
    for (const input of ['BONNES ONDES', 'JOYEUX ANNIVERSAIRE MON CHER AMI', 'ANTICONSTITUTIONNELLEMENT', 'ÉCOLE À PARIS', 'A & B <3']) {
      it(template + ': ' + input, () => {
        const svg = templateSvg({ template, text: input, subtitle: 'second line here', ink: '#D4A017' });
        const texts = [...svg.matchAll(/<text [^>]*font-weight="700"[^>]*>([^<]*)<\/text>/g)].map((m) => decode(m[1]));
        const base = template === 'chest' ? 120 : template === 'two-line' ? 220 : 280;
        const layout = layoutWords(input, { ...WORDS_LAYOUT[template], baseSize: base, maxWidth: WORDS_LAYOUT[template].maxWidth * base });
        assert.deepEqual(texts, layout.lines);
        const sizes = [...svg.matchAll(/font-size="([\d.]+)" font-weight="700"/g)].map((m) => Number(m[1]));
        for (const size of sizes) assert.ok(Math.abs(size - layout.fontSize) < 0.06);
        assert.ok(svg.includes('fill="#D4A017"'));
      });
    }
  }

  it('escapes XML in the words', () => {
    const svg = templateSvg({ template: 'big-word', text: '<hi &>', ink: '#111111' });
    assert.ok(svg.includes('&lt;hi') && svg.includes('&amp;&gt;'));
    assert.ok(!svg.includes('<hi'));
  });
});
