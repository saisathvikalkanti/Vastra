# Vastra — Backend API

Backend REST API for **Vastra**, an Indian e-commerce fashion and apparel platform built with **Node.js**, **Express 5**, **MongoDB**, and **Zod**.

Includes **11 complete modules** (121 endpoints) covering authentication, user management, shipping addresses, categories, products, cart, wishlist, orders, payments (VastraPay mock gateway + COD + refunds), verified-purchase reviews, and coupons.

---

## Tech Stack

- **Backend:** Node.js (ES Modules), Express 5
- **Database:** MongoDB, Mongoose 9
- **Validation:** Zod 4
- **Auth & Security:** JWT (`httpOnly` cookies), bcryptjs, SHA-256 tokens, HMAC-SHA256 payment verification
- **Uploads & Email:** Multer, Cloudinary, Brevo HTTPS API (with Nodemailer fallback)

---

## Folder Structure

```text
backend/
├── server.js
├── package.json
└── src/
    ├── config/          # env, MongoDB, Cloudinary, Nodemailer
    ├── controllers/     # 11 module controllers
    ├── helpers/         # domain helpers (auth, user, cart, wishlist, order, payment, review, coupon, query, response, cloudinary, mailer, emailTemplate)
    ├── middlewares/     # authenticate, authorize, upload, validate
    ├── models/          # 10 Mongoose schemas
    ├── routes/          # 11 Express routers
    └── validators/      # 11 standalone Zod validator files
```

---

## Quick Start

```bash
cd backend
npm install
npm run dev
```

For production:

```bash
npm start
```

### Environment Variables (`.env`)

```env
PORT=4000
NODE_ENV=development
APP_NAME=Vastra
FRONTEND_URL=http://localhost:5173

MONGO_URI=mongodb://127.0.0.1:27017/vastra

JWT_SECRET=your_jwt_secret
JWT_TOKEN_EXPIRY=15d
PAYMENT_SECRET=your_payment_hmac_secret

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=your_email@gmail.com
BREVO_API_KEY=xkeysib-your_brevo_api_key

ADMIN_EMAIL=admin@vastra.com
ADMIN_PASSWORD=your_admin_password
```

---

## API Endpoints

All responses follow a consistent JSON format:

```json
{
  "success": true,
  "message": "Action completed successfully",
  "data": {}
}
```

### 1. Auth (`/api/auth`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/register` | Public | Register account (optional `avatar`) & send verification email |
| `POST` | `/verify-email/:token` | Public | Verify email address |
| `POST` | `/resend-verification` | Public | Resend verification email |
| `POST` | `/login` | Public | Log in & set `httpOnly` JWT cookie |
| `POST` | `/forgot-password` | Public | Send password reset link |
| `POST` | `/reset-password/:token` | Public | Reset password with token |
| `GET` | `/me` | User | Get current logged-in user |
| `POST` | `/logout` | User | Log out & clear cookie |
| `PATCH` | `/change-password` | User | Change password |

### 2. User (`/api/user`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/profile` | User | Get own profile |
| `PATCH` | `/profile` | User | Update name, phone number, or gender |
| `PATCH` | `/avatar` | User | Upload or replace avatar |
| `DELETE` | `/avatar` | User | Delete avatar |
| `POST` | `/request-email-change` | User | Request new email verification |
| `POST` | `/verify-email-change/:token` | User | Verify and apply new email |
| `DELETE` | `/cancel-email-change` | User | Cancel pending email change |
| `PATCH` | `/toggle-activeness` | User | Deactivate or reactivate own account |
| `DELETE` | `/account` | User | Delete own account & cascade cleanup |
| `GET` | `/admin/stats` | Admin | Get user statistics |
| `GET` | `/admin/all` | Admin | List users (search, filters & pagination) |
| `GET` | `/admin/:userId` | Admin | Get user by ID |
| `PATCH` | `/admin/:userId/role` | Admin | Update user role (`Customer` / `Admin`) |
| `PATCH` | `/admin/:userId/toggle-suspension` | Admin | Suspend or unsuspend user |
| `PATCH` | `/admin/:userId/toggle-activeness` | Admin | Activate or deactivate user |
| `DELETE` | `/admin/:userId` | Admin | Delete customer account & cascade cleanup |

