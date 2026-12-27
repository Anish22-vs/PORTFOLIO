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
  const fields = { ...project, year: project.year || '', github: https(project.github), route: 'projects/' + project.slug + '.html' };
  const demo = project.live === 'projects/cardioedge-demo.html' ? project.live : project.live && https(project.live);
  return render(`
<article class="card" data-project-card="{{slug}}">
  <a class="project-cover" href="{{route}}" aria-label="View {{title}} details">
    <img src="assets/{{cover}}" alt="" loading="lazy" decoding="async">
    <!-- content:badge -->
    <span class="open-project" aria-hidden="true">↗</span>
  </a>
  <div class="card-body">
    <div class="project-meta"><span>{{label}}</span><span>{{year}}</span></div>
    <h3>{{title}}</h3>
    <p class="card-text">{{description}}</p>
    <ul class="tags" aria-label="Technologies"><!-- content:technologies --></ul>
    <div class="card-actions">
      <a class="details-link" href="{{route}}" aria-label="View {{title}} details">View details <span aria-hidden="true">→</span></a>
      <a class="source-link" href="{{github}}" aria-label="{{title}} source on GitHub"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd"><path d="M12 .3a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.3c0 .32.22.69.83.57A12 12 0 0 0 12 .3Z"/></svg>Source</a>
      <!-- content:live -->
    </div>
  </div>
</article>`.trim(), fields, {
    badge: project.featured ? '<span class="featured-mark">★ Featured</span>' : '',
    technologies: items(project.tools.slice(0, 4)),
    live: demo ? '<a href="' + escape(demo) + '" aria-label="Open {{title}} demo">Demo ↗</a>' : ''
  });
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
  projects: projects.map(projectCard).join('\n'),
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
