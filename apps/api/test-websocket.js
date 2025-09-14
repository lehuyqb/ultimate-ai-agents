const { io } = require('socket.io-client');

// Test WebSocket connection
const socket = io('http://localhost:3000', {
  transports: ['websocket', 'polling'],
});

socket.on('connect', () => {
  console.log('✅ Connected to WebSocket server');
  console.log('Socket ID:', socket.id);
  
  // Test subscribing to a run
  const testRunId = 'test-run-123';
  socket.emit('subscribe:run', testRunId);
  console.log(`📡 Subscribed to run: ${testRunId}`);
});

socket.on('disconnect', (reason) => {
  console.log('❌ Disconnected from WebSocket server:', reason);
});

socket.on('connect_error', (error) => {
  console.error('❌ Connection error:', error.message);
});

// Listen for run events
socket.on('run:status', (data) => {
  console.log('📊 Run status update:', data);
});

socket.on('run:task:update', (data) => {
  console.log('🔄 Task update:', data);
});

socket.on('run:completed', (data) => {
  console.log('✅ Run completed:', data);
});

socket.on('run:failed', (data) => {
  console.log('❌ Run failed:', data);
});

// Keep the script running
console.log('🚀 Starting WebSocket test...');
console.log('Make sure the API server is running on port 3000');

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Closing WebSocket connection...');
  socket.disconnect();
  process.exit(0);
});
