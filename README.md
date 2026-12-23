# Print Commerce Platform

A full-stack e-commerce application for browsing, customizing, and ordering printed products.

## Customer features

- Browse print products and categories.
- Configure product options and quantity pricing.
- Create, edit, and save custom designs.
- Add products to an account-specific shopping cart.
- Place orders using Cash on Delivery.
- View order history and order status.

## Admin features

- View dashboard statistics.
- Create, edit, and deactivate products.
- Manage stock, product images, customization options, and quantity tiers.
- Manage categories and brand settings.
- Review customer accounts and saved designs.
- View orders and update order status.

## Technology

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS, Fabric.js
- **Backend:** Node.js, Express, GraphQL Yoga
- **Database:** MongoDB with Mongoose

## Project structure

```text
print-commerce-platform/
├── frontend/
├── backend/
└── README.md
```

## Local setup

### 1. Configure environment variables

Create a `backend/.env` file with the required MongoDB connection string and JWT secret. Configure the frontend API URL in `frontend/.env.local`.

Do not commit environment files or secrets to GitHub.

### 2. Start the backend

```bash
cd backend
npm install
npm run dev
```

The local GraphQL endpoint is `http://localhost:4200/graphql`.

### 3. Start the frontend

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

## Payment status

Cash on Delivery is supported. Online payment is not currently enabled in the customer checkout flow.

## Production notes

- Configure `MONGODB_URI` and `JWT_SECRET` in the backend deployment environment.
- Configure `FRONTEND_URL` with the deployed frontend origin.
- Configure `NEXT_PUBLIC_API_URL` in the frontend deployment.
- Product image uploads currently use the backend upload directory. For durable production storage on serverless hosting, configure a persistent object-storage provider before relying on uploaded images long term.
