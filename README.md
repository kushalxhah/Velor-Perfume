# VELOR Perfumes

A luxury e-commerce boutique for artisanal fragrances, custom 5-pack gift boxes, and full-stack store management.

---

## Key Features

- **Boutique Storefront:** Browse *For Her*, *For Him*, and *Unisex* collections with interactive hover previews, Quick View details, and mobile swipe carousels.
- **Custom 5-Pack Box:** Mix and match any 5 fragrances into a signature velvet gift box at ₹3,999.
- **Checkout & Orders:** Interactive order summary, quantity controls, coupon support (`VELORVIP`), and multiple payment options.
- **User Authentication:** 3-step OTP email verification for account creation, Google Sign-In, and 3-step OTP password reset.
- **Admin Portal:** Dashboard analytics, demand trends, customer directory, order status management, and product catalog controls.

---

## Project Structure

```text
Velor Perfume/
├── client/          # React + Vite frontend
│   ├── public/      # Static images & bottle assets
│   └── src/         # Pages, components, styles, API client
├── server/          # Node.js + Express + MongoDB backend
│   ├── config/      # Database connection
│   ├── models/      # Mongoose schemas
│   ├── routes/      # Auth, products, orders, admin APIs
│   └── utils/       # Crypto & email OTP helpers
├── dev.mjs          # Unified local dev runner
└── package.json     # Root scripts
```

---

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   npm --prefix client install
   npm --prefix server install
   ```

2. **Configure environment**
   - Copy `server/.env.example` to `server/.env` and add your MongoDB URI, session secret, Google Client ID, and SMTP credentials.

3. **Run the app**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`
