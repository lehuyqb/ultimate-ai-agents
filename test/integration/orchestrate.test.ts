import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../apps/api/src/app.module';

describe('Orchestrate Integration Test', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /v1/orchestrate', () => {
    it('should create a new run with goal', async () => {
      const goal = 'Summarize latest AI agent frameworks with citations';
      
      const response = await request(app.getHttpServer())
        .post('/v1/orchestrate')
        .send({
          goal,
          budgetUSD: 2.00,
        })
        .expect(201);

      expect(response.body).toHaveProperty('runId');
      expect(response.body).toHaveProperty('status');
      expect(response.body.status).toBe('PENDING');
      expect(response.body).toHaveProperty('message');
    });

    it('should validate required fields', async () => {
      const response = await request(app.getHttpServer())
        .post('/v1/orchestrate')
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('details');
    });

    it('should validate budget limits', async () => {
      const response = await request(app.getHttpServer())
        .post('/v1/orchestrate')
        .send({
          goal: 'Test goal',
          budgetUSD: 100.00, // Exceeds limit
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /v1/orchestrate/:runId/status', () => {
    it('should return run status', async () => {
      // First create a run
      const createResponse = await request(app.getHttpServer())
        .post('/v1/orchestrate')
        .send({
          goal: 'Test goal for status check',
          budgetUSD: 1.00,
        })
        .expect(201);

      const runId = createResponse.body.runId;

      // Then check status
      const statusResponse = await request(app.getHttpServer())
        .get(`/v1/orchestrate/${runId}/status`)
        .expect(200);

      expect(statusResponse.body).toHaveProperty('runId', runId);
      expect(statusResponse.body).toHaveProperty('status');
      expect(statusResponse.body).toHaveProperty('completedTasks');
      expect(statusResponse.body).toHaveProperty('totalTasks');
      expect(statusResponse.body).toHaveProperty('remainingBudget');
    });

    it('should handle invalid run ID', async () => {
      const response = await request(app.getHttpServer())
        .get('/v1/orchestrate/invalid-run-id/status')
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /v1/orchestrate/:runId/result', () => {
    it('should return run results', async () => {
      // First create a run
      const createResponse = await request(app.getHttpServer())
        .post('/v1/orchestrate')
        .send({
          goal: 'Test goal for results',
          budgetUSD: 1.00,
        })
        .expect(201);

      const runId = createResponse.body.runId;

      // Then get results
      const resultResponse = await request(app.getHttpServer())
        .get(`/v1/orchestrate/${runId}/result`)
        .expect(200);

      expect(resultResponse.body).toHaveProperty('runId', runId);
      expect(resultResponse.body).toHaveProperty('status');
      expect(resultResponse.body).toHaveProperty('result');
      expect(resultResponse.body).toHaveProperty('metadata');
    });
  });

  describe('GET /v1/orchestrate/health', () => {
    it('should return health status', async () => {
      const response = await request(app.getHttpServer())
        .get('/v1/orchestrate/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('timestamp');
    });
  });

  describe('Complete Workflow Test', () => {
    it('should execute a complete AI agent workflow', async () => {
      // Step 1: Create a run
      const createResponse = await request(app.getHttpServer())
        .post('/v1/orchestrate')
        .send({
          goal: 'Research and summarize the latest developments in AI agent frameworks',
          budgetUSD: 2.00,
        })
        .expect(201);

      const runId = createResponse.body.runId;
      expect(runId).toBeDefined();

      // Step 2: Check initial status
      const initialStatus = await request(app.getHttpServer())
        .get(`/v1/orchestrate/${runId}/status`)
        .expect(200);

      expect(initialStatus.body.status).toBe('PENDING');

      // Step 3: Wait for completion (in real test, this would poll)
      // For demo purposes, we'll just check the result endpoint
      const resultResponse = await request(app.getHttpServer())
        .get(`/v1/orchestrate/${runId}/result`)
        .expect(200);

      expect(resultResponse.body).toHaveProperty('runId', runId);
      expect(resultResponse.body).toHaveProperty('result');
      expect(resultResponse.body).toHaveProperty('metadata');
      
      // Verify metadata structure
      const metadata = resultResponse.body.metadata;
      expect(metadata).toHaveProperty('totalCost');
      expect(metadata).toHaveProperty('totalTokens');
      expect(metadata).toHaveProperty('duration');
      expect(metadata).toHaveProperty('taskCount');
    }, 30000); // Extended timeout for workflow test
  });
});
