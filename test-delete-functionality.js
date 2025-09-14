const axios = require('axios');

const API_BASE_URL = 'http://localhost:3000/v1';

async function testDeleteFunctionality() {
  console.log('🧪 Testing Delete Run Functionality...\n');

  try {
    // Step 1: Create a test run
    console.log('1️⃣ Creating a test run...');
    const createResponse = await axios.post(`${API_BASE_URL}/orchestrate`, {
      goal: 'Test run for deletion',
      budgetUSD: 1.00,
      maxDepth: 2,
      maxChildren: 3
    });

    const runId = createResponse.data.runId;
    console.log(`✅ Created run: ${runId}`);
    console.log(`   Status: ${createResponse.data.status}`);
    console.log(`   Message: ${createResponse.data.message}\n`);

    // Step 2: Wait a moment for the run to start
    console.log('2️⃣ Waiting for run to start...');
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Step 3: Check run status
    console.log('3️⃣ Checking run status...');
    const statusResponse = await axios.get(`${API_BASE_URL}/orchestrate/runs/${runId}/status`);
    console.log(`✅ Run status: ${statusResponse.data.status}`);
    console.log(`   Message: ${statusResponse.data.message}\n`);

    // Step 4: Delete the run
    console.log('4️⃣ Deleting the run...');
    const deleteResponse = await axios.delete(`${API_BASE_URL}/orchestrate/runs/${runId}`);
    console.log(`✅ Delete response: ${deleteResponse.data.message}\n`);

    // Step 5: Verify deletion (should return 404 or error)
    console.log('5️⃣ Verifying deletion...');
    try {
      await axios.get(`${API_BASE_URL}/orchestrate/runs/${runId}/status`);
      console.log('❌ Run still exists - deletion may have failed');
    } catch (error) {
      if (error.response && error.response.status === 404) {
        console.log('✅ Run successfully deleted (404 Not Found)');
      } else {
        console.log(`✅ Run deleted (Error: ${error.response?.status || error.message})`);
      }
    }

    console.log('\n🎉 Delete functionality test completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testDeleteFunctionality();
