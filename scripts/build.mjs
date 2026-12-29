import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';

const source = new URL('../site/', import.meta.url);
const output = new URL('../dist/', import.meta.url);
const data = JSON.parse(await readFile(new URL('../content/portfolio.json', import.meta.url), 'utf8'));
const certificates = await readFile(new URL('../content/certifications.html', import.meta.url), 'utf8');

function escape(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function render(template, fields, content = {}) {
  return template
    .replace(/<!-- content:(\w+) -->/g, (_, key) => {
      if (!Object.hasOwn(content, key)) throw new Error('Unknown content slot: ' + key);
      return content[key].trim();
    })
    .replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (!Object.hasOwn(fields, key)) throw new Error('Unknown template field: ' + key);
      return escape(fields[key]);
    });
}

function https(value) {
  if (new URL(value).protocol !== 'https:') throw new Error('Expected an HTTPS link: ' + value);
  return value;
}

function items(values) {
  return values.map((value) => '<li>' + escape(value) + '</li>').join('');
}

function timelineEntry(entry) {
  const link = entry.link
    ? '<p><a href="' + escape(entry.link.url) + '">' + escape(entry.link.label) + '</a></p>'
    : '';
  return [
    '<article class="entry" data-scroll-reveal>',
    '  <time datetime="' + escape(entry.date) + '">' + escape(entry.period) + '</time>',
    '  <h3>' + escape(entry.title) + '</h3>',
    '  <p>' + escape(entry.description) + '</p>',
    link ? '  ' + link : '',
    '</article>'
  ].filter(Boolean).join('\n');
}

function projectCard(project) {
  const fields = { ...project, github: https(project.github), route: 'projects/' + project.slug + '.html' };
  return render(`
<article class="card" data-project-card="{{slug}}">
  <div class="card-body">
    <h4 class="project-card-title"><a class="project-title-link" href="{{route}}">{{title}}</a></h4>
    <p class="card-domain">{{label}}</p>
    <p class="card-text">{{description}}</p>
    <div class="project-evidence {{accent}}" aria-label="Project result">
      <strong>{{result}}</strong>
      <span class="result-note">{{note}}</span>
    </div>
    <ul class="tags" aria-label="Technologies"><!-- content:technologies --></ul>
    <div class="card-actions">
      <a href="{{route}}" aria-label="Read case study for {{title}}">Case study</a>
      <!-- content:live -->
      <a href="{{github}}" aria-label="GitHub repository for {{title}}">GitHub</a>
    </div>
  </div>
</article>`.trim(), fields, {
  technologies: items(project.tools),
  live: project.live ? `<a href="${escape(project.live === 'projects/cardioedge-demo.html' ? project.live : https(project.live))}" aria-label="Open {{title}} live app">Live app</a>` : ''
});
}

const projectCategories = [
  { id: 'vlsi', title: 'VLSI Design & Verification' },
  { id: 'embedded', title: 'Embedded Systems' },
  { id: 'other', title: 'Other Projects' }
];

function projectGroups(projects) {
  for (const project of projects) {
    if (!projectCategories.some(({ id }) => id === project.category)) {
      throw new Error('Invalid project category for ' + project.slug + ': ' + project.category);
    }
  }
  return projectCategories.map(({ id, title }) => {
    const group = projects.filter(project => project.category === id);
    if (!group.length) return '';
    return render(`
<section class="project-group" aria-labelledby="project-category-{{id}}">
  <h3 class="project-group-title" id="project-category-{{id}}">{{title}}</h3>
  <div class="projects">
    <!-- content:cards -->
  </div>
</section>`.trim(), { id, title }, { cards: group.map(projectCard).join('\n') });
  }).filter(Boolean).join('\n');
}

const { profile, education, research, internships, achievements, projects, toolStrip, skills } = data;
https(profile.github);
https(profile.linkedin);
const educationEntry = {
  date: education.date,
  period: education.period,
  title: education.degree,
  description: education.university + ', ' + education.campus + ' · CGPA ' + education.cgpa
};
const content = {
  tools: items(toolStrip),
  timeline: [...research, ...internships, ...achievements, educationEntry].map(timelineEntry).join('\n'),
  projects: projectGroups(projects),
  skills: skills.map(({ title, tools }) => render(
    '<article class="skills"><h3>{{title}}</h3><ul class="tags" aria-label="Technologies"><!-- content:tools --></ul></article>',
    { title },
    { tools: items(tools) }
  )).join('\n'),
  certifications: certificates
};

const cases = await readdir(new URL('projects/', source));
const slugs = new Set();
for (const project of projects) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) || slugs.has(project.slug)) {
    throw new Error('Invalid or duplicate project slug: ' + project.slug);
  }
  if (!cases.includes(project.slug + '.html')) throw new Error('Missing case study for ' + project.slug);
  slugs.add(project.slug);
}

const resume = new URL('../resume/anish-kuchipudi.pdf', import.meta.url);
if ((await readFile(resume)).subarray(0, 5).toString() !== '%PDF-') {
  throw new Error('The résumé must be a valid PDF');
}

await rm(output, { recursive: true, force: true });
await mkdir(new URL('projects/', output), { recursive: true });
await mkdir(new URL('resume/', output), { recursive: true });
await cp(new URL('assets/', source), new URL('assets/', output), { recursive: true });
await cp(resume, new URL('resume/anish-kuchipudi.pdf', output));

const homepage = await readFile(new URL('index.html', source), 'utf8');
await writeFile(new URL('index.html', output), render(homepage, { ...profile, ...education }, content));
for (const file of cases.filter((name) => name.endsWith('.html'))) {
  const project = projects.find((entry) => entry.slug + '.html' === file);
  const sourceFile = new URL('projects/' + file, source);
  if (!(await stat(sourceFile)).isFile()) continue;
  const fields = project ? { ...profile, projectGithub: https(project.github) } : profile;
  const html = render(await readFile(sourceFile, 'utf8'), fields);
  await writeFile(new URL('projects/' + file, output), html);
}
console.log('Built the static portfolio in dist/.');
