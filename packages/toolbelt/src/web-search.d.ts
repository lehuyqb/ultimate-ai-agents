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
export declare class WebSearchTool {
    private allowedDomains;
    private rateLimitDelay;
    private lastRequestTime;
    constructor(options?: WebSearchOptions);
    private parseDomainAllowlist;
    private isDomainAllowed;
    private rateLimit;
    search(query: string, options?: WebSearchOptions): Promise<SearchResult[]>;
    scrapeContent(url: string): Promise<string>;
    searchAndScrape(query: string, options?: WebSearchOptions): Promise<SearchResult[]>;
}
export declare const SearchQuerySchema: z.ZodObject<{
    query: z.ZodString;
    maxResults: z.ZodDefault<z.ZodNumber>;
    scrapeContent: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    query: string;
    maxResults: number;
    scrapeContent: boolean;
}, {
    query: string;
    maxResults?: number | undefined;
    scrapeContent?: boolean | undefined;
}>;
export type SearchQuery = z.infer<typeof SearchQuerySchema>;
