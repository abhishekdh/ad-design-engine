import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname, resolve } from 'node:path';

// Project inspection before any design work. Every entry says whether it was read from a file
// ("verified", with its source) or guessed from patterns ("inferred"), so an agent can tell them apart.

const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nuxt', 'out', 'coverage', '.turbo', '.cache', 'vendor', '.venv']);
const MAX_FILES = 2000, MAX_BYTES = 1_000_000;

const KNOWN = {
  framework: { next: 'Next.js', nuxt: 'Nuxt', '@sveltejs/kit': 'SvelteKit', svelte: 'Svelte', astro: 'Astro', '@remix-run/react': 'Remix', 'react-router': 'React Router', vue: 'Vue', react: 'React', '@angular/core': 'Angular', 'solid-js': 'Solid', vite: 'Vite' },
  components: { '@radix-ui/react-slot': 'Radix (shadcn/ui)', '@mui/material': 'MUI', '@chakra-ui/react': 'Chakra UI', '@mantine/core': 'Mantine', antd: 'Ant Design', 'react-aria-components': 'React Aria', '@headlessui/react': 'Headless UI', bootstrap: 'Bootstrap', '@telekom/scale-components': 'Telekom Scale', 'daisyui': 'daisyUI', '@ark-ui/react': 'Ark UI' },
  styling: { tailwindcss: 'Tailwind CSS', 'styled-components': 'styled-components', '@emotion/react': 'Emotion', sass: 'Sass', '@vanilla-extract/css': 'vanilla-extract', 'class-variance-authority': 'cva', '@pandacss/dev': 'Panda CSS' },
  motion: { motion: 'Motion', 'framer-motion': 'Motion (framer-motion)', gsap: 'GSAP', '@gsap/react': 'GSAP React', 'lottie-web': 'Lottie', '@lottiefiles/dotlottie-web': 'dotLottie', three: 'three.js', '@react-three/fiber': 'React Three Fiber', 'animejs': 'anime.js', remotion: 'Remotion', '@react-spring/web': 'react-spring', 'auto-animate': 'AutoAnimate', '@formkit/auto-animate': 'AutoAnimate' },
  tests: { '@playwright/test': 'Playwright', playwright: 'Playwright', vitest: 'Vitest', jest: 'Jest', cypress: 'Cypress', storybook: 'Storybook', '@storybook/react': 'Storybook', '@testing-library/react': 'Testing Library', 'axe-core': 'axe-core', '@axe-core/playwright': 'axe-core', 'chromatic': 'Chromatic' },
  i18n: { i18next: 'i18next', 'react-i18next': 'i18next', 'next-intl': 'next-intl', 'react-intl': 'FormatJS', 'vue-i18n': 'vue-i18n', '@lingui/core': 'Lingui' },
  icons: { 'lucide-react': 'Lucide', '@heroicons/react': 'Heroicons', '@phosphor-icons/react': 'Phosphor', 'react-icons': 'react-icons', '@tabler/icons-react': 'Tabler' },
};

function walk(root, scope) {
  const files = [];
  const visit = dir => {
    if (files.length >= MAX_FILES) return;
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (files.length >= MAX_FILES) return;
      if (e.name.startsWith('.') && e.name !== '.storybook') continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) { if (!SKIP.has(e.name)) visit(p); }
      else files.push(p);
    }
  };
  visit(scope);
  return { files, truncated: files.length >= MAX_FILES, root };
}

const read = p => { try { return statSync(p).size <= MAX_BYTES ? readFileSync(p, 'utf8') : ''; } catch { return ''; } };
const fact = (value, source, confidence = 'verified') => ({ value, source, confidence });

