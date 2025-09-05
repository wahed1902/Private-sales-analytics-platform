const axios = require('axios');

const API_BASE = 'http://localhost:3001/api';

async function testPredictionEndpoints() {
  console.log('🧪 Testing Prediction API Endpoints...\n');
  
  // Test endpoints
  const endpoints = [
    '/predictions/advanced-sales?months=12',
    '/predictions/monthly-rankings',
    '/predictions/inventory-optimization'
  ];
  
  for (const endpoint of endpoints) {
    try {
      console.log(`📡 Testing: ${API_BASE}${endpoint}`);
      const response = await axios.get(`${API_BASE}${endpoint}`, {
        headers: {
          'Authorization': 'Bearer test-token' // You might need a real token
        },
        timeout: 10000
      });
      
      console.log(`✅ ${endpoint} - Status: ${response.status}`);
      console.log(`   Data keys: ${Object.keys(response.data).join(', ')}`);
      
      if (endpoint.includes('advanced-sales')) {
        console.log(`   Products found: ${response.data.product_predictions?.length || 0}`);
      }
      
    } catch (error) {
      console.log(`❌ ${endpoint} - Error: ${error.message}`);
      if (error.response) {
        console.log(`   Status: ${error.response.status}`);
        console.log(`   Message: ${error.response.data?.message || 'No message'}`);
      } else if (error.code === 'ECONNREFUSED') {
        console.log('   Server not running or wrong port');
      }
    }
    console.log(''); // Empty line
  }
}

// Test basic server connection first
async function testServerConnection() {
  try {
    console.log('🔗 Testing basic server connection...');
    const response = await axios.get(`${API_BASE}/health`, { timeout: 5000 });
    console.log(`✅ Server is running - Status: ${response.status}`);
    console.log(`   Health check: ${response.data.status}\n`);
    return true;
  } catch (error) {
    console.log(`❌ Server connection failed: ${error.message}`);
    if (error.code === 'ECONNREFUSED') {
      console.log('💡 Please start the enhanced server with: npm run dev\n');
    }
    return false;
  }
}

async function main() {
  const serverRunning = await testServerConnection();
  
  if (serverRunning) {
    await testPredictionEndpoints();
  }
  
  console.log('🏁 Test completed');
}

main().catch(console.error);