const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

// Sample data arrays
const customerNames = [
  'John Smith', 'Sarah Johnson', 'Michael Brown', 'Emily Davis', 'David Wilson',
  'Lisa Anderson', 'Robert Taylor', 'Jennifer Martinez', 'William Garcia', 'Mary Rodriguez',
  'James Miller', 'Patricia Hernandez', 'Christopher Lopez', 'Linda Gonzalez', 'Daniel Lee',
  'Barbara Walker', 'Matthew Hall', 'Elizabeth Allen', 'Anthony Young', 'Susan King',
  'Joshua Wright', 'Jessica Torres', 'Andrew Nguyen', 'Ashley Thompson', 'Kenneth White',
  'Amanda Martin', 'Ryan Jackson', 'Stephanie Lewis', 'Nicholas Clark', 'Melissa Robinson',
  'Jacob Scott', 'Nicole Adams', 'Gary Green', 'Kimberly Baker', 'Eric Hill',
  'Amy Mitchell', 'Jonathan Perez', 'Angela Roberts', 'Stephen Turner', 'Brenda Phillips',
  'Larry Campbell', 'Emma Parker', 'Justin Evans', 'Olivia Edwards', 'Scott Collins',
  'Megan Stewart', 'Brandon Sanchez', 'Rachel Morris', 'Benjamin Rogers', 'Hannah Reed'
];

const productNames = [
  'Wireless Bluetooth Headphones', 'Smartphone Case', 'Laptop Stand', 'USB-C Cable',
  'Portable Charger', 'Bluetooth Speaker', 'Webcam HD', 'Wireless Mouse', 'Keyboard Mechanical',
  'Monitor 24-inch', 'Tablet Stand', 'Phone Screen Protector', 'Car Phone Mount',
  'Wireless Earbuds', 'Power Bank', 'HDMI Cable', 'USB Hub', 'Laptop Bag',
  'Desk Organizer', 'LED Desk Lamp', 'Ergonomic Chair Cushion', 'Standing Desk Converter',
  'Cable Management Tray', 'Wireless Charging Pad', 'Bluetooth Keyboard', 'Gaming Mouse',
  'Microphone USB', 'Ring Light', 'Tripod Stand', 'Action Camera',
  'Smart Watch', 'Fitness Tracker', 'Air Purifier', 'Coffee Maker', 'Blender',
  'Toaster', 'Rice Cooker', 'Electric Kettle', 'Food Processor', 'Slow Cooker',
  'Vacuum Cleaner', 'Hair Dryer', 'Electric Toothbrush', 'Massage Gun', 'Yoga Mat',
  'Resistance Bands', 'Dumbbells Set', 'Water Bottle', 'Protein Shaker', 'Gym Towel'
];

// Generate random date between start and end dates
function getRandomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

