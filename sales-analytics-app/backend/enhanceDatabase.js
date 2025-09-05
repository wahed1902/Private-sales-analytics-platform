const sqlite3 = require('sqlite3').verbose();

// Enhance database with new tables for advanced features
function enhanceDatabase() {
  const db = new sqlite3.Database('sales_analytics.db');
  
  console.log('Enhancing database schema...');
  
  db.serialize(() => {
    // Inventory table
    db.run(`CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_name TEXT UNIQUE NOT NULL,
      category TEXT DEFAULT 'General',
      stock_quantity INTEGER DEFAULT 0,
      reorder_point INTEGER DEFAULT 10,
      unit_cost REAL DEFAULT 0,
      supplier_name TEXT,
      supplier_contact TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
      if (err) console.error('Error creating inventory table:', err);
      else console.log('✅ Inventory table created successfully');
    });

    // Stock movements tracking table
    db.run(`CREATE TABLE IF NOT EXISTS stock_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      quantity_change INTEGER NOT NULL,
      reason TEXT,
      user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES inventory(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`, (err) => {
      if (err) console.error('Error creating stock_movements table:', err);
      else console.log('✅ Stock movements table created successfully');
    });

    // Customer notes and CRM
    db.run(`CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT UNIQUE NOT NULL,
      email TEXT,
      phone TEXT,
      address TEXT,
      customer_type TEXT DEFAULT 'Regular',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
      if (err) console.error('Error creating customers table:', err);
      else console.log('✅ Customers table created successfully');
    });

    // Customer interactions
    db.run(`CREATE TABLE IF NOT EXISTS customer_interactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      interaction_type TEXT NOT NULL,
      notes TEXT,
      employee_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (employee_id) REFERENCES users(id)
    )`, (err) => {
      if (err) console.error('Error creating customer_interactions table:', err);
      else console.log('✅ Customer interactions table created successfully');
    });

    // Alerts system
    db.run(`CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      alert_type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      severity TEXT DEFAULT 'info',
      is_read BOOLEAN DEFAULT 0,
      user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`, (err) => {
      if (err) console.error('Error creating alerts table:', err);
      else console.log('✅ Alerts table created successfully');
    });

    // Settings for theme, notifications, etc.
    db.run(`CREATE TABLE IF NOT EXISTS user_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE,
      theme TEXT DEFAULT 'light',
      email_notifications BOOLEAN DEFAULT 1,
      alert_preferences TEXT DEFAULT '{}',
      dashboard_layout TEXT DEFAULT '{}',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`, (err) => {
      if (err) console.error('Error creating user_settings table:', err);
      else console.log('✅ User settings table created successfully');
    });

    // Scheduled reports
    db.run(`CREATE TABLE IF NOT EXISTS scheduled_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_name TEXT NOT NULL,
      report_type TEXT NOT NULL,
      schedule_frequency TEXT NOT NULL,
      recipients TEXT NOT NULL,
      user_id INTEGER,
      is_active BOOLEAN DEFAULT 1,
      last_sent DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`, (err) => {
      if (err) console.error('Error creating scheduled_reports table:', err);
      else console.log('✅ Scheduled reports table created successfully');
    });

    // Business goals and KPIs
    db.run(`CREATE TABLE IF NOT EXISTS business_goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      goal_name TEXT NOT NULL,
      goal_type TEXT NOT NULL,
      target_value REAL NOT NULL,
      current_value REAL DEFAULT 0,
      target_date DATE,
      user_id INTEGER,
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`, (err) => {
      if (err) console.error('Error creating business_goals table:', err);
      else console.log('✅ Business goals table created successfully');
    });

    // Add categories to existing sales table
    db.run(`ALTER TABLE sales ADD COLUMN category TEXT DEFAULT 'General'`, (err) => {
      if (err && !err.message.includes('duplicate column')) {
        console.error('Error adding category to sales:', err);
      }
    });

    // Add customer_id to link with customers table
    db.run(`ALTER TABLE sales ADD COLUMN customer_id INTEGER`, (err) => {
      if (err && !err.message.includes('duplicate column')) {
        console.error('Error adding customer_id to sales:', err);
      }
    });

    // Populate initial inventory from existing sales data
    setTimeout(() => {
      console.log('Populating initial inventory...');
      db.run(`INSERT OR IGNORE INTO inventory (product_name, category, stock_quantity, unit_cost)
              SELECT DISTINCT 
                product_name, 
                'General' as category,
                100 as stock_quantity,
                AVG(unit_price * 0.7) as unit_cost
              FROM sales 
              GROUP BY product_name`, (err) => {
        if (err) console.error('Error populating inventory:', err);
        else console.log('✅ Initial inventory populated');
      });

      // Populate customers from sales data
      db.run(`INSERT OR IGNORE INTO customers (customer_name, customer_type)
              SELECT DISTINCT customer_name, 'Regular' FROM sales`, (err) => {
        if (err) console.error('Error populating customers:', err);
        else console.log('✅ Initial customers populated');
      });
    }, 1000);

    console.log('🎉 Database enhancement completed!');
  });

  db.close();
}

// Run the enhancement
enhanceDatabase();