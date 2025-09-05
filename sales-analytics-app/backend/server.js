const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Database setup
const db = new sqlite3.Database('sales_analytics.db');

// Initialize database tables
db.serialize(() => {
  // Users table
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('business_owner', 'employee', 'administrator')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
    if (err) {
      console.error('Error creating users table:', err);
    } else {
      console.log('Users table created successfully');
    }
  });

  // Sales table
  db.run(`CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT NOT NULL,
    product_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    total_amount REAL NOT NULL,
    sale_date DATE NOT NULL,
    employee_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES users(id)
  )`, (err) => {
    if (err) {
      console.error('Error creating sales table:', err);
    } else {
      console.log('Sales table created successfully');
    }
  });

  // Inventory table
  db.run(`CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_name TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL DEFAULT 'General',
    quantity INTEGER NOT NULL DEFAULT 0,
    unit_price REAL NOT NULL DEFAULT 0.00,
    minimum_stock INTEGER NOT NULL DEFAULT 10,
    supplier TEXT,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
    if (err) {
      console.error('Error creating inventory table:', err);
    } else {
      console.log('Inventory table created successfully');
    }
  });

  // Create default admin user
  const defaultPassword = bcrypt.hashSync('admin123', 10);
  db.run(`INSERT OR IGNORE INTO users (username, email, password, role) 
          VALUES ('admin', 'admin@company.com', ?, 'administrator')`, [defaultPassword], (err) => {
    if (err) {
      console.error('Error creating admin user:', err);
    } else {
      console.log('Admin user created successfully');
    }
  });

  // Add initial inventory data
  const initialInventory = [
    ['Office Chair', 'Furniture', 25, 199.99, 5, 'Office Solutions', 'Ergonomic office chair'],
    ['Desk Lamp', 'Furniture', 75, 36.99, 15, 'Lighting Co', 'LED desk lamp with adjustable brightness'],
    ['Coffee Mug', 'Accessories', 200, 10.49, 50, 'Office Supplies Inc', 'Ceramic coffee mug'],
    ['Notebook', 'Stationery', 150, 7.29, 30, 'Paper Co', 'A4 lined notebook'],
    ['Pen Set', 'Stationery', 80, 12.99, 20, 'Writing Tools Ltd', 'Set of 5 ballpoint pens'],
    ['Keyboard', 'Electronics', 60, 64.99, 15, 'TechSupply Corp', 'Mechanical keyboard']
  ];

  initialInventory.forEach(item => {
    db.run(`INSERT OR IGNORE INTO inventory (product_name, category, quantity, unit_price, minimum_stock, supplier, description) 
            VALUES (?, ?, ?, ?, ?, ?, ?)`, item, (err) => {
      if (err && !err.message.includes('UNIQUE constraint failed')) {
        console.error('Error adding inventory item:', err);
      }
    });
  });
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Authorization middleware
const authorize = (roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    next();
  };
};

// Auth routes
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  });
});

// User management routes (Admin only)
app.post('/api/users', authenticateToken, authorize(['administrator']), (req, res) => {
  const { username, email, password, role } = req.body;
  const hashedPassword = bcrypt.hashSync(password, 10);

  db.run(
    'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
    [username, email, hashedPassword, role],
    function(err) {
      if (err) {
        return res.status(400).json({ message: 'User creation failed' });
      }
      res.status(201).json({ message: 'User created successfully', id: this.lastID });
    }
  );
});

app.get('/api/users', authenticateToken, authorize(['administrator']), (req, res) => {
  db.all('SELECT id, username, email, role, created_at FROM users', (err, users) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(users);
  });
});

// Sales routes
app.post('/api/sales', authenticateToken, authorize(['employee', 'administrator']), (req, res) => {
  const { customer_name, product_name, quantity, unit_price, sale_date } = req.body;
  const total_amount = quantity * unit_price;
  const employee_id = req.user.id;

  // First check if product exists in inventory and has sufficient stock
  db.get('SELECT * FROM inventory WHERE product_name = ?', [product_name], (err, inventoryItem) => {
    if (err) {
      return res.status(500).json({ message: 'Database error checking inventory' });
    }

    if (!inventoryItem) {
      return res.status(400).json({ message: `Product "${product_name}" not found in inventory` });
    }

    if (inventoryItem.quantity < quantity) {
      return res.status(400).json({ 
        message: `Insufficient stock for "${product_name}". Available: ${inventoryItem.quantity}, Requested: ${quantity}` 
      });
    }

    // Begin transaction to create sale and update inventory
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');

      // Insert the sale
      db.run(
        'INSERT INTO sales (customer_name, product_name, quantity, unit_price, total_amount, sale_date, employee_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [customer_name, product_name, quantity, unit_price, total_amount, sale_date, employee_id],
        function(saleErr) {
          if (saleErr) {
            db.run('ROLLBACK');
            return res.status(400).json({ message: 'Sale creation failed' });
          }

          const saleId = this.lastID;

          // Update inventory quantity
          db.run(
            'UPDATE inventory SET quantity = quantity - ?, updated_at = ? WHERE product_name = ?',
            [quantity, new Date().toISOString(), product_name],
            function(inventoryErr) {
              if (inventoryErr) {
                db.run('ROLLBACK');
                return res.status(400).json({ message: 'Failed to update inventory' });
              }

              db.run('COMMIT');
              res.status(201).json({ 
                message: 'Sale recorded successfully and inventory updated', 
                id: saleId,
                remaining_stock: inventoryItem.quantity - quantity
              });
            }
          );
        }
      );
    });
  });
});

app.get('/api/sales', authenticateToken, (req, res) => {
  let query = `SELECT s.*, u.username as employee_name 
               FROM sales s 
               LEFT JOIN users u ON s.employee_id = u.id`;
  
  // Employees can only see their own sales
  if (req.user.role === 'employee') {
    query += ' WHERE s.employee_id = ?';
    db.all(query, [req.user.id], (err, sales) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }
      res.json(sales);
    });
  } else {
    db.all(query, (err, sales) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }
      res.json(sales);
    });
  }
});

// Analytics routes (Business Owner and Administrator)
app.get('/api/analytics/summary', authenticateToken, authorize(['business_owner', 'administrator']), (req, res) => {
  const summaryQuery = `
    SELECT 
      COUNT(*) as total_sales,
      SUM(total_amount) as total_revenue,
      AVG(total_amount) as average_sale,
      COUNT(DISTINCT customer_name) as unique_customers
    FROM sales
  `;

  db.get(summaryQuery, (err, summary) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(summary);
  });
});

app.get('/api/analytics/monthly', authenticateToken, authorize(['business_owner', 'administrator']), (req, res) => {
  const monthlyQuery = `
    SELECT 
      strftime('%Y-%m', sale_date) as month,
      SUM(total_amount) as revenue,
      COUNT(*) as sales_count,
      AVG(total_amount) as avg_sale,
      SUM(total_amount * 0.3) as estimated_profit,
      SUM(total_amount * 0.7) as estimated_costs
    FROM sales
    GROUP BY strftime('%Y-%m', sale_date)
    ORDER BY month DESC
    LIMIT 24
  `;

  db.all(monthlyQuery, (err, monthlyData) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(monthlyData);
  });
});

// Enhanced analytics endpoints
app.get('/api/analytics/yearly', authenticateToken, authorize(['business_owner', 'administrator']), (req, res) => {
  const yearlyQuery = `
    SELECT 
      strftime('%Y', sale_date) as year,
      SUM(total_amount) as revenue,
      COUNT(*) as sales_count,
      AVG(total_amount) as avg_sale,
      SUM(total_amount * 0.3) as estimated_profit,
      SUM(total_amount * 0.7) as estimated_costs,
      COUNT(DISTINCT customer_name) as unique_customers
    FROM sales
    GROUP BY strftime('%Y', sale_date)
    ORDER BY year
  `;

  db.all(yearlyQuery, (err, yearlyData) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(yearlyData);
  });
});

app.get('/api/analytics/top-products', authenticateToken, authorize(['business_owner', 'administrator']), (req, res) => {
  const topProductsQuery = `
    SELECT 
      product_name,
      SUM(quantity) as total_quantity,
      SUM(total_amount) as total_revenue,
      COUNT(*) as sales_count,
      AVG(unit_price) as avg_price
    FROM sales
    GROUP BY product_name
    ORDER BY total_revenue DESC
    LIMIT 10
  `;

  db.all(topProductsQuery, (err, topProducts) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(topProducts);
  });
});

app.get('/api/analytics/top-customers', authenticateToken, authorize(['business_owner', 'administrator']), (req, res) => {
  const topCustomersQuery = `
    SELECT 
      customer_name,
      SUM(total_amount) as total_spent,
      COUNT(*) as total_orders,
      AVG(total_amount) as avg_order_value,
      MAX(sale_date) as last_purchase
    FROM sales
    GROUP BY customer_name
    ORDER BY total_spent DESC
    LIMIT 10
  `;

  db.all(topCustomersQuery, (err, topCustomers) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(topCustomers);
  });
});

app.get('/api/analytics/employee-performance', authenticateToken, authorize(['business_owner', 'administrator']), (req, res) => {
  const employeeQuery = `
    SELECT 
      u.username,
      u.email,
      COUNT(s.id) as total_sales,
      SUM(s.total_amount) as total_revenue,
      AVG(s.total_amount) as avg_sale,
      MAX(s.sale_date) as last_sale
    FROM users u
    LEFT JOIN sales s ON u.id = s.employee_id
    WHERE u.role = 'employee'
    GROUP BY u.id, u.username, u.email
    ORDER BY total_revenue DESC
  `;

  db.all(employeeQuery, (err, employeeData) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(employeeData);
  });
});

app.get('/api/analytics/profit-loss', authenticateToken, authorize(['business_owner', 'administrator']), (req, res) => {
  const profitLossQuery = `
    SELECT 
      strftime('%Y-%m', sale_date) as month,
      SUM(total_amount) as revenue,
      SUM(total_amount * 0.7) as estimated_costs,
      SUM(total_amount * 0.3) as estimated_profit,
      COUNT(*) as transactions,
      ROUND((SUM(total_amount * 0.3) / SUM(total_amount)) * 100, 2) as profit_margin_percent
    FROM sales
    GROUP BY strftime('%Y-%m', sale_date)
    ORDER BY month
  `;

  db.all(profitLossQuery, (err, profitLossData) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(profitLossData);
  });
});

// Inventory management routes
app.get('/api/inventory', authenticateToken, authorize(['administrator', 'business_owner', 'employee']), (req, res) => {
  db.all('SELECT * FROM inventory ORDER BY product_name', (err, inventory) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(inventory);
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    message: 'Server is running' 
  });
});

app.post('/api/inventory', authenticateToken, authorize(['administrator', 'business_owner', 'employee']), (req, res) => {
  const { product_name, category, quantity, unit_price, minimum_stock, supplier, description } = req.body;
  
  // Add detailed logging
  console.log('=== INVENTORY REQUEST START ===');
  console.log('Request body:', req.body);
  console.log('Parsed fields:', {
    product_name, category, quantity, unit_price, minimum_stock, supplier, description
  });
  console.log('User info:', {
    user: req.user.username,
    role: req.user.role,
    id: req.user.id
  });
  console.log('=== INVENTORY REQUEST END ===');
  
  // Validate required fields
  if (!product_name || !category) {
    console.log('Validation failed - missing required fields');
    return res.status(400).json({ 
      message: 'Product name and category are required',
      received: { product_name, category }
    });
  }
  
  // First, check if the product already exists
  db.get('SELECT id, quantity FROM inventory WHERE product_name = ?', [product_name], (err, existingProduct) => {
    if (err) {
      console.error('Database error when checking existing product:', err);
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    
    if (existingProduct) {
      // Product exists, update it by adding to existing quantity
      const newQuantity = existingProduct.quantity + (quantity || 0);
      
      db.run(
        'UPDATE inventory SET category = ?, quantity = ?, unit_price = ?, minimum_stock = ?, supplier = ?, description = ?, updated_at = ? WHERE product_name = ?',
        [category, newQuantity, unit_price || 0, minimum_stock || 10, supplier || '', description || '', new Date().toISOString(), product_name],
        function(err) {
          if (err) {
            console.error('Database error when updating inventory:', err);
            return res.status(400).json({ 
              message: 'Failed to update inventory item', 
              error: err.message 
            });
          }
          console.log(`Inventory updated: ${product_name}, added ${quantity || 0} units, new total: ${newQuantity}`);
          res.status(200).json({ 
            message: `Product "${product_name}" updated successfully. Added ${quantity || 0} units to existing stock.`,
            id: existingProduct.id,
            action: 'updated',
            previousQuantity: existingProduct.quantity,
            addedQuantity: quantity || 0,
            newQuantity: newQuantity
          });
        }
      );
    } else {
      // Product doesn't exist, create new
      db.run(
        'INSERT INTO inventory (product_name, category, quantity, unit_price, minimum_stock, supplier, description, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [product_name, category, quantity || 0, unit_price || 0, minimum_stock || 10, supplier || '', description || '', new Date().toISOString()],
        function(err) {
          if (err) {
            console.error('Database error when adding new inventory:', err);
            return res.status(400).json({ 
              message: 'Failed to add inventory item', 
              error: err.message 
            });
          }
          console.log('New inventory item created successfully with ID:', this.lastID);
          res.status(201).json({ 
            message: `New product "${product_name}" added successfully.`,
            id: this.lastID,
            action: 'created'
          });
        }
      );
    }
  });
});

app.put('/api/inventory/:id', authenticateToken, authorize(['administrator', 'business_owner', 'employee']), (req, res) => {
  const { id } = req.params;
  const { product_name, category, quantity, unit_price, minimum_stock, supplier, description } = req.body;
  
  db.run(
    'UPDATE inventory SET product_name = ?, category = ?, quantity = ?, unit_price = ?, minimum_stock = ?, supplier = ?, description = ?, updated_at = ? WHERE id = ?',
    [product_name, category, quantity, unit_price, minimum_stock, supplier, description, new Date().toISOString(), id],
    function(err) {
      if (err) {
        return res.status(400).json({ message: 'Failed to update inventory item' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: 'Inventory item not found' });
      }
      res.json({ message: 'Inventory item updated successfully' });
    }
  );
});

app.delete('/api/inventory/:id', authenticateToken, authorize(['administrator', 'business_owner', 'employee']), (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM inventory WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }
    res.json({ message: 'Inventory item deleted successfully' });
  });
});

// Low stock alerts endpoint
app.get('/api/inventory/low-stock', authenticateToken, authorize(['administrator']), (req, res) => {
  const lowStockQuery = `
    SELECT *,
           ROUND((quantity * 100.0 / minimum_stock), 1) as stock_percentage
    FROM inventory 
    WHERE quantity <= (minimum_stock * 0.25)
    ORDER BY stock_percentage ASC
  `;
  
  db.all(lowStockQuery, (err, lowStockItems) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(lowStockItems);
  });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Server running on http://127.0.0.1:${PORT}`);
}).on('error', (err) => {
  console.error('Server failed to start:', err);
});