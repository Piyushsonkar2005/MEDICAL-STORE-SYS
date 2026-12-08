# MedCare REST API Documentation

Base URL: `http://localhost:5000/api`  
Authentication: Bearer JWT in `Authorization: Bearer <token>` header.

## Authentication (`/api/auth`)
- `POST /auth/register` — Register customer account (`name`, `email`, `phone`, `password`)
- `POST /auth/login` — Login customer or admin (`email`, `password`) -> returns `{ token, user }`
- `POST /auth/logout` — Protected logout & audit log
- `POST /auth/forgot-password` — Generate password reset token
- `POST /auth/reset-password` — Reset password using token
- `POST /auth/verify-email` — Verify email address token
- `GET /auth/me` — Current authenticated user profile
- `PUT /auth/profile` — Update own name/phone
- `PUT /auth/change-password` — Change own password

## Medicines (`/api/medicines`)
- `GET /medicines` — Search & filter (`search`, `category`, `minPrice`, `maxPrice`, `prescriptionRequired`, `inStock`, `featured`, `sort`, `page`, `limit`)
- `GET /medicines/:id` — Medicine details, active batches, verified reviews
- `POST /medicines` — **ADMIN**: Create medicine + initial FEFO batch (`multipart/form-data`)
- `PUT /medicines/:id` — **ADMIN**: Update medicine details & pricing
- `DELETE /medicines/:id` — **ADMIN**: Delete medicine & batches

## Categories (`/api/categories`)
- `GET /categories` — List all categories with medicine counts
- `POST /categories` — **ADMIN**: Create category (`multipart/form-data`)
- `PUT /categories/:id` — **ADMIN**: Update category
- `DELETE /categories/:id` — **ADMIN**: Delete unused category

## Cart & Wishlist (`/api/cart`, `/api/wishlist`)
- `GET /cart` — Get hydrated cart with MRP, discount, GST, delivery & payable total
- `POST /cart` — Add medicine (blocks expired/out-of-stock & overselling)
- `PUT /cart/:id` — Update item quantity
- `DELETE /cart/:id` — Remove item
- `GET /wishlist` — Get saved wishlist
- `POST /wishlist/toggle` — Toggle medicine in wishlist

## Orders & Payments (`/api/orders`, `/api/payments`)
- `GET /orders` — Customer sees own orders; **ADMIN** sees all orders
- `POST /orders` — Place order (`customerDetails`, `paymentMethod`, `prescriptionId`)
- `GET /orders/:id` — Order details, line items, FEFO batch allocations, payment status
- `GET /orders/:id/invoice` — Download GST PDF Tax Invoice
- `PUT /orders/:id/status` — **ADMIN**: Update status (enforces pharmacist Rx approval before dispatch; restores stock on cancel/refund)
- `PUT /orders/:id/cancel` — Cancel eligible order & restore stock
- `POST /payments/verify` — Verify Razorpay HMAC payment signature & deduct FEFO stock
- `POST /payments/sandbox-complete` — Complete dev sandbox payment with HMAC verification
- `POST /payments/webhook` — Razorpay webhook (`x-razorpay-signature` verified)

## Prescriptions (`/api/prescriptions`)
- `POST /prescriptions` — Upload prescription image/PDF (`multipart/form-data`, always starts `PENDING`)
- `GET /prescriptions` — Customer sees own; **ADMIN** sees all
- `PUT /prescriptions/:id/status` — **ADMIN**: Approve or Reject (`status`, `rejectionReason`)

## Inventory, Suppliers, Customers, Reports & Admin (`/api/...`)
- `GET /inventory` — **ADMIN**: Low-stock, out-of-stock, expiry alerts, batch stock, transactions
- `POST /inventory/stock-in` — **ADMIN**: Add batch stock
- `PUT /inventory/batches/:batchId/write-off` — **ADMIN**: Quarantine & write off expired batch
- `GET|POST|PUT|DELETE /suppliers` & `/suppliers/purchases` — **ADMIN**: Supplier & purchase management
- `GET /customers`, `GET /customers/:id`, `PUT /customers/:id` — **ADMIN**: Customer directory & block/unblock
- `GET /reports/:type?format=json|pdf|excel` — **ADMIN**: 9 downloadable business reports
- `GET /admin/dashboard`, `GET|PUT /admin/settings`, `GET /admin/audit-logs` — **ADMIN**
