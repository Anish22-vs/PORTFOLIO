# Anish Kuchipudi’s portfolio

The live portfolio is [anish-kuchipudi-portfolio.vercel.app](https://anish-kuchipudi-portfolio.vercel.app/). It uses static HTML, CSS, a small vanilla JavaScript motion script, and a dependency-free Node.js build. The build renders editable source files into ordinary HTML in `dist/`.

## Repository structure

| Path | What to edit there |
| --- | --- |
| `content/portfolio.json` | Summary, education and CGPA, skills, projects, research, internships, achievements, and contact information |
| `content/certifications.html` | Certification cards, dates, verification links, and optional preview images |
| `site/index.html` | Homepage layout and navigation |
| `site/projects/` | Case-study pages |
| `site/assets/` | Styles, fonts, JavaScript, badges and project images |
| `resume/anish-kuchipudi.tex` | LaTeX résumé source |
| `resume/anish-kuchipudi.pdf` | Latest approved PDF |
| `scripts/build.mjs` | Static build and validation |
| `vercel.json` | Build command and public output directory |
| `AGENTS.md` | Instructions for Codex and other coding assistants |

## Edit portfolio content

Update `content/portfolio.json` through GitHub or a connected coding assistant. The homepage uses the `profile` summary and contact fields, `education.cgpa` for the education entry, and the `skills` and `toolStrip` lists for the two skills displays. Use entries with `date`, `period`, `title`, and `description` in `research`, `internships`, or `achievements`. An optional `link` has `url` and `label` fields.

To add a project, choose a unique lowercase hyphenated `slug` in `projects`, set its `category` to `vlsi`, `embedded`, or `other`, then add a matching page at `site/projects/<slug>.html`. For other projects, use the `label` to name the specific domain. Copy an existing case-study layout and keep its `{{projectGithub}}` placeholder so the repository URL is maintained once in the JSON. Update any case-study navigation when adding a new page. Project images live under `site/assets/`.

To add a certification, copy a card in `content/certifications.html` and update its title, issuer, visible date, and machine-readable `datetime`. Include a public issuer verification link. Store any approved preview under `site/assets/` and use a relative image path. Leave existing credentials in place unless asked to change them.

## Update the résumé

Edit and compile the LaTeX source with pdfLaTeX, or supply an approved replacement PDF. Review the rendered PDF for layout, public contact details, and working links before committing it. Replace `resume/anish-kuchipudi.pdf` at the same path and update the matching `.tex` file when available. The build copies only the PDF into the public site. The Download résumé button always uses the same URL, `/resume/anish-kuchipudi.pdf`.

For a local compile, run the following from the repo root on a machine with TeX Live and the packages declared in the source.

```sh
mkdir -p /tmp/anish-resume-build
pdflatex -halt-on-error -output-directory=/tmp/anish-resume-build resume/anish-kuchipudi.tex
```

After review, copy the finished PDF from that directory to `resume/anish-kuchipudi.pdf`.

## Build and preview

Use Node.js 22 or newer. There are no npm dependencies.

```sh
node scripts/build.mjs
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Open `http://127.0.0.1:3000/`. Check desktop and mobile layouts, section navigation, case-study routes, the PDF download, credential links and certificate image previews. Check reduced motion if the change touches animation.

## Deploy through GitHub and Vercel

Use the private `Anish22-vs/PORTFOLIO` repository. In the existing `anish-kuchipudi-portfolio` Vercel project, the Git connection should point to that repository and the production branch should be `main`. Set the repository root as the project root. Vercel reads the build command and output path from `vercel.json`.

After the Git connection is authorized, pushes to `main` deploy production at the existing URL. Feature branches can be previewed on Vercel if preview deployments are enabled. After pushing, confirm the commit in Vercel’s deployment details and check the public site. To revert a content change, revert its commit on `main`.

Keep credentials in the provider’s authorized settings. This static build requires no API keys or environment secrets.
