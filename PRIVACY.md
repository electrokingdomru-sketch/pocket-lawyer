# Privacy

Starting the application binds to loopback by default. An upload sends the selected file to this computer's Node server. Legal searches send the question and date there too. There is no persistent case database, analytics, account system or remote model call. The server logs the listening address only during normal use.

Delete a document with the bin icon in Documents. Clear the question list in Legal search. Reload to reset the entire tab including notes, drafts and settings. This is logical deletion, not secure memory erasure. Original files, browser downloads, printer jobs and copies on the clipboard remain your responsibility. Clicking a citation visits the linked third-party site. The site may receive your IP and usual connection metadata.

Do not submit real documents in issue reports. Use fictional examples. CLI output may contain the original data. Review masked output manually because many identifiers, names, addresses, images and metadata are outside the text matcher.

**Separate static public build:** `npm run build:public` puts a local-only, account-free browser experience into `dist-public/`. User files, pasted text, legal searches and results are never POSTed to the host. A short-lived same-origin Web Worker handles UTF-8/OOXML reading and the built-in legal corpus. Page CSP blocks outbound connections. The service worker allows only named static assets into its app-shell cache; the host and a user's browser still see normal site-load metadata. No Telegram SDK, authentication data, analytics or remote model is used. Do not send files to a Telegram bot chat; open the app itself.
