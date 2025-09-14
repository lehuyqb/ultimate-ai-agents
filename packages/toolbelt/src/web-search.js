"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SearchQuerySchema = exports.WebSearchTool = void 0;
const axios_1 = __importDefault(require("axios"));
const cheerio = __importStar(require("cheerio"));
const zod_1 = require("zod");
class WebSearchTool {
    allowedDomains;
    rateLimitDelay = 1000; // 1 second between requests
    lastRequestTime = 0;
    constructor(options = {}) {
        this.allowedDomains = options.allowedDomains || this.parseDomainAllowlist();
    }
    parseDomainAllowlist() {
        const allowlist = process.env.DOMAIN_ALLOWLIST || 'wikipedia.org,arxiv.org,github.com,stackoverflow.com';
        return allowlist.split(',').map(domain => domain.trim());
    }
    isDomainAllowed(url) {
        try {
            const domain = new URL(url).hostname.toLowerCase();
            return this.allowedDomains.some(allowed => domain.includes(allowed));
        }
        catch {
            return false;
        }
    }
    async rateLimit() {
        const now = Date.now();
        const timeSinceLastRequest = now - this.lastRequestTime;
        if (timeSinceLastRequest < this.rateLimitDelay) {
            await new Promise(resolve => setTimeout(resolve, this.rateLimitDelay - timeSinceLastRequest));
        }
        this.lastRequestTime = Date.now();
    }
    async search(query, options = {}) {
        await this.rateLimit();
        const maxResults = options.maxResults || 5;
        const results = [];
        try {
            // TODO: Replace with actual search API (Google Custom Search, Bing, etc.)
            // For now, return mock results for demonstration
            const mockResults = [
                {
                    title: `Search result for: ${query}`,
                    url: `https://example.com/search?q=${encodeURIComponent(query)}`,
                    snippet: `This is a mock search result for the query: "${query}". In a real implementation, this would contain actual search results from a search engine API.`,
                    source: 'example.com',
                },
                {
                    title: `Another result for: ${query}`,
                    url: `https://wikipedia.org/wiki/${encodeURIComponent(query)}`,
                    snippet: `Wikipedia article about ${query}. This demonstrates how the domain allowlist would work in practice.`,
                    source: 'wikipedia.org',
                },
            ];
            // Filter by allowed domains and limit results
            const filteredResults = mockResults
                .filter(result => this.isDomainAllowed(result.url))
                .slice(0, maxResults);
            results.push(...filteredResults);
        }
        catch (error) {
            console.error('Web search error:', error);
            throw new Error(`Search failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
        return results;
    }
    async scrapeContent(url) {
        if (!this.isDomainAllowed(url)) {
            throw new Error(`Domain not allowed: ${url}`);
        }
        await this.rateLimit();
        try {
            const response = await axios_1.default.get(url, {
                timeout: 10000,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (compatible; UltimateAI/1.0)',
                },
            });
            const $ = cheerio.load(response.data);
            // Remove script and style elements
            $('script, style').remove();
            // Extract text content
            const text = $('body').text()
                .replace(/\s+/g, ' ')
                .trim()
                .substring(0, 5000); // Limit to 5000 characters
            return text;
        }
        catch (error) {
            console.error('Content scraping error:', error);
            throw new Error(`Failed to scrape content: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    async searchAndScrape(query, options = {}) {
        const searchResults = await this.search(query, options);
        // Scrape content for each result
        const enrichedResults = await Promise.all(searchResults.map(async (result) => {
            try {
                const content = await this.scrapeContent(result.url);
                return {
                    ...result,
                    snippet: content.substring(0, 500), // Truncate scraped content
                };
            }
            catch (error) {
                console.warn(`Failed to scrape ${result.url}:`, error);
                return result; // Return original result if scraping fails
            }
        }));
        return enrichedResults;
    }
}
exports.WebSearchTool = WebSearchTool;
// Zod schema for search validation
exports.SearchQuerySchema = zod_1.z.object({
    query: zod_1.z.string().min(1).max(500),
    maxResults: zod_1.z.number().min(1).max(20).default(5),
    scrapeContent: zod_1.z.boolean().default(false),
});
