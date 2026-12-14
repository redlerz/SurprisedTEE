import type { TemplateId } from './artwork.ts';

/**
 * Line breaking and font fitting for custom words, shared by the live preview (TeeMockup, Lilita One)
 * and the print SVG (templateSvg, Arial Bold). Lines only break at spaces, never inside a word.
 * A word or line that is too wide makes the font smaller instead of breaking.
 *
 * Widths are in em and are the larger of the two fonts for each character, so a line that fits
 * here fits in both the preview and the print.
 */
const WIDTHS: Record<string, number> = {" ":0.278,"!":0.334,"\"":0.475,"#":0.833,"$":0.557,"%":0.89,"&":0.723,"'":0.301,"(":0.43,")":0.422,"*":0.557,"+":0.602,",":0.305,"-":0.525,".":0.278,"/":0.573,"0":0.639,"1":0.557,"2":0.557,"3":0.557,"4":0.598,"5":0.557,"6":0.575,"7":0.557,"8":0.57,"9":0.565,":":0.334,";":0.334,"<":0.584,"=":0.584,">":0.584,"?":0.611,"@":0.976,"A":0.723,"B":0.723,"C":0.723,"D":0.723,"E":0.667,"F":0.611,"G":0.778,"H":0.723,"I":0.429,"J":0.557,"K":0.723,"L":0.611,"M":0.907,"N":0.723,"O":0.778,"P":0.667,"Q":0.778,"R":0.723,"S":0.667,"T":0.611,"U":0.723,"V":0.667,"W":0.953,"X":0.683,"Y":0.667,"Z":0.611,"[":0.385,"\\":0.587,"]":0.385,"^":0.687,"_":0.636,"`":0.35,"a":0.557,"b":0.611,"c":0.557,"d":0.611,"e":0.557,"f":0.375,"g":0.611,"h":0.611,"i":0.278,"j":0.278,"k":0.557,"l":0.278,"m":0.89,"n":0.611,"o":0.611,"p":0.611,"q":0.611,"r":0.396,"s":0.557,"t":0.368,"u":0.611,"v":0.557,"w":0.778,"x":0.557,"y":0.557,"z":0.5,"{":0.39,"|":0.628,"}":0.39,"~":0.584,"¡":0.334,"¢":0.557,"£":0.557,"¤":0.728,"¥":0.659,"¦":0.415,"§":0.617,"¨":0.457,"©":0.737,"ª":0.506,"«":0.773,"¬":0.613,"­":0.454,"®":0.737,"°":0.4,"±":0.595,"²":0.352,"³":0.334,"´":0.357,"µ":0.577,"¶":0.78,"·":0.334,"¸":0.402,"¹":0.334,"º":0.366,"»":0.732,"¼":0.839,"½":0.848,"¾":0.868,"¿":0.611,"À":0.723,"Á":0.723,"Â":0.723,"Ã":0.723,"Ä":0.723,"Å":0.723,"Æ":1,"Ç":0.723,"È":0.667,"É":0.667,"Ê":0.667,"Ë":0.667,"Ì":0.432,"Í":0.432,"Î":0.432,"Ï":0.432,"Ð":0.723,"Ñ":0.723,"Ò":0.778,"Ó":0.778,"Ô":0.778,"Õ":0.778,"Ö":0.778,"×":0.61,"Ø":0.778,"Ù":0.723,"Ú":0.723,"Û":0.723,"Ü":0.723,"Ý":0.667,"Þ":0.667,"ß":0.672,"à":0.557,"á":0.557,"â":0.557,"ã":0.557,"ä":0.557,"å":0.557,"æ":0.89,"ç":0.557,"è":0.557,"é":0.557,"ê":0.557,"ë":0.557,"ì":0.278,"í":0.278,"î":0.278,"ï":0.278,"ð":0.611,"ñ":0.611,"ò":0.611,"ó":0.611,"ô":0.611,"õ":0.611,"ö":0.611,"÷":0.611,"ø":0.611,"ù":0.611,"ú":0.611,"û":0.611,"ü":0.611,"ý":0.557,"þ":0.628,"ÿ":0.557,"ı":0.278,"Ł":0.611,"ł":0.381,"Œ":1,"œ":0.944,"Š":0.667,"š":0.557,"Ÿ":0.667,"Ž":0.611,"ž":0.5,"ƒ":0.557,"’":0.314,"‘":0.341,"“":0.564,"”":0.53,"–":0.557,"—":1,"€":0.574};
/** Unknown characters (emoji, other scripts) are assumed wide. */
const FALLBACK_WIDTH = 1.0;
/** Safety margin: font metrics differ slightly between platforms. */
const SAFETY = 1.03;

