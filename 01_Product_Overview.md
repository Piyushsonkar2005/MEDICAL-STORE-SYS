# medical store managent system website

## Product summary
# PROJECT: PROFESSIONAL MEDICAL STORE MANAGEMENT SYSTEM

Act as a Senior Full-Stack Developer, UI/UX Designer, Database Architect, and Software Engineer.

Build a complete, modern, responsive, secure, and production-ready **Medical Store Management System Website** with two separate interfaces:

1. Admin Dashboard
2. Customer Website

The system should work like a professional online pharmacy and medical inventory management platform.

Do not create just a static UI or demo. Develop a fully functional application with frontend, backend, database, authentication, APIs, validation, and real-time inventory updates.

---

# 1. TECHNOLOGY STACK

Use the following technologies:

Frontend:
- React.js
- HTML5
- CSS3
- JavaScript
- Bootstrap or Tailwind CSS
- React Router
- Axios
- React Icons

Backend:
- Node.js
- Express.js
- REST API
- JWT Authentication
- bcrypt.js
- Role-Based Access Control

Database:
- MongoDB
- Mongoose

Additional Tools:
- Cloudinary for medicine images
- Razorpay for Indian online payments
- Nodemailer for email notifications
- PDF generation for invoices
- Git and GitHub for version control

---

# 2. USER ROLES

Create two different roles:

A. ADMIN
B. CUSTOMER

Admin must have complete control over store operations.

Customers must be able to browse medicines, add products to their cart, place orders, make payments, and track orders.

---

# 3. ADMIN PANEL – COMPLETE FEATURES

Create a secure Admin Login and Dashboard.

## A. Dashboard Overview

Display:
- Total Revenue
- Total Orders
- Total Customers
- Total Medicines
- Low Stock Medicines
- Out-of-Stock Medicines
- Expired Medicines
- Pending Orders
- Completed Orders
- Recent Orders
- Monthly Sales Analytics
- Revenue Charts
- Best-Selling Medicines

## B. Medicine Management

Admin can:
- Add new medicines.
- Edit medicine details.
- Delete medicines.
- View all medicines.
- Upload medicine images.
- Manage medicine categories.
- Set medicine prices.
- Set discount prices.
- Manage stock quantities.
- Set minimum stock levels.
- Manage medicine descriptions.

Each medicine should contain:
- Medicine Name
- Generic Name
- Brand Name
- Medicine Category
- Product Image
- Manufacturer
- Batch Number
- Manufacturing Date
- Expiry Date
- MRP
- Selling Price
- Discount
- Available Stock
- Prescription Required (Yes/No)
- Medicine Description

## C. Inventory Management

Implement:
- Automatic stock updates after successful orders.
- Low-stock alerts.
- Out-of-stock notifications.
- Expiry date tracking.
- Expired medicine warnings.
- Batch-wise stock management.
- Stock-in and stock-out records.
- Supplier-wise purchase records.
- Inventory reports.

Never allow expired medicines to be sold.

## D. Order Management

Admin can:
- View all orders.
- View order details.
- Accept or reject orders.
- Update order status.
- Process refunds where applicable.
- Cancel orders.
- Generate invoices.
- View payment details.

Order statuses:
- Pending
- Confirmed
- Processing
- Shipped
- Out for Delivery
- Delivered
- Cancelled
- Refunded

## E. Customer Management

Admin can:
- View registered customers.
- View customer profiles.
- View customer order history.
- View customer contact information.
- Block or unblock customer accounts.
- Manage customer complaints.

## F. Category Management

Admin can:
- Add categories.
- Edit categories.
- Delete categories.
- Upload category images.

Suggested categories:
- Tablets
- Capsules
- Syrups
- Injections
- Vitamins & Supplements
- First Aid
- Personal Care
- Baby Care
- Medical Equipment
- Healthcare Products

## G. Supplier Management

Admin can:
- Add suppliers.
- Update supplier details.
- Delete suppliers.
- View supplier contact information.
- Manage medicine purchases.
- Track supplier payments.

## H. Reports and Analytics

Generate:
- Daily Sales Report
- Weekly Sales Report
- Monthly Sales Report
- Yearly Sales Report
- Inventory Report
- Expiry Report
- Purchase Report
- Customer Report
- Profit and Revenue Report

Allow reports to be downloaded as PDF or Excel.

## I. Admin Settings

Include:
- Store Name
- Store Logo
- Store Address
- Contact Number
- Email Address
- GST Details
- Delivery Charges
- Payment Settings
- Password Change
- Profile Management

---

