const sqlite3 = require('sqlite3').verbose();

function populateInitialData() {
  const db = new sqlite3.Database('sales_analytics.db');
  
  console.log('Populating initial data...');
  
  db.serialize(() => {
    // Populate inventory from existing sales data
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

    // Create some sample alerts
    const sampleAlerts = [
      ['low_stock', 'Low Stock Alert', 'Some products are running low on inventory', 'warning'],
      ['high_sales', 'High Sales Day', 'Today has exceeded daily sales targets!', 'success'],
      ['new_customer', 'New Customer', 'Welcome new customers this week', 'info']
    ];

    sampleAlerts.forEach(alert => {
      db.run(`INSERT INTO alerts (alert_type, title, message, severity) VALUES (?, ?, ?, ?)`,
        alert, (err) => {
          if (err) console.error('Error creating alert:', err);
        });
    });

    // Create sample business goals
    const sampleGoals = [
      ['Monthly Revenue', 'revenue', 150000, 0, '2025-01-31'],
      ['Customer Acquisition', 'customers', 100, 0, '2025-12-31'],
      ['Profit Margin', 'profit_margin', 35, 30, '2025-06-30']
    ];

    sampleGoals.forEach(goal => {
      db.run(`INSERT INTO business_goals (goal_name, goal_type, target_value, current_value, target_date) 
              VALUES (?, ?, ?, ?, ?)`, goal, (err) => {
        if (err) console.error('Error creating goal:', err);
      });
    });

    setTimeout(() => {
      console.log('🎉 Initial data population completed!');
      db.close();
    }, 1000);
  });
}

populateInitialData();