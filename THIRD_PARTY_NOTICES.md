# Third-party notices

Project code is licensed under Apache-2.0. Third-party works retain their own terms. Exact archives and integrity values including development and optional platform packages are recorded in package-lock.json. No vendored binaries or model weights. Keep notices with redistributed bundles and review the relevant native platform and build-time licenses before distributing binaries.

Package and npm archive | Version | Terms and attribution
---|---|---
[@napi-rs/canvas](https://registry.npmjs.org/@napi-rs/canvas/-/canvas-1.2.1.tgz) | 1.2.1 | [MIT](docs/licenses/napi-rs-canvas.txt)
[@types/react](https://registry.npmjs.org/@types/react/-/react-19.3.4.tgz) | 19.3.4 | [MIT](docs/licenses/types-react.txt)
[csstype](https://registry.npmjs.org/csstype/-/csstype-3.2.4.tgz) | 3.2.4 | [MIT](docs/licenses/csstype.txt)
[diff](https://registry.npmjs.org/diff/-/diff-10.0.1.tgz) | 10.0.1 | [BSD-3-Clause](docs/licenses/diff.txt)
[fflate](https://registry.npmjs.org/fflate/-/fflate-0.8.4.tgz) | 0.8.4 | [MIT](docs/licenses/fflate.txt)
[lucide-react](https://registry.npmjs.org/lucide-react/-/lucide-react-1.98.0.tgz) | 1.98.0 | [ISC](docs/licenses/lucide-react.txt)
[pdfjs-dist](https://registry.npmjs.org/pdfjs-dist/-/pdfjs-dist-6.5.438.tgz) | 6.5.438 | [Apache-2.0](docs/licenses/pdfjs-dist.txt)
[react](https://registry.npmjs.org/react/-/react-19.3.1.tgz) | 19.3.1 | [MIT](docs/licenses/react.txt)
[react-dom](https://registry.npmjs.org/react-dom/-/react-dom-19.3.1.tgz) | 19.3.1 | [MIT](docs/licenses/react-dom.txt)
[saxes](https://registry.npmjs.org/saxes/-/saxes-6.0.0.tgz) | 6.0.0 | [ISC](docs/licenses/saxes.txt)
[scheduler](https://registry.npmjs.org/scheduler/-/scheduler-0.28.0.tgz) | 0.28.0 | [MIT](docs/licenses/scheduler.txt)
[xmlchars](https://registry.npmjs.org/xmlchars/-/xmlchars-2.2.0.tgz) | 2.2.0 | [MIT](docs/licenses/xmlchars.txt)

PDF.js extracts text. The canvas binding supports PDF.js and the build of the application icon. fflate writes ZIP, saxes and xmlchars read XML. The [saxes notice](https://github.com/lddubeau/saxes/blob/v6.0.0/LICENSE) comes from upstream v6.0.0. React, React DOM and scheduler render the interface. The Lucide notice includes Feather attribution. jsdiff handles line changes.

Build and test tools include TypeScript and Playwright (Apache-2.0), esbuild, Prettier and type packages (MIT). See the lockfile and notices in the installed distributions. They are not shipped here as executables. Native binaries may bundle additional software, see the platform package SBOM.

No code, model, annotations or training set imported from the legal platforms audited in [the research notes](docs/OPEN_SOURCE_AUDIT.md). Legal excerpts carry separate source metadata. No commercial editorial material is included. See [MIT](https://opensource.org/license/mit), [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) and [AGPL section 13](https://www.gnu.org/licenses/agpl-3.0.html#section13).

Public static build: @noble/hashes 2.0.1, [MIT](docs/licenses/noble-hashes.txt), used to verify unchanged legal-source checksums inside the browser worker.

OCR candidate: Tesseract.js 6.0.1 (Apache-2.0), tesseract.js-core 6.1.2 (Apache-2.0), model packages @tesseract.js-data/rus 1.0.0 and @tesseract.js-data/eng 1.0.0 (package metadata MIT; model files derived from upstream Apache-2.0 Tesseract traineddata, see https://github.com/tesseract-ocr/tessdata and https://github.com/naptha/tessdata). Distribute their license texts and bundled third-party notices in docs/licenses. Exact npm archive integrity recorded in package-lock.json. No CDN assets are used. Static files are local copies of pinned packages, loaded only when OCR is required.

Leptonica license: docs/licenses/leptonica.txt. Model packaging metadata and MIT terms: docs/licenses/tesseract-data-packaging.txt.
