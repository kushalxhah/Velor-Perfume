# Velor-Perfume

Full-stack MERN e-commerce web application for VELOR Perfumes, featuring a curated luxury catalog (For Her, For Him, Unisex), custom 5-Pack Box builder, Quick View product pages, Google OAuth & email authentication, cart & checkout flow, and MongoDB persistence.

## Tech Stack
### Frontend: React 18, Vite 6, Three.js, Custom CSS (client/)
### Backend: Node.js, Express 4, Mongoose 8 (server/)
### Database: MongoDB (velor_mern) with automatic fallback seed data when disconnected
### Auth: Email/Password (scrypt + HMAC-SHA256 tokens) & Google Sign-In

## Features
### Home & Catalog: #### Hero slideshow, Shop by Gender (For Her, For Him, Unisex), Signature Collection, Customer Reviews, and full color-grouped catalog (/all-products).
#### Live Navbar Search: #### Instant search popover filtering perfumes by name, scent notes, tone, or category.
### Product Quick View (/product/:id): #### Standalone editorial page with blurred perfume backdrop, Scent Notes (Opening, Heart, Dry Down), customer reviews, recommendations, and compact Search/Profile/Cart utility bar.
### Custom 5-Perfume Box (/bundle): #### Interactive 5-pack builder (₹3,999) with live 0 / 5 selection progress bar, water-glass header, and category-grouped fragrance picker.
### Authentication (/signin): #### 3D flip card between Sign In & Create Account plus live Google Sign-In.
### Cart, Checkout & Order Confirmation: #### Slide-out cart drawer with VIP coupon support (VELORVIP), saved delivery addresses, Card / UPI / COD checkout, and an animated Thank You / Order Placed confirmation screen.
### Profile & Legal: #### User profile with order history & address management (/profile), plus Privacy Policy and Terms & Conditions modal in the footer.
