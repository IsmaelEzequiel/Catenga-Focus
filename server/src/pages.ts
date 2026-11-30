export const escapeHtml = (s: string): string =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

/** Copy of `branding/mark.svg` (the calango on the sun), inlined so the pages need no static files. */
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="36" height="36" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="#E9A23B"/><g transform="rotate(-35 60 60)" fill="#1E2B22"><ellipse cx="60" cy="27" rx="8" ry="10"/><ellipse cx="60" cy="51" rx="9.5" ry="17"/><path d="M54.5 64C54 84 70 94 68 114C74 94 66 82 65.5 64Z"/><path d="M53 41L41 35L39 28M67 41L79 35L81 28M53 61L41 68L39 76M67 61L79 68L81 76" fill="none" stroke="#1E2B22" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="55.5" cy="23" r="1.8" fill="#E9A23B"/><circle cx="64.5" cy="23" r="1.8" fill="#E9A23B"/></g></svg>`;
const FAVICON = `data:image/svg+xml,${encodeURIComponent(MARK)}`;

const STYLE = `
  *{box-sizing:border-box}
  body{margin:0;background:#F5EFE3;color:#1E2B22;font-family:Inter,system-ui,sans-serif;line-height:1.5}
  main{max-width:26rem;margin:0 auto;padding:2rem 1rem}
  main.wide{max-width:44rem}
  .brand{display:flex;align-items:center;gap:.6rem;font-size:1.5rem;margin:0 0 1.5rem}
  .brand svg{flex:none}
  .brand b{font-weight:700}.brand span{font-weight:400}
  .card{background:#FFFCF5;border:1px solid #E3D9C6;border-radius:14px;padding:1.5rem}
  h1{font-size:1.25rem;margin:0 0 1rem}
  label{display:block;font-size:.875rem;margin:0 0 1rem}
  input[type=text],input[type=email]{display:block;width:100%;margin-top:.25rem;padding:.6rem .75rem;font:inherit;border:1px solid #E3D9C6;border-radius:8px;background:#fff;color:inherit}
  button{font:inherit;font-weight:600;background:#E9A23B;color:#1E2B22;border:0;border-radius:8px;padding:.6rem 1.1rem;cursor:pointer}
  a{color:#1E2B22}
  .error{color:#C8553D;margin:0 0 1rem}
  .muted{color:#5B6459;font-size:.875rem}
  .card h2{font-size:1rem;margin:1.5rem 0 .5rem}
  .card ul{padding-left:1.25rem}
  .home__lead{font-size:1.125rem;margin:0 0 1rem}
  .home__actions{display:flex;flex-wrap:wrap;align-items:center;gap:.75rem 1rem;margin:1.5rem 0 0}
  .home__cta{font-weight:600;background:#E9A23B;color:#1E2B22;border-radius:8px;padding:.6rem 1.1rem;text-decoration:none}
  footer{margin-top:1rem;text-align:center}
  footer a{color:#5B6459}
`;

export function layout(title: string, content: string, wide = false, head = ""): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} · Catenga Focus</title>
<link rel="icon" href="${FAVICON}">
<style>${STYLE}</style>
${head}</head>
<body>
<main${wide ? ' class="wide"' : ""}>
<p class="brand">${MARK}<span><b>Catenga</b> Focus</span></p>
<div class="card">
${content}
</div>
<footer class="muted"><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></footer>
</main>
</body>
</html>
`;
}

export type AppParams = { appPort: number; codeChallenge: string } | null;

const hiddenAppParams = (app: AppParams): string =>
  app
    ? `<input type="hidden" name="app_port" value="${app.appPort}">
<input type="hidden" name="code_challenge" value="${escapeHtml(app.codeChallenge)}">`
    : "";

const appQuery = (app: AppParams): string =>
  app ? `?app_port=${app.appPort}&amp;code_challenge=${escapeHtml(app.codeChallenge)}` : "";

const DOWNLOAD_URL = "https://github.com/IsmaelEzequiel/Catenga-Focus/releases/latest";

/** Signed-out home: what the app is and why it exists. */
const LANDING = `<h1>Plan in your calendar. Do the work here.</h1>
<p class="home__lead">Catenga Focus is a desktop time-blocking app for macOS, Windows and Linux. Your calendar says when to work on something; Catenga Focus is where you do it and keep a record of what you did.</p>

<h2>Why it exists</h2>
<p>A calendar shows the plan, not what happened. Notes written in planning apps tend to stay tied to a single moment and are hard to find later. Catenga Focus keeps both: every time block gets a note and a timer, and every note stays yours, searchable and easy to find months later.</p>

<h2>How it works</h2>
<ul>
<li>Open the block you are working on, from your day or from your calendar.</li>
<li>Write what you did; the note saves itself as you type.</li>
<li>Run a timer, free-running or Pomodoro, and stop it when you are done.</li>
<li>Look back at any day, search all your notes, or read every note for the same block or tag.</li>
<li>Track hours, streaks and daily goals on a simple dashboard.</li>
</ul>

<h2>Your data stays yours</h2>
<p>Notes are plain markdown files in a folder on your computer, so you can open them with any editor. The app works offline and without an account. An account is optional and only adds sync between your computers, with notes encrypted before they leave your device. Connecting Google Calendar is optional too, and your calendar data never passes through our servers.</p>

<p class="home__actions"><a class="home__cta" href="${DOWNLOAD_URL}">Download the app</a> <a href="/login">Sign in</a> <a href="/register">Create an account</a></p>`;

export const homePage = (user: { name: string; email: string } | null, siteVerification: string | null = null): string =>
  layout(
    "Home",
    user
      ? `<h1>Signed in as ${escapeHtml(user.name)} (${escapeHtml(user.email)})</h1>
<form method="post" action="/logout"><button type="submit">Sign out</button></form>`
      : LANDING,
    !user,
    // Google Search Console ownership check (lets Google Cloud accept this site as the app's home page).
    siteVerification ? `<meta name="google-site-verification" content="${escapeHtml(siteVerification)}">\n` : "",
  );

export const registerPage = (
  app: AppParams,
  values: { name: string; email: string } = { name: "", email: "" },
  error?: string,
): string =>
  layout(
    "Create account",
    `<h1>Create an account</h1>
${error ? `<p class="error">${escapeHtml(error)}</p>` : ""}
<form method="post" action="/register">
${hiddenAppParams(app)}
<label>Name<input type="text" name="name" value="${escapeHtml(values.name)}" maxlength="100" required></label>
<label>Email<input type="email" name="email" value="${escapeHtml(values.email)}" maxlength="254" required></label>
<button type="submit">Create account</button>
</form>
<p class="muted">Already have one? <a href="/login${appQuery(app)}">Sign in</a></p>`,
  );

export const loginPage = (app: AppParams, email = "", error?: string): string =>
  layout(
    "Sign in",
    `<h1>Sign in</h1>
${error ? `<p class="error">${escapeHtml(error)}</p>` : ""}
<form method="post" action="/login">
${hiddenAppParams(app)}
<label>Email<input type="email" name="email" value="${escapeHtml(email)}" maxlength="254" required></label>
<button type="submit">Email me a sign-in link</button>
</form>
<p class="muted">No account yet? <a href="/register${appQuery(app)}">Create an account</a></p>`,
  );

export const checkEmailPage = (email: string, hedged: boolean): string =>
  layout(
    "Check your email",
    hedged
      ? `<h1>Check your email</h1>
<p>If an account exists for ${escapeHtml(email)}, we sent a sign-in link. It works once and expires in 15 minutes.</p>`
      : `<h1>Check your email</h1>
<p>We sent a sign-in link to ${escapeHtml(email)}. It works once and expires in 15 minutes.</p>`,
  );

export const verifyPage = (token: string): string =>
  layout(
    "Sign in",
    `<h1>Sign in to Catenga Focus</h1>
<form method="post" action="/auth/verify">
<input type="hidden" name="token" value="${escapeHtml(token)}">
<button type="submit">Sign in</button>
</form>
<p class="muted">If you opened this link from the app, open it on the computer where Catenga Focus is running.</p>`,
  );

export const expiredPage = (): string =>
  layout(
    "Link expired",
    `<h1>Link expired</h1>
<p>This link has expired or was already used.</p>
<p><a href="/login">Request a new sign-in link</a></p>`,
  );

export const errorPage = (title: string, message: string): string =>
  layout(title, `<h1>${escapeHtml(title)}</h1>\n<p>${escapeHtml(message)}</p>`);

const LEGAL_UPDATED = "November 30, 2026";

const contactLine = (email: string | null): string =>
  email
    ? `email <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`
    : "use the contact details on the page where you downloaded the app";

export const privacyPage = (contactEmail: string | null): string =>
  layout(
    "Privacy Policy",
    `<h1>Privacy Policy</h1>
<p class="muted">Last updated: ${LEGAL_UPDATED}</p>
<p>This policy explains what information Catenga Focus (“the app”, “we”) handles, why, and the choices you have. The app is built to keep your data on your own computer whenever possible.</p>

<h2>Using the app without an account</h2>
<p>The app works fully without an account. Your notes, time blocks, timer sessions, goals and settings are stored as files and a local database on your computer. We do not receive any of this data.</p>

<h2>Information we collect</h2>
<ul>
<li><b>Account details (optional).</b> If you create an account we store your name and email address, used to sign you in with an emailed link and to identify your account.</li>
<li><b>Synced data (optional).</b> If you sign in, the app syncs your notes and app data (such as projects, tags and goals) to our servers so they are available on your other computers. Notes are encrypted on your computer before upload. The encryption key is kept with your account, wrapped by a server key, so the service can provide it to your signed-in apps.</li>
<li><b>Technical data.</b> Our servers process IP addresses and request logs to operate, secure and rate-limit the service. Sign-in sessions use a strictly necessary cookie. We do not use advertising or analytics cookies.</li>
</ul>

<h2>Google user data</h2>
<p>Connecting Google Calendar is optional. When you connect it, the app asks Google for permission to read and modify your calendar data, and uses it only to:</p>
<ul>
<li>show your calendar events on the app’s timeline;</li>
<li>create, change or delete events when you ask the app to (for example, when you create a time block);</li>
<li>save small app details, such as the tags you put on a block, on the event itself.</li>
</ul>
<p>Your Google calendar data and Google sign-in tokens stay on your computer: the app talks to Google directly and never sends them to our servers. We do not sell Google user data, use it for advertising, or use it to train AI or machine-learning models, and no person reads it.</p>
<p>Catenga Focus’s use and transfer of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>
<p>You can disconnect Google Calendar in the app’s settings at any time, and revoke access from your <a href="https://myaccount.google.com/permissions">Google Account permissions</a> page.</p>

<h2>How we use information</h2>
<p>Only to provide the features you use: signing in, syncing your data, and keeping the service secure and working. We do not sell or rent personal information, and we do not use it for advertising.</p>

<h2>Sharing</h2>
<p>We share information only with service providers that help us run the service (hosting, storage and email delivery), under their own privacy and security terms; when required by law; or to protect the rights and safety of users and the service.</p>

<h2>Retention and deletion</h2>
<p>We keep account and synced data while your account exists. You can ask us to delete your account and all data stored on our servers at any time, and we will do so within 30 days. Data on your computer stays under your control: you can delete it at any time.</p>

<h2>Security</h2>
<p>Data is sent over encrypted connections, and synced notes are encrypted before they leave your computer. No method of storage or transmission is completely secure, but we work to protect your information.</p>

<h2>Children</h2>
<p>The app is not directed at children under 13, and we do not knowingly collect their personal information.</p>

<h2>Changes</h2>
<p>We may update this policy. The “last updated” date shows the latest version; significant changes will be announced in the app or on this site.</p>

<h2>Contact</h2>
<p>For questions or to request deletion of your data, ${contactLine(contactEmail)}.</p>`,
    true,
  );

export const termsPage = (contactEmail: string | null): string =>
  layout(
    "Terms of Service",
    `<h1>Terms of Service</h1>
<p class="muted">Last updated: ${LEGAL_UPDATED}</p>
<p>These terms apply to the Catenga Focus app and its online services (together, “the service”). By using the service you agree to them. If you do not agree, do not use the service.</p>

<h2>The service</h2>
<p>Catenga Focus is a time-blocking app for notes, timers and goals. An account is optional; some features, such as sync, need one. We may change, suspend or discontinue any part of the service at any time.</p>

<h2>Your account</h2>
<p>Give accurate information when you create an account and keep access to your email secure, since it is used to sign in. You are responsible for activity under your account.</p>

<h2>Your content</h2>
<p>You own the notes and other content you create. You give us only the permission needed to store, sync and transmit it to provide the service to you. Keep your own backups: the app stores your notes as files on your computer that you control.</p>

<h2>Acceptable use</h2>
<p>Do not misuse the service: no breaking the law, trying to access other users’ data, disrupting or overloading the service, or reverse-engineering it to harm it or its users.</p>

<h2>Third-party services</h2>
<p>Optional integrations, such as Google Calendar, are provided by third parties and governed by their own terms and privacy policies. How we handle data from them is described in our <a href="/privacy">Privacy Policy</a>.</p>

<h2>Termination</h2>
<p>You can stop using the service and ask us to delete your account at any time. We may suspend or close accounts that break these terms.</p>

<h2>Disclaimer</h2>
<p>The service is provided “as is” and “as available”, without warranties of any kind, express or implied, including fitness for a particular purpose and non-infringement. We do not guarantee that it will be uninterrupted or error-free, or that data will never be lost.</p>

<h2>Limitation of liability</h2>
<p>To the maximum extent permitted by law, we are not liable for any indirect, incidental, special or consequential damages, or for any loss of data, profits or revenue, arising from your use of the service.</p>

<h2>Changes</h2>
<p>We may update these terms. The “last updated” date shows the latest version; continuing to use the service after a change means you accept the new terms.</p>

<h2>Contact</h2>
<p>For questions about these terms, ${contactLine(contactEmail)}.</p>`,
    true,
  );
