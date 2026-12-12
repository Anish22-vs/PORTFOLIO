# Portfolio maintenance

- Read README.md and inspect the current changes before editing. Preserve the existing design, font files, color tokens, responsive layout, animations, accessible controls, and case-study URLs unless the owner requests a change.
- Edit content/portfolio.json for summary, education, skills, projects, research, internships, achievements, and contact information. Keep existing content and URLs outside the requested change.
- Edit content/certifications.html for credential updates. Use issuer verification URLs and source images approved for public display. Keep the Claude Academy and MathWorks cards unless the owner asks to remove them.
- Maintain the résumé PDF and corresponding LaTeX in resume/. Put only the approved public PDF at resume/anish-kuchipudi.pdf. Check the rendered document before replacing it. Avoid committing unused drafts or other people’s files.
- Use node scripts/build.mjs and serve dist/ locally to verify changes. Check any edited section on desktop and mobile, and test internal routes, outbound links, and the PDF as applicable.
- Keep generated dist/, LaTeX intermediates, provider state, tokens and secrets out of Git. The build publishes assets, rendered pages and the approved PDF only.
- Verify you are operating on Anish22-vs/PORTFOLIO and the existing anish-kuchipudi-portfolio Vercel project. Use GitHub’s Vercel integration for production pushes to main. Use a branch for review when requested. Check that the production deployment corresponds to the intended commit.
- Report any links, authentication steps, or deployment checks you could not verify. Do not alter project domains or Git visibility without the owner’s instruction.
