# Ultimate AI Agents System

A production-ready AI-agents orchestration system built with NestJS, featuring a monorepo architecture with API gateway, orchestrator, and specialized workers.

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   API Gateway   │    │   Orchestrator  │    │   Workers       │
│   (Port 3000)   │◄──►│   (Port 3001)   │◄──►│   (Port 3002+)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   PostgreSQL    │    │     Redis       │    │   OpenAI API    │
│   Database      │    │   + BullMQ      │    │   + Tools       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 Features

### Core System Features
- **Monorepo Structure**: API gateway, orchestrator, and specialized workers
- **Task Orchestration**: DAG-based task execution with dependency resolution
- **Queue Management**: BullMQ with Redis for reliable task processing
- **Type Safety**: Zod schemas for all inputs/outputs and contracts
- **LLM Integration**: OpenAI adapter with cost tracking and structured output
- **Policy Enforcement**: Budget limits, depth constraints, domain allowlists
- **Observability**: Structured logging and telemetry hooks
- **Docker Support**: Complete containerization with docker-compose

### 🆕 Enhanced AI Capabilities
- **Intelligent Information Gathering**: Automatically detects when more information is needed before creating plans
- **Smart Chatbot Mode**: Answers questions about capabilities and handles simple queries directly
- **Direct Question Generation**: Provides single, focused questions instead of multiple choices
- **Context-Aware Responses**: Distinguishes between complex tasks requiring agents vs. simple questions
- **Interactive Plan Visualization**: Beautiful plan display with expandable task details and interactive elements

### 🎨 User Interface Features
- **Real-time Dashboard**: WebSocket-powered conversation interface with live updates
- **Plan Visualization**: Interactive plan display with task cards, dependencies, and budget information
- **Task Details Modal**: Comprehensive task information with schemas, retry policies, and execution config
- **Missing Information Display**: Clear presentation of required information with importance indicators
- **Conversation Hints**: Smart suggestions for follow-up questions and actions
- **Responsive Design**: Modern, mobile-friendly interface with Tailwind CSS

## 📦 System Components

### Core Services
- **API Gateway**: REST API for run management, status queries, and conversation handling
- **Orchestrator**: Plan generation, task scheduling, dependency resolution, and intelligent information gathering
- **Workers**: Specialized agents (researcher, writer, critic, marketer) with tool execution
- **Dashboard**: React-based web interface with real-time conversation and plan visualization

### Shared Packages
- **@ultimate-ai-agents/contracts**: Zod schemas for tasks, results, and plans
- **@ultimate-ai-agents/queue**: BullMQ configuration and queue factories
- **@ultimate-ai-agents/llm**: OpenAI adapter with structured output support
- **@ultimate-ai-agents/toolbelt**: Web search, markdown formatting, validation utilities
- **@ultimate-ai-agents/config**: Environment configuration and validation

## 🛠️ Installation

### Prerequisites
- Node.js 18+
- pnpm 8+
- Docker & Docker Compose
- PostgreSQL
- Redis

### Setup

1. **Clone and install dependencies**:
```bash
git clone <repository>
cd ultimate-ai-agents
pnpm install
```

2. **Environment configuration**:
```bash
cp env.example .env
# Edit .env with your configuration
```

3. **Database setup**:
```bash
pnpm db:generate
pnpm db:migrate
```

4. **Build all packages**:
```bash
pnpm build
```

## 🐳 Docker Deployment

### Local Development
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Production
```bash
# Build and start production services
docker-compose -f docker-compose.prod.yml up -d
```

## 🚀 Usage

### Web Dashboard

The system includes a modern React-based dashboard for interactive conversations and plan visualization.

#### Starting the Dashboard
```bash
# Navigate to dashboard directory
cd apps/dashboard

# Install dependencies
npm install

# Start development server
npm start

# Or build for production
npm run build
```

#### Dashboard Features
- **Real-time Conversations**: WebSocket-powered chat interface
- **Plan Visualization**: Interactive display of AI-generated plans with task details
- **Missing Information Display**: Clear presentation of required information
- **Task Details Modal**: Comprehensive task information and configuration
- **Conversation Hints**: Smart suggestions for follow-up questions

### API Endpoints

#### Create a Run
```bash
curl -X POST http://localhost:3000/v1/orchestrate \
  -H "Content-Type: application/json" \
  -d '{
    "goal": "Summarize latest AI agent frameworks with citations",
    "budgetUSD": 2.00
  }'
```

#### Check Run Status
```bash
curl http://localhost:3000/v1/orchestrate/{runId}/status
```

#### Get Run Results
```bash
curl http://localhost:3000/v1/orchestrate/{runId}/result
```

### Conversation API Endpoints

#### Create a Conversation
```bash
curl -X POST http://localhost:3000/v1/conversation \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My AI Project Discussion"
  }'
```

#### Send a Message
```bash
curl -X POST http://localhost:3000/v1/conversation/{conversationId}/turn \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Help me create a marketing strategy for my new product"
  }'
```

