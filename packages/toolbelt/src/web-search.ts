import axios from 'axios';
import * as cheerio from 'cheerio';
import { z } from 'zod';

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

export interface WebSearchOptions {
  maxResults?: number;
  allowedDomains?: string[];
  timeout?: number;
}

export class WebSearchTool {
  private allowedDomains: string[];
  private rateLimitDelay: number = 1000; // 1 second between requests
  private lastRequestTime: number = 0;

  constructor(options: WebSearchOptions = {}) {
    this.allowedDomains = options.allowedDomains || this.parseDomainAllowlist();
  }

  private parseDomainAllowlist(): string[] {
    const allowlist = process.env.DOMAIN_ALLOWLIST || 'wikipedia.org,arxiv.org,github.com,stackoverflow.com';
    return allowlist.split(',').map(domain => domain.trim());
  }

  private isDomainAllowed(url: string): boolean {
    try {
      const domain = new URL(url).hostname.toLowerCase();
      return this.allowedDomains.some(allowed => domain.includes(allowed));
    } catch {
      return false;
    }
  }

  private async rateLimit(): Promise<void> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    
    if (timeSinceLastRequest < this.rateLimitDelay) {
      await new Promise(resolve => setTimeout(resolve, this.rateLimitDelay - timeSinceLastRequest));
    }
    
    this.lastRequestTime = Date.now();
  }

  async search(query: string, options: WebSearchOptions = {}): Promise<SearchResult[]> {
    await this.rateLimit();

    const maxResults = options.maxResults || 5;
    const results: SearchResult[] = [];

    try {
      // TODO: Replace with actual search API (Google Custom Search, Bing, etc.)
      // For now, return mock results for demonstration
      const mockResults: SearchResult[] = [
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

    } catch (error) {
      console.error('Web search error:', error);
      throw new Error(`Search failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return results;
  }

  async scrapeContent(url: string): Promise<string> {
    if (!this.isDomainAllowed(url)) {
      throw new Error(`Domain not allowed: ${url}`);
    }

    await this.rateLimit();

    try {
      const response = await axios.get(url, {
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
    } catch (error) {
      console.error('Content scraping error:', error);
      throw new Error(`Failed to scrape content: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async searchAndScrape(query: string, options: WebSearchOptions = {}): Promise<SearchResult[]> {
    const searchResults = await this.search(query, options);
    
    // Scrape content for each result
    const enrichedResults = await Promise.all(
      searchResults.map(async (result) => {
        try {
          const content = await this.scrapeContent(result.url);
          return {
            ...result,
            snippet: content.substring(0, 500), // Truncate scraped content
          };
        } catch (error) {
          console.warn(`Failed to scrape ${result.url}:`, error);
          return result; // Return original result if scraping fails
        }
      })
    );

    return enrichedResults;
  }
}

// Zod schema for search validation
export const SearchQuerySchema = z.object({
  query: z.string().min(1).max(500),
  maxResults: z.number().min(1).max(20).default(5),
  scrapeContent: z.boolean().default(false),
});

export type SearchQuery = z.infer<typeof SearchQuerySchema>;