# 4. CUSTOMER WEBSITE – COMPLETE FEATURES

Create a modern e-commerce-style medical store website.

## A. Homepage

Include:
- Professional navigation bar.
- Medical store logo.
- Search bar.
- Login and Registration.
- Shopping Cart.
- Product Categories.
- Hero banner.
- Featured Medicines.
- Best-Selling Products.
- Special Offers.
- Recently Added Products.
- Customer Reviews.
- Contact Information.
- Footer section.

## B. Customer Authentication

Implement:
- Customer Registration.
- Customer Login.
- Logout.
- Forgot Password.
- Reset Password.
- Email Verification.
- Secure Password Hashing.
- Customer Profile.

## C. Medicine Browsing

Customers can:
- View all medicines.
- Search by medicine name.
- Search by brand name.
- Filter by category.
- Filter by price.
- Sort by price.
- View product details.
- Check medicine availability.
- View product descriptions.
- View expiry-related availability information where appropriate.

## D. Shopping Cart

Implement:
- Add to Cart.
- Remove from Cart.
- Increase Quantity.
- Decrease Quantity.
- Update Cart.
- Calculate Subtotal.
- Calculate Discount.
- Calculate Delivery Charges.
- Calculate Final Amount.

Prevent customers from ordering more than available stock.

## E. Wishlist

Customers can:
- Add medicines to wishlist.
- Remove medicines from wishlist.
- View saved products.
- Move products to cart.

## F. Checkout System

Create a complete checkout process.

Collect:
- Customer Name
- Mobile Number
- Email Address
- Delivery Address
- City
- State
- PIN Code

Payment options:
- Cash on Delivery
- UPI
- Debit/Credit Card
- Online Payment Gateway (Razorpay)

Generate an order confirmation after successful order placement.

## G. Prescription Upload

Implement prescription-based ordering.

Customers can:
- Upload prescription images or PDFs.
- Attach prescriptions to orders.
- View uploaded prescriptions.
- Receive prescription approval or rejection status.

Admin must verify prescriptions before confirming prescription-required medicines.

Never automatically approve prescriptions using AI or bypass pharmacist verification.

## H. Order Tracking

Customers can:
- View order history.
- View order details.
- Track current order status.
- Download invoices.
- Cancel eligible orders.
- View payment status.

## I. Customer Profile

Include:
- Personal Information
- Update Profile
- Change Password
- Saved Addresses
- Order History
- Wishlist
- Uploaded Prescriptions

## J. Reviews and Ratings

Customers can:
- Rate purchased products.
- Write product reviews.
- View other customer reviews.

Only verified purchasers can submit product reviews.

---

# 5. UI/UX DESIGN REQUIREMENTS

Design a premium, professional healthcare e-commerce interface.

