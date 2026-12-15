# ResumeIQ Pro

AI-powered ATS resume analyzer built with Next.js, Tailwind CSS, Supabase, and Groq. Upload a PDF resume (and an optional job description) to get an ATS compatibility score, overall grade, skills & keyword gap analysis, actionable suggestions, and a downloadable PDF report.

## Features

- **PDF Resume Parsing & ATS Scoring:** Extracts text from uploaded PDFs using `pdf-parse` and evaluates contact details, standard ATS sections, action verbs, quantified achievements, and skill/keyword depth.
- **AI + Local Fallback Analysis:** Uses Groq (`llama-3.3-70b-versatile`) when configured and automatically falls back to deterministic local resume scoring if the AI provider is unavailable.
- **Job Description Matching:** Compares your resume against an optional job description to calculate a Job Match Score and highlight missing keywords.
- **Authentication & Resume History:** Email/password and Google OAuth authentication via Supabase, with resume analysis history and score stats on the dashboard.
- **PDF Report Export:** Export the full analysis results page as an A4 PDF report.

## Screenshots

### Authentication
![ResumeIQ Pro Login](./docs/screenshots/auth-login.jpg)

### Dashboard
![ResumeIQ Pro Dashboard](./docs/screenshots/dashboard.png)

### Analysis Results — ATS Score & Skills
![ResumeIQ Pro Analysis Results Overview](./docs/screenshots/results-overview.png)

### Analysis Results — Keywords & AI Suggestions
![ResumeIQ Pro Analysis Results Details](./docs/screenshots/results-details.jpg)

## Tech Stack

- **Framework:** Next.js 13 (App Router), React 18, TypeScript
- **Styling & UI:** Tailwind CSS, Radix UI, Framer Motion, Lucide Icons
- **Backend & Auth:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`)
- **PDF & Reporting:** `pdf-parse`, `jspdf`, `html2canvas`
- **AI Provider:** Groq Chat Completions API

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` (already ignored by `.gitignore`) and replace the placeholders with your keys:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=actual_supabase_url_here
   NEXT_PUBLIC_SUPABASE_ANON_KEY=actual_supabase_anon_key_here
   GROQ_API_KEY=actual_groq_api_key_here
   ```

3. **Run the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.