### 3. Address (`/api/address`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/` | User | Create address (first address becomes default) |
| `GET` | `/` | User | List own addresses (search, filter & pagination) |
| `GET` | `/default` | User | Get own default address |
| `GET` | `/:addressId` | User | Get address by ID |
| `PATCH` | `/:addressId` | User | Update address |
| `PATCH` | `/:addressId/set-default` | User | Set address as default |
| `DELETE` | `/:addressId` | User | Delete address (auto-promotes next default) |
| `GET` | `/admin/stats` | Admin | Get address statistics |
| `GET` | `/admin/all` | Admin | List all addresses (search, filters & pagination) |
| `GET` | `/admin/user/:userId` | Admin | List addresses of a specific user |
| `GET` | `/admin/:addressId` | Admin | Get any address by ID |
| `DELETE` | `/admin/:addressId` | Admin | Delete any address by ID |

### 4. Category (`/api/category`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/` | Public | List active categories (search, filter & pagination) |
| `GET` | `/slug/:slug` | Public | Get active category by slug + subcategories |
| `GET` | `/:categoryId` | Public | Get active category by ID + subcategories |
| `GET` | `/admin/stats` | Admin | Get category statistics |
| `GET` | `/admin/all` | Admin | List all categories (active & inactive) |
| `GET` | `/admin/:categoryId` | Admin | Get any category by ID + subcategories |
| `POST` | `/` | Admin | Create category (optional `image`, auto-slug) |
| `PATCH` | `/:categoryId` | Admin | Update category details |
| `PATCH` | `/:categoryId/image` | Admin | Upload or replace category image |
| `DELETE` | `/:categoryId/image` | Admin | Delete category image |
| `PATCH` | `/:categoryId/toggle-status` | Admin | Activate or deactivate category |
| `DELETE` | `/:categoryId` | Admin | Delete category (blocked if subcategories or products exist) |

### 5. Product (`/api/product`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/` | Public | List active products (search, category, gender, size, color, price range & pagination) |
| `GET` | `/featured` | Public | List active featured products |
| `GET` | `/slug/:slug` | Public | Get active product by slug |
| `GET` | `/:productId` | Public | Get active product by ID |
| `GET` | `/admin/stats` | Admin | Product & inventory stats (out-of-stock, low-stock, featured) |
| `GET` | `/admin/all` | Admin | List all products (active & inactive) |
| `GET` | `/admin/:productId` | Admin | Get any product by ID |
| `POST` | `/` | Admin | Create product (up to 6 `images`, auto-slug, SKU) |
| `PATCH` | `/:productId` | Admin | Update product details |
| `POST` | `/:productId/images` | Admin | Add product images (max 6 total) |
| `DELETE` | `/:productId/images/:imageId` | Admin | Delete a product image |
| `PATCH` | `/:productId/stock` | Admin | Update product stock count |
| `PATCH` | `/:productId/toggle-status` | Admin | Activate or deactivate product |
| `PATCH` | `/:productId/toggle-featured` | Admin | Mark or unmark product as featured |
| `DELETE` | `/:productId` | Admin | Delete product, Cloudinary images & references |

### 6. Cart (`/api/cart`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/` | User | Get own cart with live pricing & availability summary |
| `GET` | `/count` | User | Get navbar badge count (`totalItems`, `totalQuantity`) |
| `POST` | `/items` | User | Add item to cart (`productId`, `quantity`, `size`, `color`) |
| `PATCH` | `/items/:itemId` | User | Update item quantity, size, or color |
| `DELETE` | `/items/:itemId` | User | Remove item from cart |
| `DELETE` | `/` | User | Clear own cart |
| `GET` | `/admin/stats` | Admin | Get cart statistics |
| `GET` | `/admin/all` | Admin | List all carts with user & product details |
| `GET` | `/admin/user/:userId` | Admin | View a specific user's cart |
| `DELETE` | `/admin/user/:userId` | Admin | Clear a specific user's cart |

### 7. Wishlist (`/api/wishlist`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/` | User | Get own wishlist with live stock & pricing |
| `GET` | `/count` | User | Get wishlist item count |
| `GET` | `/check/:productId` | User | Check if a product is wishlisted |
| `POST` | `/items` | User | Add product to wishlist |
| `POST` | `/items/:productId/move-to-cart` | User | Move wishlisted item directly into cart |
| `DELETE` | `/items/:productId` | User | Remove product from wishlist |
| `DELETE` | `/` | User | Clear own wishlist |
| `GET` | `/admin/stats` | Admin | Get wishlist statistics |
| `GET` | `/admin/all` | Admin | List all wishlists |
| `GET` | `/admin/user/:userId` | Admin | View a specific user's wishlist |