Design Theme:
- Primary Color: Medical Blue (#0877C9)
- Secondary Color: White (#FFFFFF)
- Accent Color: Medical Green (#16A36A)
- Background: Light Grey (#F5F8FC)

Design Requirements:
- Modern and clean interface.
- Professional medical branding.
- Responsive design.
- Mobile-friendly navigation.
- Sidebar navigation for Admin.
- Product cards with images.
- Professional tables.
- Search and filter functionality.
- Dashboard charts.
- Loading animations.
- Success and error notifications.
- Confirmation dialogs.
- Consistent typography.
- Accessible forms and buttons.

Ensure the website works on:
- Desktop
- Laptop
- Tablet
- Mobile

---

# 6. DATABASE DESIGN

Create proper MongoDB collections with relationships and validation.

Required collections:

1. Users
2. Medicines
3. Categories
4. Orders
5. OrderItems
6. Cart
7. Wishlist
8. Prescriptions
9. Suppliers
10. Purchases
11. InventoryTransactions
12. Payments
13. Reviews
14. Notifications
15. Addresses

Include:
- Proper MongoDB schemas.
- Required field validation.
- Unique email and phone constraints where appropriate.
- Timestamps.
- ObjectId references.
- Indexing for search.
- Secure data handling.

Use batch-level inventory records so medicine stock and expiry can be tracked accurately.

---

# 7. BACKEND API REQUIREMENTS

Create REST APIs for:

Authentication:
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- POST /api/auth/forgot-password
- POST /api/auth/reset-password

Medicines:
- GET /api/medicines
- GET /api/medicines/:id
- POST /api/medicines
- PUT /api/medicines/:id
- DELETE /api/medicines/:id

Categories:
- GET /api/categories
- POST /api/categories
- PUT /api/categories/:id
- DELETE /api/categories/:id

Orders:
- GET /api/orders
- POST /api/orders
- GET /api/orders/:id
- PUT /api/orders/:id/status
- PUT /api/orders/:id/cancel

Customers:
- GET /api/customers
- GET /api/customers/:id
- PUT /api/customers/:id

Cart:
- GET /api/cart
- POST /api/cart
- PUT /api/cart/:id
- DELETE /api/cart/:id

Prescriptions:
- POST /api/prescriptions
- GET /api/prescriptions
- PUT /api/prescriptions/:id/status

Create additional APIs wherever required.

Protect all admin APIs using JWT authentication and role-based authorization.

---

# 8. SECURITY REQUIREMENTS

Implement:
- JWT-based authentication.
- bcrypt password hashing.
- Role-based authorization.
- Input validation.
- Server-side validation.
- Rate limiting.
- Secure HTTP headers.
- CORS configuration.
- File upload validation.
- Secure prescription storage.
- Environment variables.
- MongoDB injection protection.
- Secure payment verification.
- Error handling.
- Audit logs for important admin actions.

Never expose passwords, secret keys, or sensitive customer information.

---

# 9. IMPORTANT BUSINESS LOGIC

Implement the following rules:

1. Stock must decrease only after a valid order is successfully placed and confirmed according to the payment workflow.
2. Prevent overselling through atomic stock updates or transactions.
3. Expired medicines must never be available for sale.
4. Use FEFO (First Expiry, First Out) for batch allocation.
5. Prescription-required medicines must not be dispatched until the prescription is verified by an authorized pharmacist.
6. Refund or cancellation must correctly restore eligible stock.
7. Generate unique order IDs.
8. Calculate GST and invoices correctly using configurable tax rules.
9. Maintain complete inventory transaction history.
10. Validate payment gateway webhooks before marking orders as paid.

---

# 10. PROJECT STRUCTURE

Organize the project professionally.

Frontend:
- src/components
- src/pages
- src/admin
- src/customer
- src/context
- src/hooks
- src/services
- src/assets
- src/routes
- src/utils

Backend:
- config
- controllers
- middleware
- models
- routes
- services
- utils
- uploads
- server.js

Also provide:
- .env.example
- package.json
- README.md
- API documentation
- Database setup instructions

---

# 11. TESTING REQUIREMENTS

Test all major functionality:

- Admin registration or secure admin provisioning.
- Admin login.
- Customer registration.
- Customer login.
- Add, edit, and delete medicines.
- Product search.
- Add to cart.
- Checkout.
- Payment verification.
- Prescription upload and verification.
- Order management.
- Inventory updates.
- Expiry validation.
- Invoice generation.
- Responsive UI.
- Unauthorized API access.

Fix all errors before considering the project complete.

---

# 12. FINAL DELIVERABLES

I want a fully working Medical Store Management System, not just a frontend template.

Deliver:

1. Complete React.js frontend.
2. Complete Node.js and Express.js backend.
3. MongoDB database integration.
4. Admin Dashboard.
5. Customer E-commerce Website.
6. Secure Authentication.
7. Complete Inventory Management.
8. Order and Payment Management.
9. Prescription Management.
10. Reports and Analytics.
11. Responsive UI.
12. Complete source code.
13. README documentation.
14. .env.example file.
15. Step-by-step installation instructions.
16. GitHub upload instructions.
17. Deployment instructions.

---

# 13. DEVELOPMENT INSTRUCTIONS

Follow these instructions strictly:

- First, analyze the entire project requirements.
- Design the database architecture.
- Create the complete project folder structure.
- Build the backend APIs.
- Connect MongoDB.
- Build the Admin Dashboard.
- Build the Customer Website.
- Integrate frontend and backend.
- Implement all business logic.
- Test all functionalities.
- Fix errors.
- Prepare the project for deployment.

Do not skip important features.

Do not use fake buttons or non-functional pages.

Do not use hardcoded product data in production functionality.

Use realistic sample data only for development and testing.

If an external service requires API keys, create a working integration structure and explain how to configure the credentials.

Build the application module by module, maintaining clean, reusable, scalable, and maintainable code.

**FINAL GOAL: Create a secure, scalable, professional, fully functional Medical Store Management System that can be used by a real medical store owner and customers in India.**

## Target platform
Web application

## Target audience
Primary users who need a focused, dependable workflow for this product category.

## Problem statement
Define the most expensive or frustrating workflow the first release should improve.

## Success metrics
- A user can complete the primary workflow without assistance.
- The first release has measurable activation and completion events.
- The product remains understandable to maintainers after launch.

## Constraints
No additional constraints have been supplied.
