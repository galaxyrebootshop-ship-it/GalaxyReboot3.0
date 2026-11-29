# Galaxy Reboot – Operations Manual

## 1. Deploying the Website / PWA

1. **Netlify Account** – Ensure you are signed into the Netlify plugin. Open the Netlify plugin panel and log in if you haven’t already.
2. **Create a Site** – In the Netlify UI click **New site from folder** and point it to the project folder:
   ```
   D:\Galaxy Reboot\Galaxy-Reboot-App
   ```
   - **Site name**: choose a unique name (e.g., `galaxy-reboot`).
   - **Publish directory**: `./` (root of the folder).
   - **Build command**: leave empty (static site) unless you add a build step later.
3. **Deploy** – Click **Deploy site**. Netlify will upload all files and give you a URL like `https://galaxy-reboot.netlify.app`.
4. **Verify** – Open the URL, test the hero inspector, simulator, and bundle builder. All interactive features should work.
5. **Custom domain (optional)** – If you have a domain (e.g., `galaxyreboot.com`), add it under **Domain settings → Add custom domain** and follow the DNS instructions.

## 2. Updating the Site

- **Manual update** – After editing any file, run the Netlify CLI command from the project folder:
  ```
  netlify deploy --dir . --prod
  ```
  (You can also click **Deploy site** again in the UI.)
- **Continuous deployment** – Push the folder to a Git repository (GitHub/GitLab) and connect the repo in Netlify **Site settings → Build & deploy → Continuous deployment**. Netlify will rebuild on every push.
- **Service‑worker version bump** – Whenever you change assets (`.css`, `.js`, images) increment the `CACHE_NAME` constant in `sw.js` (e.g., `galaxy-reboot-v4`). This forces browsers to fetch the new files.

## 3. Automating Email Query Monitoring

The Gmail plugin can poll your inbox and notify you in Antigravity.
1. **Create a schedule** – Use the `/schedule` slash command with the following parameters:
   ```
   CronExpression: "*/5 * * * *"   # every 5 minutes
   Prompt: "Check Gmail inbox (galaxy.reboot.shop@gmail.com) for new customer queries, summarize unread messages, and post a brief in this chat."
   ```
2. The scheduled task will run in the background and send you a notification whenever a new unread email arrives.
3. **Respond** – You can reply directly in the chat, and the assistant can draft a response or forward it to you.

## 4. Publishing to Mobile App Stores (optional)

Your site is a PWA, which can be distributed via the **Google Play** and **Apple App Store** using a wrapper like **Capacitor** or **Cordova**.
1. **Install Capacitor** (Node.js required):
   ```
   npm init @capacitor/app
   ```
   - Choose the existing web folder (`./`) as the web assets directory.
2. **Configure platforms**:
   ```
   npx cap add android
   npx cap add ios   # requires macOS for iOS build
   ```
3. **Build the native projects**:
   ```
   npx cap copy
   npx cap open android   # opens Android Studio
   npx cap open ios       # opens Xcode
   ```
4. **Prepare store listings** – Add app name, icon, screenshots, privacy policy, and your contact details.
5. **Publish** – Follow Google Play Console and App Store Connect guides to upload the generated APK/AAB and IPA.
   - Note: The Play Store requires a signing key; the App Store requires an Apple Developer account.

## 5. Ongoing Management Checklist

- ✅ Netlify site live & verified.
- ✅ Service‑worker version updated after each asset change.
- ✅ Email monitoring schedule active.
- ⬜ Add any new content (service catalog, pricing) → redeploy.
- ⬜ Review and respond to new customer emails.
- ⬜ (Optional) Release new mobile builds via Capacitor when you add native features.

---
*If you need any of the steps performed—e.g., creating the Netlify site, setting up the schedule, or initializing Capacitor—just let me know and I’ll run the commands for you.*