// The two grammars of the VS Code extension, and two code themes in the brand's colors.
import { readFileSync } from 'node:fs';

const load = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));

// Rattle embeds AnTT inside braces, so AnTT comes first.
export const languages = [
  { ...load('./antt.tmLanguage.json'), name: 'antt' },
  { ...load('./rattle.tmLanguage.json'), name: 'rattle', aliases: ['rt'], embeddedLangs: ['antt'] },
];

function theme(name, type, c) {
  const rule = (scope, foreground, fontStyle) => ({ scope, settings: { foreground, ...(fontStyle && { fontStyle }) } });
  return {
    name,
    type,
    colors: { 'editor.background': c.bg, 'editor.foreground': c.text },
    settings: [
      { settings: { background: c.bg, foreground: c.text } },
      rule(['comment', 'punctuation.definition.comment'], c.quiet),
      rule(['keyword', 'storage'], c.keyword),
      rule(['string', 'constant.character'], c.string),
      rule(['constant.numeric', 'constant.language'], c.number),
      rule(['entity.name.type', 'support.type', 'entity.name.namespace'], c.type),
      rule(['entity.name.function'], c.text, 'bold'),
      rule(['keyword.operator', 'punctuation'], c.quiet),
      // What a function promises and demands is the part a reader looks for first.
      rule(['keyword.other.clause', 'keyword.other.prove', 'keyword.other.ghost', 'support.variable.contract'], c.contract, 'bold'),
    ],
  };
}

export const themes = {
  light: theme('rattle-light', 'light', {
    bg: '#fbf9f4', text: '#201e1c', quiet: '#625b51', keyword: '#8a3b24', string: '#6f5200',
    number: '#7a3f66', type: '#245a6b', contract: '#2d6540',
  }),
  dark: theme('rattle-dark', 'dark', {
    bg: '#292623', text: '#f4f1e9', quiet: '#b9afa0', keyword: '#e7a68f', string: '#e0c277',
    number: '#d7a8c6', type: '#97c4d2', contract: '#9ccaa3',
  }),
};

const labels = { rattle: 'Rattle', rt: 'Rattle', antt: 'AnTT' };

export const transformers = [
  {
    // Rattle and AnTT stand side by side in these pages, so each block says which it is.
    name: 'rattle:label',
    pre(node) {
      // What the compiler prints wraps; a program does not.
      // Nobody pastes it, so it has no copy button: the command above it has one.
      if (this.options.lang === 'console') {
        this.addClassToHast(node, 'output');
        node.properties.allowCopy = 'false';
      }
      const label = labels[this.options.lang];
      if (label && !node.properties.title) node.properties.title = label;
    },
  },
  {
    // The answer of the compiler, in the outputs that the pages show.
    name: 'rattle:verdict',
    line(node) {
      if (!['console', 'text', 'plaintext', 'sh'].includes(this.options.lang)) return;
      const text = node.children.map((c) => c.children?.map((t) => t.value ?? '').join('') ?? c.value ?? '').join('');
      if (/^\s*Proved\b/.test(text)) this.addClassToHast(node, 'verdict-proved');
      else if (/^error(\[\w+\])?:/.test(text)) this.addClassToHast(node, 'verdict-refused');
    },
  },
];
