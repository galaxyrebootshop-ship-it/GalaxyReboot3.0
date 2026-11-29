# SEO & Advertising Guide for Galaxy Reboot Site

## 1. Add / Update Meta Tags in `index.html`
1. Open `galaxy-reboot/index.html`.
2. Locate the `<head>` section.
3. Insert the following tags **after** the existing `<title>` tag (or replace placeholder values):
   ```html
   <!-- Basic SEO meta tags -->
   <meta name="description" content="Galaxy Reboot – Premium custom PC builds and repair services. Fast shipping, expert support, and sleek dark‑theme design.">
   <meta name="keywords" content="custom PC, gaming PC, computer repair, Galaxy Reboot, PC build, dark theme, premium computers">
   <meta name="author" content="Galaxy Reboot">
   <meta name="robots" content="index, follow">

   <!-- Open Graph (for Facebook, LinkedIn, etc.) -->
   <meta property="og:title" content="Galaxy Reboot – Premium Custom PCs">
   <meta property="og:description" content="Build your dream gaming or work PC with Galaxy Reboot. High‑performance components, sleek design, and reliable support.">
   <meta property="og:type" content="website">
   <meta property="og:url" content="https://galaxy-reboot.pages.dev/">
   <meta property="og:image" content="https://galaxy-reboot.pages.dev/assets/og-image.jpg">

   <!-- Twitter Card -->
   <meta name="twitter:card" content="summary_large_image">
   <meta name="twitter:title" content="Galaxy Reboot – Premium Custom PCs">
   <meta name="twitter:description" content="Custom PC builds, repair, and support with a premium dark‑theme experience.">
   <meta name="twitter:image" content="https://galaxy-reboot.pages.dev/assets/og-image.jpg">
   ```
4. **Save** the file and commit:
   ```bash
   git add galaxy-reboot/index.html
   git commit -m "Add SEO meta tags"
   git push
   ```
5. Verify the changes are live by viewing page source on the live site.

## 2. Structured Data (JSON‑LD) for Rich Results
Add the following script tag inside `<head>` (replace placeholders as needed):
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "Galaxy Reboot",
  "url": "https://galaxy-reboot.pages.dev/",
  "logo": "https://galaxy-reboot.pages.dev/assets/logo.png",
  "image": "https://galaxy-reboot.pages.dev/assets/og-image.jpg",
  "description": "Premium custom PC builds and repair services.",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "[Your Street]",
    "addressLocality": "[City]",
    "postalCode": "[ZIP]",
    "addressCountry": "[Country]"
  },
  "telephone": "[Phone Number]",
  "priceRange": "$$"
}
</script>
```
Commit and push as above.

## 3. Google Business Profile (formerly Google My Business)
1. Go to https://www.google.com/business and sign in with your Google account.
2. Click **"Add your business"**.
3. Enter **Business name** – *Galaxy Reboot*.
4. Choose the most appropriate category (e.g., *Computer Store*, *Custom PC Builder*).
5. Fill in the **address** and **service area** (if you operate online only, select *I deliver goods and services to customers*).
6. Add a **phone number** and **website URL** (`https://galaxy-reboot.pages.dev`).
7. Verify ownership:
   - **Postcard verification** (most common) – Google mails a PIN to the address.
   - If eligible, use **Phone** or **Email** verification.
8. Once verified, complete the profile:
   - Upload high‑quality photos of your builds, logo, and workspace.
   - Write a concise **business description** (use the meta description as a base).
   - Add **hours of operation** (if applicable) and **services**.
9. Enable **Posts** – you can publish updates, promotions, and new product launches directly on the profile.
10. Respond to reviews promptly to boost local SEO.

## 4. Google Ads (Search & Display) – Precise Campaign Setup
1. **Create an account** at https://ads.google.com and link it to your Google Business Profile.
2. **New Campaign** → Choose goal **"Leads"** or **"Website traffic"**.
3. **Campaign type**:
   - **Search** – target intent‑based queries.
   - **Display** – showcase visual ads on relevant sites (good for branding).
