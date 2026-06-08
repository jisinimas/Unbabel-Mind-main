# English Atlas Frontend

This is the Next.js frontend for English Atlas, a personalized English exam learning workspace for CET-4, CET-6, postgraduate English, IELTS, and TOEFL.

## Key Pages

- `/`: product entry, exam track switcher, agent architecture preview, and resource type preview.
- `/dashboard`: protected learning studio with six-dimensional profile, multi-agent generation, learning path, and generated resource cards.
- `/profile`: natural-language profile builder, six dimension sliders, account summary, and AI token configuration.
- `/login` and `/signup`: account access pages aligned with the English Atlas product.

The legacy `/reading`, `/listening`, `/writing`, and `/speaking` routes still exist as reusable practice modules from the original template. They should be rebranded or selectively integrated before a final competition submission.

Global UI helpers live in `src/components/AppShellControls.tsx`. They provide the floating back/home controls and the Chinese/English interface switcher across all routes.

## Stack

- Next.js 15.3.5
- React 19
- TypeScript 5
- Tailwind CSS 4
- lucide-react

## Build

```bash
npm run build
```

## Data Model

The English Atlas learning model lives in:

```text
src/types/learning.ts
src/data/englishLearning.ts
src/utils/learningProfile.ts
```

The profile is stored in `localStorage` for the current MVP. Backend persistence can be added later by saving the same `LearningProfile` shape against the authenticated user.
