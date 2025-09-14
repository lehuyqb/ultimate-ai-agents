/**
 * Test script to verify run completion flow
 * This script tests the complete flow from task completion to run status update
 */

const fetch = require('node-fetch');

const API_URL = 'http://localhost:3000';
const ORCHESTRATOR_URL = 'http://localhost:3001';

async function testRunCompletion() {
  console.log('🧪 Testing Run Completion Flow...\n');

  try {
    // Step 1: Create a run via API
    console.log('1️⃣ Creating a run...');
    const createResponse = await fetch(`${API_URL}/v1/orchestrate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        goal: 'Test run completion flow',
        budgetUSD: 1.00,
      }),
    });

    if (!createResponse.ok) {
      throw new Error(`Failed to create run: ${createResponse.statusText}`);
    }

    const { runId } = await createResponse.json();
    console.log(`✅ Run created: ${runId}\n`);

    // Step 2: Check initial status
    console.log('2️⃣ Checking initial run status...');
    const statusResponse = await fetch(`${ORCHESTRATOR_URL}/v1/orchestrate/runs/${runId}/status`);
    
    if (!statusResponse.ok) {
      throw new Error(`Failed to get run status: ${statusResponse.statusText}`);
    }

    const status = await statusResponse.json();
    console.log(`✅ Initial status: ${JSON.stringify(status, null, 2)}\n`);

    // Step 3: Simulate run completion by calling the orchestrator's completeRun method
    // This would normally happen when all tasks are completed
    console.log('3️⃣ Simulating run completion...');
    
    // First, let's check if the run exists in the database
    const runResponse = await fetch(`${ORCHESTRATOR_URL}/v1/orchestrate/runs/${runId}`);
    if (!runResponse.ok) {
      throw new Error(`Failed to get run details: ${runResponse.statusText}`);
    }

    const runDetails = await runResponse.json();
    console.log(`✅ Run details: ${JSON.stringify(runDetails, null, 2)}\n`);

    // Step 4: Test the API notification endpoint directly
    console.log('4️⃣ Testing API notification endpoint...');
    const notificationResponse = await fetch(`${API_URL}/v1/orchestrate/runs/${runId}/completed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        finalOutput: {
          summary: 'Test run completed successfully',
          results: ['Task 1 completed', 'Task 2 completed'],
        },
        metadata: {
          totalCost: 0.50,
          totalTokens: 1000,
          taskCount: 2,
          completedTasks: 2,
        },
      }),
    });

    if (!notificationResponse.ok) {
      throw new Error(`Failed to notify completion: ${notificationResponse.statusText}`);
    }

    const notificationResult = await notificationResponse.json();
    console.log(`✅ Notification sent: ${JSON.stringify(notificationResult, null, 2)}\n`);

    // Step 5: Check final status
    console.log('5️⃣ Checking final run status...');
    const finalStatusResponse = await fetch(`${ORCHESTRATOR_URL}/v1/orchestrate/runs/${runId}/status`);
    
    if (!finalStatusResponse.ok) {
      throw new Error(`Failed to get final status: ${finalStatusResponse.statusText}`);
    }

    const finalStatus = await finalStatusResponse.json();
    console.log(`✅ Final status: ${JSON.stringify(finalStatus, null, 2)}\n`);

    console.log('🎉 Run completion flow test completed successfully!');
    console.log('\n📋 Summary:');
    console.log(`- Run ID: ${runId}`);
    console.log(`- Initial Status: ${status.isCompleted ? 'Completed' : 'In Progress'}`);
    console.log(`- Final Status: ${finalStatus.isCompleted ? 'Completed' : 'In Progress'}`);
    console.log(`- Tasks Completed: ${finalStatus.completedTasks}/${finalStatus.totalTasks}`);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

// Run the test
testRunCompletion();
