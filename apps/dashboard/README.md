# Ultimate AI Agents Dashboard

A modern React dashboard for orchestrating and monitoring AI agent runs in real-time.

## Features

- **Create New Runs**: Define goals and configure parameters for AI agent orchestration
- **Real-time Monitoring**: Live status updates via WebSocket connections
- **Run History**: View, filter, and search through all orchestration runs
- **Task Tracking**: Monitor individual task progress and results
- **Responsive Design**: Modern UI built with Tailwind CSS

## Getting Started

### Prerequisites

- Node.js 16+ 
- npm or yarn
- Running Ultimate AI Agents API server

### Installation

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
```bash
cp env.example .env
```

Edit `.env` file with your API and WebSocket URLs:
```
REACT_APP_API_URL=http://localhost:3000
REACT_APP_WS_URL=http://localhost:3000
```

3. Start the development server:
```bash
npm start
```

The dashboard will be available at `http://localhost:3001`.

### Building for Production

```bash
npm run build
```

This creates a `build` folder with optimized production files.

## Usage

### Creating a New Run

1. Navigate to the "Create Run" tab
2. Enter a detailed goal description
3. Configure budget and execution parameters
4. Click "Create Run" to start orchestration

### Monitoring Run Status

1. Go to the "Run Status" tab
2. Select a run from the dropdown or use the "View" button from history
3. Monitor real-time progress with WebSocket updates
4. View task details and results as they complete

### Viewing Run History

1. Navigate to the "History" tab
2. Use search and filters to find specific runs
3. Sort by date, status, cost, or task count
4. Click "View" to see detailed run information

## API Integration

The dashboard integrates with the Ultimate AI Agents API endpoints:

- `POST /orchestrate` - Create new orchestration runs
- `GET /orchestrate/runs/:runId/status` - Get run status
- `GET /orchestrate/runs/:runId/tasks` - Get run tasks
- `GET /orchestrate/runs/:runId/results` - Get run results
- `GET /orchestrate/runs` - Get all runs

## WebSocket Events

Real-time updates are provided via WebSocket events:

- `run:status` - Run status changes
- `run:task:update` - Individual task updates
- `run:completed` - Run completion with results
- `run:failed` - Run failure notifications

## Technology Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **Socket.IO** - WebSocket client
- **Lucide React** - Icons

## Development

### Project Structure

```
src/
├── components/          # React components
│   ├── CreateRun.tsx   # Run creation form
│   ├── RunStatus.tsx   # Real-time status monitoring
│   ├── RunHistory.tsx  # Run history and filtering
│   └── Layout.tsx      # Main layout component
├── services/           # API and WebSocket services
│   ├── api.ts         # HTTP API client
│   └── websocket.ts   # WebSocket service
└── App.tsx            # Main application component
```

### Adding New Features

1. Create new components in `src/components/`
2. Add API methods to `src/services/api.ts`
3. Update WebSocket events in `src/services/websocket.ts`
4. Add new routes to `App.tsx`

## Troubleshooting

### WebSocket Connection Issues

- Ensure the API server supports WebSocket connections
- Check that `REACT_APP_WS_URL` is correctly configured
- Verify firewall settings allow WebSocket connections

### API Connection Issues

- Confirm `REACT_APP_API_URL` points to the running API server
- Check CORS settings on the API server
- Verify API endpoints are accessible

### Build Issues

- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Check Node.js version compatibility
- Ensure all environment variables are set

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is part of the Ultimate AI Agents system.