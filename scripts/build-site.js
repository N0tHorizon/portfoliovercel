const fs = require('node:fs');
const path = require('node:path');
const { marked } = require('marked');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const publicEntries = ['index.html', '404.html', 'resume.md', 'legacy', 'resources'];
const resumeMarker = '{{RESUME_CONTENT}}';
const resumeViewMarker = '{{RESUME_VIEW}}';
const portfolioViewMarker = '{{PORTFOLIO_VIEW}}';

function getThemeBlock(source, selector) {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = source.match(new RegExp(`${escapedSelector}\\s*\\{([^}]*)\\}`));
  if (!match) {
    throw new Error(`Could not find the ${selector} color variables in index.html`);
  }
  return `${selector} {${match[1]}}`;
}

function getViewContent(source, fileName) {
  const openingTag = source.match(/<main\b[^>]*\bid="view"[^>]*>/);
  if (!openingTag) {
    throw new Error(`Could not find the app view in ${fileName}`);
  }

  const start = openingTag.index + openingTag[0].length;
  const end = source.indexOf('</main>', start);
  if (end < 0) {
    throw new Error(`Could not find the end of the app view in ${fileName}`);
  }

  return source.slice(start, end);
}

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

for (const entry of publicEntries) {
  fs.cpSync(path.join(root, entry), path.join(output, entry), { recursive: true });
}

const template = fs.readFileSync(path.join(root, 'resume.template.html'), 'utf8');
const resumeMarkdown = fs.readFileSync(path.join(root, 'resume.md'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

if (template.split(resumeMarker).length !== 2) {
  throw new Error('Expected exactly one resume content marker in resume.template.html');
}
if (template.split(portfolioViewMarker).length !== 2) {
  throw new Error('Expected exactly one portfolio view marker in resume.template.html');
}
if (indexHtml.split(resumeViewMarker).length !== 2) {
  throw new Error('Expected exactly one resume view marker in index.html');
}

const themeCss = [
  getThemeBlock(indexHtml, ':root'),
  getThemeBlock(indexHtml, '[data-theme="dark"]'),
  '',
].join('\n');
const portfolioStyles = indexHtml.match(/<style>([\s\S]*?)<\/style>/);
if (!portfolioStyles) {
  throw new Error('Could not find the portfolio stylesheet in index.html');
}

marked.setOptions({ breaks: true, gfm: true });
const resumeHtml = template.replace(resumeMarker, marked.parse(resumeMarkdown));
const portfolioView = getViewContent(indexHtml, 'index.html');
const resumeView = getViewContent(resumeHtml, 'resume.template.html');
const spaIndexHtml = indexHtml.replace(resumeViewMarker, resumeView);
const spaResumeHtml = resumeHtml.replace(portfolioViewMarker, portfolioView);
fs.writeFileSync(path.join(output, 'index.html'), spaIndexHtml);
fs.writeFileSync(path.join(output, 'resume.html'), spaResumeHtml);
fs.writeFileSync(path.join(output, 'theme.css'), themeCss);
fs.writeFileSync(path.join(output, 'portfolio.css'), portfolioStyles[1]);
fs.copyFileSync(
  path.join(root, 'scripts', 'portfolio-app.js'),
  path.join(output, 'portfolio-app.js')
);
