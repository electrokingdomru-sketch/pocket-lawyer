# GitHub Pages deployment candidate — not enabled
The existing `gh-pages` branch and current Sites address remain untouched. Local workflow builds and validates only the 18 allowlisted static assets (including bundled OCR and license text). No real user documents, credentials, Node server, test fixtures or source checkout belong in the static artifact.
1. Review the branch and test report; approve merging to main separately.
2. With the owner’s approval, GitHub Pages Settings → Build and deployment → Source = GitHub Actions.
3. Configure the `github-pages` environment for protected main and required reviewers where available. Do not add a PAT or personal key.
4. Push to main without the opt-in repository variable only builds a tested artifact. Run the workflow manually on main with deploy=true after review; check all 18 HTTPS assets, CSP, a synthetic scan, Safari/iPhone/Telegram.
5. Only after verification may the owner set repository variable `POCKET_PAGES_AUTODEPLOY=true`. If unsuccessful, disable the variable and restore Deploy from branch → gh-pages → /(root); do not delete the original branch.
The workflow is pinned to checked action SHAs and Node 24.24.0; it uses least privilege. Actual CI and production deployment have not yet been run. Update the allowlist if build artifacts change.
Official references: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages ; https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site ; https://docs.github.com/en/actions/reference/security/secure-use
