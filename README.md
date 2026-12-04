# Gym website and management demo

A gym website with a 3D barbell you load and lift by scrolling, plus an owner panel and a member page.
It's a front-end demo: there is no server or database. Everything you change is saved in your own browser.

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run build
npm start        # http://localhost:3000
```

Use `npm run dev` while you're editing.

## Where things are

| Folder | What's in it |
|---|---|
| `src/app` | Pages: the website, `/admin`, `/portal` |
| `src/components/landing` | Website sections, the 3D barbell, the liquid mouse effect and the scroll effects |
| `src/components/ui` | Shared pieces, including the weight-plate button |
| `src/config/gym.ts` | Address, opening hours, classes, coaches and reviews |
| `src/lib` | Sample data, saving, formatting and Excel export |

To change the gym's details, start with `src/config/gym.ts`.

## Demo content

The coaches, reviews, prices, members and address are made up. Payments and reminders are simulated. Photos are from Unsplash.

Built with Next.js, React, Tailwind CSS, Three.js and Framer Motion.