#### Get Conversation History
```bash
curl http://localhost:3000/v1/conversation/{conversationId}
```

#### WebSocket Connection
```javascript
// Connect to real-time updates
const socket = io('http://localhost:3000');
socket.emit('join-conversation', { conversationId: 'your-conversation-id' });
socket.on('turn-updated', (data) => {
  // Handle real-time conversation updates
});
```

### Example Workflows

#### Traditional API Workflow
1. **Submit Goal**: POST to `/v1/orchestrate` with a high-level goal
2. **Plan Generation**: Orchestrator generates a DAG of tasks using LLM
3. **Task Execution**: Workers process tasks in dependency order
4. **Result Aggregation**: Final output is assembled and returned

#### Interactive Conversation Workflow
1. **Start Conversation**: Create a new conversation via API or dashboard
2. **Send Message**: User sends a message or question
3. **Intelligent Analysis**: System determines if more information is needed
4. **Response Types**:
   - **Chatbot Response**: Direct answers about capabilities
   - **Simple Answer**: Quick responses to straightforward questions
   - **Information Request**: Asks for missing details before planning
   - **Plan Generation**: Creates detailed execution plan with tasks
5. **Real-time Updates**: WebSocket provides live conversation updates
6. **Interactive Elements**: Users can click on tasks, questions, and suggestions

## 🤖 AI Capabilities

### Intelligent Information Gathering

The system automatically analyzes user requests and determines the appropriate response type:

#### Response Types

1. **Chatbot Response** (`chatbot_response`)
   - Answers questions about system capabilities
   - Handles greetings and general inquiries
   - Provides information about available features

2. **Simple Answer** (`simple_question`)
   - Responds to straightforward questions
   - Provides quick answers without agent execution
   - Examples: "What is AI?", "How does this work?"

3. **Information Request** (`needs_more_info`)
   - Detects when more information is needed
   - Asks focused, single questions
   - Categorizes missing information by importance

4. **Plan Generation** (`ready_for_plan`)
   - Creates detailed execution plans
   - Generates task dependencies and workflows
   - Assigns appropriate agents and tools

#### Missing Information Categories

- **Critical**: Essential information required for plan creation
- **Important**: Valuable context that improves plan quality
- **Optional**: Additional details that enhance execution

### Plan Visualization

Generated plans include:
- **Task Overview**: Summary with task count, budget, and depth
- **Task Cards**: Individual tasks with type, description, and tools
- **Dependencies**: Visual representation of task relationships
- **Interactive Elements**: Clickable tasks for detailed information
- **Budget Tracking**: Cost allocation and remaining budget display

## 🔧 Configuration

### Environment Variables

```bash
# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/ultimate_ai_agents"

# Redis & BullMQ
REDIS_URL="redis://localhost:6379"
QUEUE_PREFIX="ultimate-ai"

# OpenAI
OPENAI_API_KEY="your-openai-api-key"
OPENAI_MODEL="gpt-4-turbo-preview"

# System Configuration
GLOBAL_BUDGET_USD=10.00
MAX_DEPTH=3
MAX_CHILDREN=5
DOMAIN_ALLOWLIST="wikipedia.org,arxiv.org,github.com,stackoverflow.com"
```

### Policy Configuration

- **Budget Limits**: Per-task and global budget enforcement
- **Depth Constraints**: Maximum task dependency depth
- **Domain Allowlist**: Restricted web search domains
- **Rate Limiting**: Request throttling and concurrency control

## 🧪 Testing

### Unit Tests
```bash
pnpm test
```

### E2E Tests
```bash
pnpm test:e2e
```

### Integration Tests
```bash
# Start test environment
docker-compose -f docker-compose.test.yml up -d

# Run integration tests
pnpm test:integration
```

## 📊 Monitoring

### Logs
- Structured JSON logging with correlation IDs
- Task-level execution tracking
- Error aggregation and reporting

### Metrics
- Task completion rates
- Cost tracking per run
- Performance metrics
- Queue health monitoring

### Health Checks
```bash
# API Gateway health
curl http://localhost:3000/v1/orchestrate/health

# Orchestrator health
curl http://localhost:3001/v1/health

# Worker health
curl http://localhost:3002/v1/health
```

## 🔒 Security

- **Input Validation**: Zod schema validation for all inputs
- **Domain Restrictions**: Web search limited to allowed domains
- **Budget Controls**: Hard limits on API costs
- **Rate Limiting**: Request throttling to prevent abuse
- **Error Handling**: Graceful failure handling without data leakage

## 🎨 Dashboard Architecture

### React Components

#### Core Components
- **ConversationInterface**: Main chat interface with real-time updates
- **PlanDisplay**: Interactive plan visualization with task cards
- **TaskDetailsModal**: Comprehensive task information popup
- **MissingInformationDisplay**: Clear presentation of required information
- **AgentPromptManager**: Interface for managing agent prompts and configurations

