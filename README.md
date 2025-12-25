# SURPRISEtee Marketing Website

This is the marketing website for SURPRISEtee, built with Next.js and ready for Sanity.io CMS integration.

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Run development server
```bash
npm run dev
```

### 3. Build for production
```bash
npm run build
```

## Deploy to Netlify

### Option 1: Connect to GitHub (Recommended)
1. Push this code to a GitHub repository
2. Go to [Netlify](https://app.netlify.com)
3. Click "Add new site" > "Import an existing project"
4. Connect your GitHub and select the repository
5. Build settings:
   - Build command: `npm run build`
   - Publish directory: `.next`
6. Click "Deploy"

### Option 2: Manual Deploy
1. Run `npm run build`
2. Install Netlify CLI: `npm install -g netlify-cli`
3. Run `netlify deploy --prod`

### Custom Domain (surprisetee.com)
1. In Netlify dashboard, go to Domain settings
2. Add custom domain: `surprisetee.com`
3. Your DNS is already pointed to Netlify nameservers, so it should work automatically

## Sanity CMS Integration (Optional)

To add content management:

1. Create a Sanity project at [sanity.io](https://sanity.io)
2. Get your project ID and dataset name
3. Create `.env.local`:
```
NEXT_PUBLIC_SANITY_PROJECT_ID=your-project-id
NEXT_PUBLIC_SANITY_DATASET=production
```
4. Install Sanity: `npm install @sanity/client next-sanity`

## Pages

- `/` - Home page (landing)
- `/privacy` - Privacy Policy
- `/terms` - Terms of Service

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Styling:** Tailwind CSS
- **Deployment:** Netlify
- **CMS:** Sanity.io (optional)