### 8. Order (`/api/order`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/` | User | Place order from cart (`addressId`, `paymentMethod`, optional `couponCode` & `notes`) |
| `GET` | `/` | User | List own orders (search, status filters & pagination) |
| `GET` | `/:orderId` | User | Get own order details by ID |
| `PATCH` | `/:orderId/cancel` | User | Cancel own order (`Pending` / `Confirmed`), restore stock, refund & release coupon |
| `GET` | `/admin/stats` | Admin | Order & revenue statistics |
| `GET` | `/admin/all` | Admin | List all orders with search & filters |
| `GET` | `/admin/user/:userId` | Admin | List orders of a specific user |
| `GET` | `/admin/:orderId` | Admin | Get any order by ID with status history |
| `PATCH` | `/admin/:orderId/status` | Admin | Advance order status (`Pending` → `Confirmed` → `Packed` → `Shipped` → `Delivered` / `Cancelled`) |

### 9. Payment (`/api/payment`)

Supports both **VastraPay** (built-in mock online gateway with real HMAC-SHA256 signature verification) and **Cash on Delivery (COD)**.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/initiate` | User | Initiate Online (`UPI`/`Card`/`NetBanking`/`Wallet`) or `COD` payment |
| `POST` | `/verify` | User | Verify Online payment signature (`HMAC-SHA256`), mark `Paid` & confirm order |
| `POST` | `/fail` | User | Mark an initiated payment as `Failed` (allows retry) |
| `GET` | `/` | User | List own payment history |
| `GET` | `/:paymentId` | User | Get own payment details by ID |
| `GET` | `/admin/stats` | Admin | Payment, collection & refund statistics |
| `GET` | `/admin/all` | Admin | List all payments with search & filters |
| `PATCH` | `/admin/order/:orderId/cod-collect` | Admin | Mark a COD order's cash payment as collected (`Paid`) |
| `POST` | `/admin/:paymentId/refund` | Admin | Refund a `Paid` payment, cancel order, restore stock & release coupon |

### 10. Review (`/api/review`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/product/:productId` | Public | List approved product reviews with 1–5 star rating breakdown |
| `POST` | `/product/:productId` | User | Submit review (auto-detects verified purchase & updates product rating) |
| `GET` | `/my` | User | List own reviews |
| `PATCH` | `/:reviewId` | User | Update own review |
| `DELETE` | `/:reviewId` | User | Delete own review & recalculate product rating |
| `GET` | `/admin/stats` | Admin | Get review & platform rating statistics |
| `GET` | `/admin/all` | Admin | List all reviews (approved & hidden) |
| `GET` | `/admin/:reviewId` | Admin | Get any review by ID |
| `PATCH` | `/admin/:reviewId/toggle-approval` | Admin | Approve or hide a review |
| `DELETE` | `/admin/:reviewId` | Admin | Delete any review & recalculate product rating |

### 11. Coupon (`/api/coupon`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/available` | User | List currently active, valid coupons |
| `POST` | `/apply` | User | Preview coupon discount on cart or given `orderAmount` |
| `GET` | `/admin/stats` | Admin | Get coupon & redemption statistics |
| `GET` | `/admin/all` | Admin | List all coupons (active, inactive, expired) |
| `GET` | `/admin/:couponId` | Admin | Get coupon details & usage history by ID |
| `POST` | `/` | Admin | Create coupon (`Percentage` up to 90% or `Flat`, limits & expiry) |
| `PATCH` | `/:couponId` | Admin | Update coupon details |
| `PATCH` | `/:couponId/toggle-status` | Admin | Activate or deactivate coupon |
| `DELETE` | `/:couponId` | Admin | Delete coupon |

---

## Highlights

- **Role-based access control** (`Customer` & `Admin`) with last-admin protection
- **Strict Zod validation** across all `body`, `params`, and `query` inputs
- **Atomic stock reservation & rollbacks** during order placement, cancellation, and refunds
- **HMAC-SHA256 payment signature verification** (`crypto.timingSafeEqual`) + full COD lifecycle
- **Coupon engine** with percentage caps, minimum order thresholds, global & per-user limits, and automatic release on order cancellation
- **Verified-purchase reviews** with live product rating recalculation and 1–5 star breakdowns
- **Transactional email notifications (Brevo HTTPS API + Nodemailer fallback)** covering email verification, welcome, password reset/change, email change, account suspension, order confirmation, status updates, cancellation, and refunds
- **Clean media & data lifecycle** with Cloudinary cleanup and cascade deletion across users, addresses, carts, wishlists, products, and reviews