#### Key Features
- **WebSocket Integration**: Real-time conversation updates via Socket.IO
- **Responsive Design**: Mobile-friendly interface with Tailwind CSS
- **Interactive Elements**: Clickable tasks, questions, and suggestions
- **State Management**: React hooks for conversation and UI state
- **Error Handling**: Graceful error handling with user feedback

### WebSocket Events

#### Client to Server
- `join-conversation`: Join a conversation room
- `leave-conversation`: Leave a conversation room
- `send-message`: Send a new message

#### Server to Client
- `turn-updated`: New turn added to conversation
- `run-status-updated`: Run status changed
- `error`: Error occurred during processing

## 🚀 Development

### Adding New Workers

1. Create worker package in `apps/worker-{type}/`
2. Implement task processor with BullMQ integration
3. Add worker schemas to contracts package
4. Update orchestrator with new task type
5. Add worker to docker-compose

### Adding New Tools

1. Implement tool in `packages/toolbelt/src/`
2. Add tool to worker processor
3. Update task schemas to include new tool
4. Add tool to policy allowlist

### Extending Contracts

1. Update Zod schemas in `packages/contracts/src/`
2. Regenerate types across all packages
3. Update validation logic in services
4. Add migration for database schema changes

### Adding New AI Capabilities

#### Information Gathering Service
The `InformationGatheringService` analyzes user requests and determines response types:

1. **Update Schema**: Modify `InformationGatheringSchema` in `information-gathering.service.ts`
2. **Enhance Prompt**: Update `createAnalysisPrompt` with new examples and instructions
3. **Add Response Types**: Extend the `requestType` enum with new response categories
4. **Update Frontend**: Add corresponding UI components for new response types

#### Planner Service Integration
The `PlannerService` integrates with information gathering:

1. **Import Service**: Add `InformationGatheringService` to planner module
2. **Update Logic**: Modify `generatePlan` to handle new response types
3. **Add Handlers**: Create handlers for each response type
4. **Update Contracts**: Extend `PlannerOutputSchema` with new fields

#### Dashboard Components
Add new UI components for enhanced features:

1. **Create Component**: Build new React component in `apps/dashboard/src/components/`
2. **Add Props**: Define TypeScript interfaces for component props
3. **Integrate**: Add component to `ConversationInterface`
4. **Style**: Apply Tailwind CSS classes for consistent design

## 📝 API Documentation

### Conversation Endpoints

#### Create Conversation
**POST** `/v1/conversation`

Creates a new conversation.

**Request Body:**
```json
{
  "title": "string (optional)"
}
```

**Response:**
```json
{
  "conversationId": "string",
  "title": "string",
  "createdAt": "string",
  "updatedAt": "string"
}
```

#### Send Message
**POST** `/v1/conversation/{conversationId}/turn`

Sends a message and receives AI response.

**Request Body:**
```json
{
  "message": "string (required)"
}
```

**Response:**
```json
{
  "turnId": "string",
  "conversationId": "string",
  "userMessage": "string",
  "assistantResponse": "string",
  "artifacts": {
    "plan": "object (optional)",
    "needsMoreInformation": "boolean (optional)",
    "isSimpleAnswer": "boolean (optional)",
    "isChatbotResponse": "boolean (optional)",
    "missingInformation": "array (optional)",
    "directQuestion": "string (optional)"
  },
  "runId": "string (optional)",
  "status": "string"
}
```

#### Get Conversation
**GET** `/v1/conversation/{conversationId}`

Retrieves conversation history.

**Response:**
```json
{
  "conversationId": "string",
  "title": "string",
  "turns": [
    {
      "turnId": "string",
      "userMessage": "string",
      "assistantResponse": "string",
      "artifacts": "object",
      "createdAt": "string"
    }
  ],
  "createdAt": "string",
  "updatedAt": "string"
}
```

### Orchestrate Endpoint

**POST** `/v1/orchestrate`

Creates a new AI agent run with optional plan.

**Request Body:**
```json
{
  "goal": "string (required)",
  "plan": "object (optional)",
  "budgetUSD": "number (optional, default: 2.00)",
  "maxDepth": "number (optional, default: 3)",
  "maxChildren": "number (optional, default: 5)"
}
```

**Response:**
```json
{
  "runId": "string",
  "status": "PENDING|RUNNING|COMPLETED|FAILED",
  "message": "string"
}
```

### Status Endpoint

**GET** `/v1/orchestrate/{runId}/status`

Returns current run status and progress.

**Response:**
```json
{
  "runId": "string",
  "status": "string",
  "completedTasks": "number",
  "totalTasks": "number",
  "remainingBudget": "number",
  "maxDepth": "number"
}
```

### Results Endpoint

**GET** `/v1/orchestrate/{runId}/result`

Returns final run results and metadata.

**Response:**
```json
{
  "runId": "string",
  "status": "string",
  "result": "object",
  "metadata": {
    "totalCost": "number",
    "totalTokens": "number",
    "duration": "string",
    "taskCount": "number"
  }
}
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Support

For issues and questions:
- Create an issue in the repository
- Check the documentation
- Review the example implementations

---

**Built with ❤️ using NestJS, BullMQ, and OpenAI**
