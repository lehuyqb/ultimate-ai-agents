export interface MarkdownOptions {
    includeHeaders?: boolean;
    includeLinks?: boolean;
    includeLists?: boolean;
    maxLength?: number;
}
export declare class MarkdownFormatter {
    static formatText(text: string, options?: MarkdownOptions): string;
    private static addHeaders;
    private static formatLinks;
    private static formatLists;
    static createSummary(text: string, maxLength?: number): string;
    static extractKeyPoints(text: string, maxPoints?: number): string[];
    static createTable(headers: string[], rows: string[][]): string;
    static sanitizeForMarkdown(text: string): string;
}