// Generate random number between min and max
function getRandomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Generate random price between min and max with 2 decimal places
function getRandomPrice(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

// Get random item from array
function getRandomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

// Initialize database and generate data
async function generateSalesData() {
  const db = new sqlite3.Database('sales_analytics.db');
  
  console.log('Starting sales data generation...');
  
  // First, create some employee users
  const employees = [
    { username: 'john_employee', email: 'john@company.com', password: 'emp123', role: 'employee' },
    { username: 'sarah_employee', email: 'sarah@company.com', password: 'emp123', role: 'employee' },
    { username: 'mike_employee', email: 'mike@company.com', password: 'emp123', role: 'employee' },
    { username: 'lisa_employee', email: 'lisa@company.com', password: 'emp123', role: 'employee' },
    { username: 'david_employee', email: 'david@company.com', password: 'emp123', role: 'employee' }
  ];
  
  // Also create a business owner
  const businessOwner = { username: 'owner', email: 'owner@company.com', password: 'owner123', role: 'business_owner' };
  
  // Insert employees and business owner
  db.serialize(() => {
    console.log('Creating sample users...');
    
    // Insert business owner
    const ownerPassword = bcrypt.hashSync(businessOwner.password, 10);
    db.run(`INSERT OR IGNORE INTO users (username, email, password, role) VALUES (?, ?, ?, ?)`,
      [businessOwner.username, businessOwner.email, ownerPassword, businessOwner.role]);
    
    // Insert employees
    employees.forEach(emp => {
      const hashedPassword = bcrypt.hashSync(emp.password, 10);
      db.run(`INSERT OR IGNORE INTO users (username, email, password, role) VALUES (?, ?, ?, ?)`,
        [emp.username, emp.email, hashedPassword, emp.role]);
    });
    
    // Wait a bit for users to be inserted, then generate sales data
    setTimeout(() => {
      console.log('Generating 3 years of sales data...');
      
      // Get employee IDs
      db.all(`SELECT id FROM users WHERE role = 'employee'`, (err, employeeRows) => {
        if (err) {
          console.error('Error fetching employees:', err);
          return;
        }
        
        const employeeIds = employeeRows.map(row => row.id);
        console.log(`Found ${employeeIds.length} employees`);
        
        // Generate sales data for 2 years (2023-2024)
        const startDate = new Date('2023-01-01');
        const endDate = new Date('2024-12-31');
        const salesData = [];
        
        // Generate different amounts of sales per month to simulate business growth
        const basesalesPerMonth = 80;
        const totalMonths = 24; // 2 years
        
        for (let month = 0; month < totalMonths; month++) {
          const currentDate = new Date(2023, month, 1);
          const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
          const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
          
          // Simulate business growth - more sales in later months
          const growthFactor = 1 + (month * 0.02); // 2% growth per month
          const seasonalFactor = 1 + Math.sin(month * Math.PI / 6) * 0.3; // Seasonal variation
          const salesThisMonth = Math.floor(basesalesPerMonth * growthFactor * seasonalFactor);
          
          console.log(`Generating ${salesThisMonth} sales for ${currentDate.toISOString().slice(0, 7)}`);
          
          for (let i = 0; i < salesThisMonth; i++) {
            const saleDate = getRandomDate(monthStart, monthEnd);
            const customerName = getRandomItem(customerNames);
            const productName = getRandomItem(productNames);
            const quantity = getRandomNumber(1, 5);
            const unitPrice = getRandomPrice(9.99, 999.99);
            const totalAmount = Math.round(quantity * unitPrice * 100) / 100;
            const employeeId = getRandomItem(employeeIds);
            
            salesData.push({
              customer_name: customerName,
              product_name: productName,
              quantity: quantity,
              unit_price: unitPrice,
              total_amount: totalAmount,
              sale_date: saleDate.toISOString().split('T')[0],
              employee_id: employeeId
            });
          }
        }
        
        console.log(`Generated ${salesData.length} sales records`);
        console.log('Inserting sales data into database...');
        
        // Insert sales data in batches
        const batchSize = 100;
        let inserted = 0;
        
        function insertBatch(startIndex) {
          const batch = salesData.slice(startIndex, startIndex + batchSize);
          if (batch.length === 0) {
            console.log(`✅ Successfully inserted ${inserted} sales records!`);
            
            // Show some statistics
            db.get(`SELECT COUNT(*) as total_sales, SUM(total_amount) as total_revenue, 
                           AVG(total_amount) as avg_sale, COUNT(DISTINCT customer_name) as unique_customers 
                    FROM sales`, (err, stats) => {
              if (!err && stats) {
                console.log('\n📊 DATABASE STATISTICS:');
                console.log(`Total Sales: ${stats.total_sales}`);
                console.log(`Total Revenue: $${stats.total_revenue.toFixed(2)}`);
                console.log(`Average Sale: $${stats.avg_sale.toFixed(2)}`);
                console.log(`Unique Customers: ${stats.unique_customers}`);
              }
              
              db.close();
              console.log('\n🎉 Sales data generation completed!');
              console.log('\n👥 SAMPLE LOGIN CREDENTIALS:');
              console.log('Administrator: username=admin, password=admin123');
              console.log('Business Owner: username=owner, password=owner123');
              console.log('Employee: username=john_employee, password=emp123');
              console.log('Employee: username=sarah_employee, password=emp123');
            });
            return;
          }
          
          db.serialize(() => {
            batch.forEach(sale => {
              db.run(`INSERT INTO sales (customer_name, product_name, quantity, unit_price, total_amount, sale_date, employee_id)
                      VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [sale.customer_name, sale.product_name, sale.quantity, sale.unit_price, 
                 sale.total_amount, sale.sale_date, sale.employee_id]);
              inserted++;
            });
            
            if (inserted % 500 === 0 || inserted === salesData.length) {
              console.log(`Inserted ${inserted}/${salesData.length} records...`);
            }
            
            insertBatch(startIndex + batchSize);
          });
        }
        
        insertBatch(0);
      });
    }, 1000); // Wait 1 second for user insertion
  });
}

// Run the data generation
generateSalesData().catch(console.error);