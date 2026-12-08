# Vastra — Backend API

Backend REST API for **Vastra**, an e-commerce clothing platform built with **Node.js**, **Express**, **MongoDB**, and **Zod**.

---

## Tech Stack

- **Backend:** Node.js (ES Modules), Express 5
- **Database:** MongoDB, Mongoose
- **Validation:** Zod
- **Auth & Security:** JWT (`httpOnly` cookies), bcryptjs, SHA-256 tokens
- **Uploads & Email:** Multer, Cloudinary, Nodemailer

---

## Folder Structure

```text
backend/
├── server.js
├── package.json
└── src/
    ├── config/          # env, MongoDB, Cloudinary, Nodemailer setup
    ├── controllers/     # auth, user, address, category business logic
    ├── helpers/         # jwt, password, crypto, cloudinary, mailer, pagination, string, date
    ├── middlewares/     # authenticate, authorize, upload, validate
    ├── models/          # user, address, category Mongoose schemas
    ├── routes/          # Express route definitions
    └── validators/      # Zod request validation schemas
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

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=your_email@gmail.com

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
| `DELETE` | `/account` | User | Delete own account, addresses & avatar |
| `GET` | `/admin/stats` | Admin | Get user statistics |
| `GET` | `/admin/all` | Admin | List users (search, filters & pagination) |
| `GET` | `/admin/:userId` | Admin | Get user by ID |
| `PATCH` | `/admin/:userId/role` | Admin | Update user role (`Customer` / `Admin`) |
| `PATCH` | `/admin/:userId/toggle-suspension` | Admin | Suspend or unsuspend user |
| `PATCH` | `/admin/:userId/toggle-activeness` | Admin | Activate or deactivate user |
| `DELETE` | `/admin/:userId` | Admin | Delete customer account |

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
| `DELETE` | `/:categoryId` | Admin | Delete category (blocked if subcategories exist) |

---

## Highlights

- Role-based access control (`Customer` & `Admin`) with last-admin protection
- Strict Zod validation for every route (`body`, `params`, `query`)
- Automatic Cloudinary cleanup and DB rollback on failed uploads/emails
- Hierarchical parent-child categories with circular-reference protection
- Automatic default-address management and cascade cleanup on user deletion

---

## Roadmap

- [x] Auth Module
- [x] User Module
- [x] Address Module
- [x] Category Module
- [ ] Product Module
- [ ] Cart & Wishlist Modules
- [ ] Order & Payment Modules
- [ ] Review Module
