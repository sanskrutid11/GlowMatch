# 💄 GlowMatch – AI-Based Personalized Cosmetics Recommendation and Virtual Makeup Platform

GlowMatch is an AI-based personalized cosmetics recommendation and virtual makeup platform designed to enhance the online beauty shopping experience.

The platform provides an e-commerce environment where users can explore cosmetic products, manage their shopping carts, place orders and discover beauty products. The project also aims to integrate AI-powered personalized recommendations, skin analysis and virtual makeup features.

## ✨ Features

### Customer Features
- User Registration and Login
- Secure Authentication
- Browse Cosmetic Products
- Product Categories
- Search and Filter Products
- Product Details
- Wishlist Management
- Shopping Cart
- Checkout and Test Payment
- Order Placement and Tracking
- Product Reviews and Ratings
- User Profile Management

### Admin Features
- Admin Dashboard
- Product Management
- Category Management
- Inventory Management
- Customer Management
- Order Management
- Sales Reports
- Review Management

### Planned AI Features
- AI-Based Personalized Product Recommendations
- Skin Analysis
- Personalized Beauty Suggestions
- Virtual Makeup Try-On
- AI Beauty Assistant

## 🛠️ Technologies Used

### Frontend
- React.js
- Vite
- JavaScript (JSX)
- React Router
- HTML5
- CSS3
- Fetch API

### Backend
- Node.js
- Express.js
- REST API

### Database
- MongoDB
- MongoDB Atlas / MongoDB Compass
- Mongoose

### Authentication and Security
- JWT (JSON Web Token)
- bcrypt
- dotenv

### Payment
- Razorpay Test Mode

## ⚙️ Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js and npm
- MongoDB or MongoDB Atlas account
- Git
- VS Code (recommended)

### 1. Clone the Repository

```bash
git clone https://github.com/sanskrutid11/GlowMatch.git
cd GlowMatch
```

### 2. Setup Backend

```bash
cd server
npm install
```

Create a `.env` file inside the server folder using `.env`.

Configure your environment variables:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CUSTOMER_JWT_SECRET=your_customer_jwt_secret
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

Replace the placeholder values with your own credentials.

### 3. Setup Frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `.env` file inside the client folder using `.env`.

```env
VITE_API_URL=http://localhost:5000
```

### 4. Start MongoDB

Start your local MongoDB server or configure your MongoDB Atlas connection string in the backend `.env` file.

### 5. Run the Backend

```bash
cd server
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 6. Run the Frontend

Open another terminal:

```bash
cd client
npm run dev
```

Frontend runs at the Vite URL displayed in your terminal, usually:

`http://localhost:5173`

## 🗄️ Database Configuration

GlowMatch uses MongoDB to store application data, including:

- User information
- Product details
- Categories
- Shopping cart data
- Wishlist data
- Orders
- Reviews and ratings

Sample product data can be inserted using the project's seed script, if available.

## 🔐 Security

- Password hashing using bcrypt.
- JWT-based authentication.
- Environment variables for sensitive credentials.
- Protected admin routes.
- Secure backend API configuration.

Never upload actual `.env` files, API secrets, passwords or private credentials to GitHub.

---

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.


