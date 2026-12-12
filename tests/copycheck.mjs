import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import dictionary from 'dictionary-en-gb';
import nspell from 'nspell';

const html = await readFile(new URL('../docs/index.html', import.meta.url), 'utf8');
const source = await readFile(new URL('../docs/site.js', import.meta.url), 'utf8');
const browser = await chromium.launch();
let copy;
try {
  const page = await browser.newPage();
  await page.setContent(html.replace(/<(?:script|link)\b[^>]*>(?:<\/script>)?/g, ''));
  copy = await page.locator('h1,h2,h3,p,label,legend,button,a,figcaption,[placeholder],img[alt],meta[name="description"]').evaluateAll(elements =>
    elements.map(element => {
      const clone = element.cloneNode(true);
      clone.querySelectorAll('svg,[aria-hidden="true"]').forEach(node => node.remove());
      clone.querySelectorAll('br').forEach(node => node.replaceWith(' '));
      return (clone.placeholder || clone.alt || clone.content || clone.textContent).trim().replace(/\s+/g, ' ');
    }).filter(Boolean)
  );
} finally {
  await browser.close();
}
copy.push(...Array.from(source.matchAll(/'([^'\n]*(?:enquiry|nothing has been sent)[^'\n]*)'/gi), match => match[1]));

const spell = nspell(dictionary);
for (const name of ['Boho', 'boho', 'Lincolnshire', 'Katy', 'McCabe', 'Instagram', 'microrealism', 'Microrealism']) spell.add(name);
const words = new Set(copy.join(' ').match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g));
const unknown = [...words].filter(word => !spell.correct(word.replaceAll('’', "'")));
console.log(JSON.stringify({ textBlocks: copy.length, unknown }, null, 2));
if (unknown.length) process.exitCode = 1;
