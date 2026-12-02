# Publishing BodyMovement

The original project is published at https://github.com/HarperGo/BodyMovement with a live demo at https://harpergo.github.io/BodyMovement/. The steps below also apply to publishing your own copy.

## Upload with the browser

1. Sign in to your GitHub account and create a public repository named `BodyMovement` (or another available name).
2. Upload this project's files, including `docs/` and `.github/workflows/check.yml`. Do not upload the separate personal résumé materials, local backups, or `.git/`.
3. Commit to `main`.
4. Open **Settings → Pages**, select **Deploy from a branch**, choose `main` and `/ (root)`, then save.
5. Wait for deployment to finish; verify the published page, demo, PNG download and camera initialization over HTTPS.
6. Copy the actual repository and Pages links into the résumé. Do not assume the deployment URL before it exists.

## Push with Git

The project has a local `main` branch initialized. Before the first commit, configure your own author identity locally if needed:

```bash
git config user.name "YOUR_NAME"
git config user.email "YOUR_GITHUB_COMMIT_EMAIL"
git add .
git commit -m "Release BodyMovement 1.0"
```

Create the remote repository in your account, copy its actual Git URL, then:

```bash
git remote add origin ACTUAL_REPOSITORY_GIT_URL
git push -u origin main
```

This project needs no deployment secrets or build dependencies. The `Check` GitHub Actions workflow runs syntax checks and the Node test suite. Pages publishing is configured separately through the repository settings.

## Updating

After changing frontend files, bump their `?v=` version in `index.html` so visitors load the new release assets. Run `npm run check` and `npm test` before publishing. Camera correctness still needs a real camera smoke test: grant access, move both hands, pause, resume, clear, save, end, confirm the camera indicator turns off, then start again.