export function textWidthEm(text: string): number {
  let sum = 0;
  for (const ch of text.normalize('NFC')) sum += WIDTHS[ch] ?? FALLBACK_WIDTH;
  return sum * SAFETY;
}

export type WordsLayoutSpec = {
  /** Width of the text area, in the same units as the font sizes. */
  maxWidth: number;
  /** Font size used when the text fits. */
  baseSize: number;
  /** Most lines allowed. */
  maxLines: number;
  /** Distance between baselines, as a multiple of the font size. */
  lineHeight: number;
};

export type WordsLayout = { fontSize: number; lines: string[]; lineHeight: number };

export const WORDS_LAYOUT: Record<TemplateId, WordsLayoutSpec> = {
  // Preview: chest width 92 of the 258 box, base font 30 on a box of 260 -> 3.09 em per line.
  'big-word': { maxWidth: 3.05, baseSize: 1, maxLines: 3, lineHeight: 1.05 },
  'two-line': { maxWidth: 3.05, baseSize: 1, maxLines: 3, lineHeight: 1.05 },
  // Chest layout uses a smaller base font (13), so more fits per line.
  chest: { maxWidth: 7.0, baseSize: 1, maxLines: 2, lineHeight: 1.1 },
};

function splitWords(text: string): string[] {
  return text.normalize('NFC').trim().split(/\s+/).filter(Boolean);
}

/** Greedy wrap at spaces. A word wider than the line gets its own line (it is never split). */
function wrap(words: string[], maxEm: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? current + ' ' + word : word;
    if (!current || textWidthEm(candidate) <= maxEm) current = candidate;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Lays the words out. Starts at baseSize and shrinks until every line fits the width and the
 * block fits maxLines. Balanced: when it wraps, it tries the narrowest width that still uses the
 * same number of lines, so lines have similar lengths.
 */
export function layoutWords(text: string, spec: WordsLayoutSpec): WordsLayout {
  const words = splitWords(text);
  if (words.length === 0) return { fontSize: spec.baseSize, lines: [], lineHeight: spec.lineHeight };
  const maxEmAt = (size: number) => spec.maxWidth / size;
  const fits = (size: number) => {
    const lines = wrap(words, maxEmAt(size));
    return lines.length <= spec.maxLines && lines.every((line) => textWidthEm(line) <= maxEmAt(size) + 1e-9);
  };
  let size = spec.baseSize;
  if (!fits(size)) {
    let lo = 0;
    let hi = spec.baseSize;
    for (let i = 0; i < 40; i += 1) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) lo = mid;
      else hi = mid;
    }
    size = lo;
  }
  let lines = wrap(words, maxEmAt(size));
  if (lines.length > 1) {
    // Balance: shrink the wrap width while the line count and fit stay the same.
    let lo = Math.max(...lines.map(textWidthEm));
    let hi = maxEmAt(size);
    for (let i = 0; i < 30; i += 1) {
      const mid = (lo + hi) / 2;
      const trial = wrap(words, mid);
      if (trial.length === lines.length && trial.every((line) => textWidthEm(line) <= mid + 1e-9)) hi = mid;
      else lo = mid;
    }
    const balanced = wrap(words, hi);
    if (balanced.length === lines.length) lines = balanced;
  }
  return { fontSize: size, lines, lineHeight: spec.lineHeight };
}

/** Second line of the two-line layout: one line, shrunk to fit. */
export function layoutSubtitle(subtitle: string, maxWidthEm: number, baseSize: number): { fontSize: number; text: string } {
  const text = subtitle.normalize('NFC').trim().replace(/\s+/g, ' ');
  const width = textWidthEm(text);
  const fontSize = width > maxWidthEm ? baseSize * (maxWidthEm / width) : baseSize;
  return { fontSize, text };
}
