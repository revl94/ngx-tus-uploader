# ngx-tus-uploader

An Angular library and demo project for resumable file uploads using the [tus.io](https://tus.io) protocol via [`tus-js-client`](https://github.com/tus/tus-js-client).

This repository contains:
- **`projects/ngx-tus-uploader`** — the reusable Angular library.
- **`projects/demo`** — an Angular demo app showing how to use the library.

---

## Features

- 📂 **Resumable uploads** using the tus protocol.
- ⏯ **Pause and resume** uploads without losing progress.
- 📡 Automatic retry on network issues.
- 🔒 Authentication header support.
- ⚡ Chunked uploads for better performance.

---

## Built With

- [Angular](https://angular.io/)
- [tus-js-client](https://github.com/tus/tus-js-client)
- [TypeScript](https://www.typescriptlang.org/)

---

## Installation

Install the library in your Angular project:

```sh
npm install ngx-tus-uploader tus-js-client
```

Requires Angular ^22.2.5. This workspace uses Angular and Angular CLI 22.2.5, TypeScript 6.0, and Node.js ^22.22.3, ^24.15.0, or >=26.0.0.

---

## Usage

### Import and Inject

```ts
import { Component } from '@angular/core';
import { NgxTusUploaderService, UploadProgress } from 'ngx-tus-uploader';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html'
})
export class AppComponent {
  progress: UploadProgress | null = null;

  constructor(private uploader: NgxTusUploaderService) {}

  startUpload(file: File) {
    this.uploader.startUpload(
      file,
      'https://your-tus-server/files/',
      { scheme: 'Bearer', token: 'YOUR_TOKEN' },
      { guid: 'abc123', member: 1 },
      (progress) => this.progress = progress,
      () => console.log('Upload complete!'),
      (err) => console.error(err)
    );
  }
}
```

### HTML Example

```html
<input type="file" (change)="startUpload($event.target.files[0])" />
<div *ngIf="progress">
  Uploaded: {{ progress.percentage | number: '1.0-0' }}%
</div>
```

---

## Running the Demo

Clone this repository:

```sh
git clone https://github.com/revl94/ngx-tus-uploader.git
cd ngx-tus-uploader
```

Install dependencies:

```sh
npm ci
```

Run the demo app:

```sh
ng serve demo
```

Open [http://localhost:4200](http://localhost:4200) to see the demo in action.

---

## Repository Structure

```
projects/
├── demo/                  # Demo Angular application
└── ngx-tus-uploader/      # Library source code
```

---

## Contributing

1. Fork the project.
2. Create your feature branch (`git checkout -b feature/YourFeature`).
3. Commit your changes (`git commit -m 'Add YourFeature'`).
4. Push to the branch (`git push origin feature/YourFeature`).
5. Open a Pull Request.

---

## License

This project is licensed under the MIT License.

## Development checks

```sh
npm run build
npm run build:demo
npm run test:ci
```

The test command runs both projects in Chrome Headless and requires Google Chrome. The demo retains Zone.js change detection. Enter the TUS endpoint URL and optional Bearer token in the demo connection panel. The token is kept in memory only.

## Upload component

Import `NgxTusUploaderModule`, then pass your connection settings to the component:

```html
<ngx-tus-uploader
  [endpoint]="serverUrl"
  [token]="accessToken"
  (uploadingChange)="uploading = $event">
</ngx-tus-uploader>
```

`endpoint` is a required HTTP(S) upload URL. `token` is optional and accepts either a raw token or a `Bearer …` value. The component supports a file picker, drag and drop, progress, cancellation, and retry. A unique `guid` is generated for each upload; use the service directly if your server needs custom metadata. Connection fields in the demo stay locked while uploading.

## GitHub Pages demo

The demo can be published at <https://revl94.github.io/ngx-tus-uploader/>.
GitHub Pages hosts the Angular frontend; provide your own TUS upload server.

### One-time setup

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Commit and push `.github/workflows/deploy-pages.yml`, `package.json`, this README,
   and the demo's updated home link to `master`.
4. Open **Actions → Deploy demo to GitHub Pages** and wait for the deployment.
   You can also use **Run workflow** on `master` to deploy manually.

Each push to `master` installs dependencies, runs the tests, builds the library
and demo, and publishes only `dist/demo/browser`. Deployment uses GitHub's
built-in token; no personal access token is needed.

To verify the Pages build locally:

```sh
npm run build:pages
```

This sets `<base href="/ngx-tus-uploader/">`. If the repository is renamed or a
custom domain is configured, update `build:pages` to match the new base path.
`npm start` continues to serve the local demo at the root path.

The TUS server must support HTTPS and allow CORS from `https://revl94.github.io`,
including the TUS methods and headers listed in the library README. Enter its
URL and token in the demo at runtime; neither is embedded in the deployed build.
