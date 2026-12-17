# Contributing to Rarvon

Rarvon is open source under the [MIT License](LICENSE). Bug reports, tool suggestions, documentation fixes, and pull requests are all welcome.

## Ways to contribute

- **Report a bug:** Open an issue with what you did, what you expected, and what actually happened (browser and OS/device details help too).
- **Suggest a tool or feature:** Open an issue describing the workflow you want and the file formats involved.
- **Submit a pull request:** Fork the repository, create a branch for your change, and open a PR with a clear description of what changed and why.
- **Security issues:** See [SECURITY.md](SECURITY.md) before disclosing publicly.

## Guidelines for code changes

- **Keep processing local:** User files must be processed on the device — never upload user files or add analytics/tracking/third-party network requests.
- **Keep dependencies compatible:** Any new dependency must be compatible with the MIT License and properly credited (see [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)).
- **Run checks before opening a PR:**
  - `npm run lint`
  - `npm test`
  - `npm run build`
- **Update docs & translations when relevant:** If you add or change user-facing strings, update the Arabic dictionary (`src/lib/i18n/ar-ui.ts` / `ar-registry.ts`). If you change what Rarvon stores or loads, update `/privacy` (`src/pages/Privacy.tsx`) and `PRIVACY.md`.

For setup instructions and architecture notes, see [RUNNING.md](RUNNING.md) and [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