4. **Budget & Bidding**:
   - Set a daily budget (e.g., $20‑$30 to start).
   - Choose **"Maximize conversions"** or **"Target CPA"**.
5. **Targeting**:
   - **Location** – select the regions you serve (city/state or country).
   - **Languages** – usually English.
   - **Keywords** – use the same keyword list from meta tags, e.g.
     - `custom pc builder`
     - `gaming PC build`
     - `computer repair services`
     - `premium pc accessories`
   - Add **negative keywords** like “free” or “cheap” if you want premium positioning.
6. **Ad Copy** (example):
   - **Headline 1:** "Custom Gaming PCs – Fast Shipping"
   - **Headline 2:** "Premium Build, Dark‑Theme Design"
   - **Description:** "Order your dream PC from Galaxy Reboot. Expert support, sleek aesthetics, and competitive pricing. Click to build yours now!"
7. **Ad Extensions** – add **Sitelink** (e.g., *Build a PC*, *Repair Services*), **Callout** (e.g., *Free Consultation*), and **Structured Snippet** (e.g., *Components: Intel, AMD, RTX, SSD*).
8. **Launch** and monitor **CTR**, **Conversion Rate**, and **Cost‑per‑Acquisition**. Adjust bids/keywords after 1‑2 weeks based on performance.

## 5. Social Media Advertising (Facebook/Instagram & LinkedIn)
### Facebook / Instagram Ads
1. Create a **Meta Business Suite** account and connect your Facebook Page.
2. In **Ads Manager**, click **Create** → **Campaign** → Goal **Traffic** or **Conversions**.
3. Define **Audience**:
   - **Location** – same as Google Ads.
   - **Interests** – *Gaming*, *PC building*, *Tech enthusiasts*.
   - **Age** – 18‑45 (typical buyer range).
4. **Placement** – select **Manual placements** → choose **Feed**, **Stories**, **Marketplace**.
5. **Creative** – use high‑resolution images of your builds; include a clear CTA button **"Shop Now"** linking to `https://galaxy-reboot.pages.dev/`.
6. **Budget** – start with $10‑$15 per day.
7. **Pixel** – add the Facebook Pixel to your site for conversion tracking (insert the provided script before `</head>`).

### LinkedIn Ads (B2B focus)
1. Open **LinkedIn Campaign Manager**.
2. Choose **Sponsored Content** → **Traffic** objective.
3. Target **Industry** (e.g., *Computer & Network Security*, *Information Technology*), **Job Titles** (e.g., *IT Manager*, *Game Developer*), and **Location**.
4. Use a short, professional ad copy highlighting **custom business workstations**.
5. Set a modest daily budget ($10‑$20) and monitor engagement.

## 6. Ongoing SEO & Content Practices
- **Blog**: Publish weekly posts on topics like “Best GPU for 4K Gaming” or “How to Choose a Custom PC”. Include internal links to product pages.
- **Backlinks**: Reach out to tech blogs or forums for guest posts.
- **Page Speed**: Use Google PageSpeed Insights; optimise images (already using Netlify Image CDN) and enable caching.
- **Analytics**: Install Google Analytics (or GA4) and set up conversion goals (e.g., form submission, contact email click).

---
### Quick Checklist (Copy‑paste into a note)
- [ ] Add SEO meta tags & JSON‑LD to `index.html` and push.
- [ ] Verify Google Business Profile and complete the listing.
- [ ] Launch Google Search & Display campaigns with defined keywords & budget.
- [ ] Set up Facebook/Instagram ads with audience and pixel.
- [ ] (Optional) Create LinkedIn Sponsored Content for B2B leads.
- [ ] Schedule weekly blog posts and monitor SEO performance.
- [ ] Review ad performance after 2 weeks; adjust bids/keywords.

Feel free to let me know which part you’d like me to implement (e.g., inserting the meta tags) or if you need more detailed ad‑copy examples.