export function profileProject(rootArg, { scope } = {}) {
  const root = resolve(rootArg);
  const scopeDir = scope ? resolve(root, scope) : root;
  if (!existsSync(scopeDir)) throw new Error(`no such directory: ${scopeDir}`);
  const rel = p => relative(root, p) || '.';
  const out = { schema: 'ad-design-engine/project-profile@1', root, scope: rel(scopeDir), stack: {}, design: {}, conventions: {}, assets: {}, notes: [] };

  // Package manifests: the strongest evidence of what the project uses.
  const pkgPath = join(root, 'package.json');
  if (existsSync(pkgPath)) {
    let pkg = {};
    try { pkg = JSON.parse(readFileSync(pkgPath, 'utf8')); } catch { out.notes.push('package.json could not be parsed'); }
    const deps = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies, ...pkg.optionalDependencies };
    for (const [group, table] of Object.entries(KNOWN)) {
      const found = Object.entries(table).filter(([name]) => deps[name]).map(([name, label]) => ({ name: label, package: name, version: deps[name] }));
      if (found.length) out.stack[group] = fact(found, 'package.json');
    }
  } else out.notes.push('no package.json at the root; stack detected from files only');

  const { files, truncated } = walk(root, scopeDir);
  if (truncated) out.notes.push(`file scan stopped at ${MAX_FILES} files; pass --scope to narrow it`);
  const byExt = ext => files.filter(f => ext.includes(extname(f).toLowerCase()));

  for (const [file, label] of [['components.json', 'shadcn/ui config'], ['tailwind.config.js', 'Tailwind config'], ['tailwind.config.ts', 'Tailwind config'], ['DESIGN.md', 'design lock'], ['design.tokens.json', 'DTCG tokens'], ['tokens.json', 'design tokens'], ['.storybook', 'Storybook'], ['playwright.config.ts', 'Playwright config'], ['playwright.config.js', 'Playwright config']]) {
    if (existsSync(join(root, file))) (out.conventions.configFiles ??= []).push({ file, label });
  }
  if (out.conventions.configFiles) out.conventions.configFiles = fact(out.conventions.configFiles, 'file system');

  // Stylesheets: tokens, fonts, breakpoints, layers.
  const css = [...byExt(['.css', '.scss', '.sass', '.less', '.pcss'])];
  const props = new Map(), fonts = new Map(), bps = new Map();
  let layers = 0, themeBlocks = 0, oklch = 0, hex = 0, prm = 0, darkQ = 0, lightDark = 0;
  for (const f of css) {
    const t = read(f);
    for (const m of t.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+)/g)) if (!props.has(m[1])) props.set(m[1], { value: m[2].trim().slice(0, 80), source: rel(f) });
    for (const m of t.matchAll(/@font-face\s*{[^}]*font-family\s*:\s*["']?([^;"']+)/gi)) fonts.set(m[1].trim(), rel(f));
    for (const m of t.matchAll(/@media[^{]*\((?:min|max)-width\s*:\s*([\d.]+)(px|rem|em)/gi)) { const k = `${m[1]}${m[2]}`; bps.set(k, (bps.get(k) ?? 0) + 1); }
    layers += (t.match(/@layer\b/g) ?? []).length;
    themeBlocks += (t.match(/@theme\b/g) ?? []).length;
    oklch += (t.match(/oklch\(/g) ?? []).length;
    hex += (t.match(/#[0-9a-f]{3,8}\b/gi) ?? []).length;
    prm += (t.match(/prefers-reduced-motion/g) ?? []).length;
    darkQ += (t.match(/prefers-color-scheme:\s*dark/g) ?? []).length;
    lightDark += (t.match(/light-dark\(/g) ?? []).length;
  }
  const markup = byExt(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro']);
  for (const f of markup) for (const m of read(f).matchAll(/fonts\.googleapis\.com\/css2?\?family=([^"'&]+)/g)) fonts.set(decodeURIComponent(m[1]).replace(/\+/g, ' ').split(':')[0], rel(f));

  const tokenGroups = {};
  for (const [name, v] of props) {
    const isColor = /^(#[0-9a-f]{3,8}|(rgb|hsl|oklch|oklab|lab|lch|color|light-dark|color-mix)\()/i.test(v.value);
    const g = isColor || /color|bg|surface|text|fg|brand|accent|primary/.test(name) ? 'color' : /font|leading|tracking|step|text-size/.test(name) ? 'type' : /space|gap|pad|margin|s-\d|size/.test(name) ? 'space' : /radius|rounded/.test(name) ? 'radius' : /shadow|elev/.test(name) ? 'elevation' : /dur|ease|motion/.test(name) ? 'motion' : /^--z/.test(name) ? 'z-index' : 'other';
    (tokenGroups[g] ??= []).push({ name, ...v });
  }
  if (props.size) out.design.tokens = fact(Object.fromEntries(Object.entries(tokenGroups).map(([g, list]) => [g, { count: list.length, sample: list.slice(0, 12) }])), 'stylesheets');
  if (fonts.size) out.design.fonts = fact([...fonts].map(([family, source]) => ({ family, source })), '@font-face and font links');
  if (bps.size) out.design.breakpoints = fact([...bps].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([v, n]) => ({ value: v, uses: n })), '@media queries');
  out.design.colorFormat = fact(oklch > hex ? 'oklch-first' : hex ? 'hex-first' : 'unknown', `${oklch} oklch() vs ${hex} hex values`, 'inferred');
  out.design.colorScheme = fact(lightDark || darkQ ? 'light and dark' : 'light only', `${lightDark} light-dark(), ${darkQ} dark media queries`, 'inferred');
  out.conventions.css = fact({ files: css.length, layers, tailwindTheme: themeBlocks, reducedMotionQueries: prm }, 'stylesheets');
  const brand = (tokenGroups.color ?? []).find(t => /brand|primary|accent/.test(t.name));
  if (brand) out.design.brandColor = fact(brand, brand.source, 'inferred');

  // Pages and routes, for the user journeys an agent should not break.
  const routes = files.filter(f => /(^|\/)(app|pages|routes|src\/pages)\/.*(page|index|\+page)\.(tsx|jsx|ts|js|vue|svelte|astro|html)$/.test(rel(f)) || /\.html?$/.test(f) && !/node_modules/.test(f)).slice(0, 40).map(rel);
  if (routes.length) out.conventions.pages = fact(routes, 'file system');
  const locales = files.filter(f => /(^|\/)(locales?|i18n|messages|lang)\/[\w-]+\.(json|ya?ml|po)$/.test(rel(f))).slice(0, 20).map(rel);
  if (locales.length) out.conventions.locales = fact(locales, 'file system');
  const shots = files.filter(f => /\.(png|jpe?g|webp)$/i.test(f) && /screen|shot|preview|snapshot/i.test(f)).slice(0, 10).map(rel);
  if (shots.length) out.assets.screenshots = fact(shots, 'file system');
  const svgs = files.filter(f => extname(f) === '.svg').length;
  if (svgs) out.assets.svg = fact({ count: svgs }, 'file system');

  out.policy = 'Reuse, then extend, then compose, then create. Existing tokens, fonts, components and libraries listed here win over new defaults unless the user asked for a change.';
  return out;
}
