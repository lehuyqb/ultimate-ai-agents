"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.queueRegistry = exports.QueueRegistry = exports.QUEUE_NAMES = void 0;
exports.createResearcherQueue = createResearcherQueue;
exports.createWriterQueue = createWriterQueue;
exports.createCriticQueue = createCriticQueue;
exports.createRouterQueue = createRouterQueue;
exports.createResultsQueue = createResultsQueue;
exports.createResearcherWorker = createResearcherWorker;
exports.createWriterWorker = createWriterWorker;
exports.createCriticWorker = createCriticWorker;
exports.createRouterWorker = createRouterWorker;
exports.createResultsWorker = createResultsWorker;
exports.createResearcherScheduler = createResearcherScheduler;
exports.createWriterScheduler = createWriterScheduler;
exports.createCriticScheduler = createCriticScheduler;
exports.createRouterScheduler = createRouterScheduler;
const bull_config_1 = require("./bull.config");
exports.QUEUE_NAMES = {
    RESEARCHER: 'researcherQ',
    WRITER: 'writerQ',
    CRITIC: 'criticQ',
    ROUTER: 'routerQ',
    RESULTS: 'resultsQ',
};
// Queue factories
function createResearcherQueue() {
    return (0, bull_config_1.createQueue)(exports.QUEUE_NAMES.RESEARCHER);
}
function createWriterQueue() {
    return (0, bull_config_1.createQueue)(exports.QUEUE_NAMES.WRITER);
}
function createCriticQueue() {
    return (0, bull_config_1.createQueue)(exports.QUEUE_NAMES.CRITIC);
}
function createRouterQueue() {
    return (0, bull_config_1.createQueue)(exports.QUEUE_NAMES.ROUTER);
}
function createResultsQueue() {
    return (0, bull_config_1.createQueue)(exports.QUEUE_NAMES.RESULTS);
}
// Worker factories
function createResearcherWorker(processor) {
    return (0, bull_config_1.createWorker)(exports.QUEUE_NAMES.RESEARCHER, processor);
}
function createWriterWorker(processor) {
    return (0, bull_config_1.createWorker)(exports.QUEUE_NAMES.WRITER, processor);
}
function createCriticWorker(processor) {
    return (0, bull_config_1.createWorker)(exports.QUEUE_NAMES.CRITIC, processor);
}
function createRouterWorker(processor) {
    return (0, bull_config_1.createWorker)(exports.QUEUE_NAMES.ROUTER, processor);
}
function createResultsWorker(processor) {
    return (0, bull_config_1.createWorker)(exports.QUEUE_NAMES.RESULTS, processor);
}
// Scheduler factories
function createResearcherScheduler() {
    return (0, bull_config_1.createScheduler)(exports.QUEUE_NAMES.RESEARCHER);
}
function createWriterScheduler() {
    return (0, bull_config_1.createScheduler)(exports.QUEUE_NAMES.WRITER);
}
function createCriticScheduler() {
    return (0, bull_config_1.createScheduler)(exports.QUEUE_NAMES.CRITIC);
}
function createRouterScheduler() {
    return (0, bull_config_1.createScheduler)(exports.QUEUE_NAMES.ROUTER);
}
// Queue registry for easy access
class QueueRegistry {
    queues = new Map();
    register(name, queue) {
        this.queues.set(name, queue);
    }
    get(name) {
        return this.queues.get(name);
    }
    getAll() {
        return new Map(this.queues);
    }
    async closeAll() {
        const closePromises = Array.from(this.queues.values()).map(queue => queue.close());
        await Promise.all(closePromises);
        this.queues.clear();
    }
}
exports.QueueRegistry = QueueRegistry;
exports.queueRegistry = new QueueRegistry();
