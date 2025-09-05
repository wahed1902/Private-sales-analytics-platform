# Sales Analytics Platform

A web application for small businesses to analyze sales data with role-based access control.

## Features

### Three User Roles:
1. **Business Owners**: View analytics and reports to make informed decisions
2. **Employees**: Input sales and customer data into the system
3. **Administrators**: Manage platform security, scalability, and user accounts

## Technology Stack

- **Frontend**: React with TypeScript
- **Backend**: Node.js with Express.js
- **Database**: SQLite
- **Authentication**: JWT tokens
- **Security**: bcryptjs for password hashing, helmet for security headers

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the backend server:
   ```bash
   npm run dev
   ```
   
   The backend will run on `http://localhost:5000`

### Frontend Setup

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the React development server:
   ```bash
   npm start
   ```
   
   The frontend will run on `http://localhost:3000`

## Default Login Credentials

- **Administrator**: 
  - Username: `admin`
  - Password: `admin123`

## User Roles & Permissions

### Business Owner
- Access to analytics dashboard
- View sales summary metrics
- View monthly performance reports
- Cannot create sales or manage users

### Employee
- Create new sales records
- View their own sales history
- Input customer and product data
- Cannot access analytics or user management

### Administrator
- Full access to user management
- Create new users with different roles
- View all sales data across the platform
- Manage platform security and scalability

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login

### Sales Management
- `GET /api/sales` - Get sales data (filtered by role)
- `POST /api/sales` - Create new sale (Employee/Admin only)

### Analytics (Business Owner/Admin only)
- `GET /api/analytics/summary` - Get sales summary
- `GET /api/analytics/monthly` - Get monthly performance data

### User Management (Admin only)
- `GET /api/users` - Get all users
- `POST /api/users` - Create new user

## Database Schema

### Users Table
- `id` - Primary key
- `username` - Unique username
- `email` - User email
- `password` - Hashed password
- `role` - User role (business_owner, employee, administrator)
- `created_at` - Account creation timestamp

### Sales Table
- `id` - Primary key
- `customer_name` - Customer name
- `product_name` - Product name
- `quantity` - Number of items sold
- `unit_price` - Price per unit
- `total_amount` - Total sale amount
- `sale_date` - Date of sale
- `employee_id` - Foreign key to users table
- `created_at` - Record creation timestamp

## Security Features

- JWT-based authentication
- Role-based access control
- Password hashing with bcryptjs
- CORS protection
- Helmet for security headers
- Protected API endpoints

## Development

### Adding New Users
Only administrators can create new users through the admin dashboard. Each user must have:
- Unique username
- Valid email address
- Secure password
- Assigned role

### Creating Sales Records
Employees can create sales records with:
- Customer information
- Product details
- Quantity and pricing
- Sale date

### Viewing Analytics
Business owners have access to:
- Total sales count
- Total revenue
- Average sale amount
- Unique customer count
- Monthly performance trends

## File Structure

```
sales-analytics-app/
├── backend/
│   ├── server.js          # Express server with API routes
│   ├── package.json       # Backend dependencies
│   └── .env              # Environment variables
├── frontend/
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── contexts/      # React contexts (Auth)
│   │   ├── services/      # API service functions
│   │   └── App.tsx        # Main application component
│   └── package.json       # Frontend dependencies
└── README.md             # This file
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the ISC License.