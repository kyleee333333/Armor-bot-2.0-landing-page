# Firebase setup — A.R.M.O.R. BOT 2.0 landing page

## What is implemented
- Phone-number sign-in/sign-up using Firebase Authentication SMS verification and reCAPTCHA.
- Profile storage in Firestore: full name, verified phone number, barangay, municipality, SMS opt-in, and policy acknowledgment timestamps.
- Users can read and update only their own `users/{uid}` document.
- SMS opt-in is optional and separate from Terms/Privacy acknowledgment.
- No public subscriber directory is exposed to browser clients.

## Required project setup
1. Create/select the Firebase project in the Firebase Console.
2. Register a Web App and copy its web configuration into `firebase-config.js`. The values in that file are placeholders until replaced.
3. In Authentication → Sign-in method, enable **Phone**.
4. In Authentication → Settings → Authorized domains, add the exact GitHub Pages hostname used by this site (for example, `kyleee333333.github.io`). Add any custom domain too.
5. In Firestore Database, create a database and deploy the contents of `firestore.rules` as the Firestore Rules. Do not use test mode.
6. Test phone verification with Firebase's test phone numbers first. Review quotas, billing, country availability, abuse controls, and applicable consent requirements before enabling real SMS verification.
7. Enable Firebase App Check for the web app using the reCAPTCHA v3 provider. Add its public site key as `appCheckSiteKey` in `firebase-config.js`, register the deployed domain with the reCAPTCHA provider, and enforce App Check for Firestore only after validating the production site. Never commit private credentials.
8. Replace the DPO, official email, and organization placeholders in `privacy.html`. Have the responsible organization review the Privacy Policy and Terms before public use.

## HTTPS and firewall
GitHub Pages serves sites over HTTPS when **Enforce HTTPS** is enabled in repository Settings → Pages. Confirm the site redirects to HTTPS after deployment. Do not collect real personal information over an HTTP address.

GitHub Pages is static hosting and does not provide a configurable server firewall or custom response-header configuration. For a web application firewall, put the custom domain behind a provider such as Cloudflare and enable its managed WAF, rate limiting, bot protections, and HTTPS/TLS settings. If remaining on the default `github.io` domain, use Firebase Authentication, Firestore Rules, App Check, reCAPTCHA, and provider quotas as the available application-layer protections. Do not describe this as a network firewall.

## SMS delivery is a separate backend task
This site currently records each user's SMS preference; it does **not** send flood alerts. To send messages, deploy a trusted server-side Firebase Cloud Function or other backend using the Firebase Admin SDK and an SMS provider. The backend should:
- Query only users whose `smsOptIn` is true and whose barangay/municipality match the alert.
- Keep SMS-provider credentials and Firebase Admin credentials in server-side secrets, never in browser JavaScript or this repository.
- Apply rate limits, message audit logs, duplicate-alert protection, and a way to honor opt-outs promptly.
- Never expose the full subscriber list or phone numbers to unauthenticated clients.
- Send only appropriate, verified warning messages and follow applicable Philippine telecom and privacy requirements.

The browser's Firestore rules intentionally deny access to collection-wide subscriber queries. A privileged backend is required for dispatch.

## Launch checklist
- [ ] Replace Firebase config placeholders.
- [ ] Enable Phone Authentication and authorize the deployed domain.
- [ ] Deploy Firestore rules and test owner-only access.
- [ ] Configure and enforce App Check.
- [ ] Enable Enforce HTTPS in GitHub Pages.
- [ ] Configure WAF if a custom domain is used.
- [ ] Fill in official DPO/contact/organization details and obtain policy review.
- [ ] Deploy and test the SMS backend before promising SMS delivery.
