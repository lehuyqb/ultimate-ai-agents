"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MarkdownFormatter = void 0;
class MarkdownFormatter {
    static formatText(text, options = {}) {
        const { includeHeaders = true, includeLinks = true, includeLists = true, maxLength, } = options;
        let formatted = text;
        if (includeHeaders) {
            formatted = this.addHeaders(formatted);
        }
        if (includeLinks) {
            formatted = this.formatLinks(formatted);
        }
        if (includeLists) {
            formatted = this.formatLists(formatted);
        }
        if (maxLength && formatted.length > maxLength) {
            formatted = formatted.substring(0, maxLength) + '...';
        }
        return formatted;
    }
    static addHeaders(text) {
        // Add headers to sections that look like titles
        const lines = text.split('\n');
        const formattedLines = lines.map((line, index) => {
            const trimmed = line.trim();
            // Skip empty lines
            if (!trimmed)
                return line;
            // If line ends with colon and is short, make it a header
            if (trimmed.endsWith(':') && trimmed.length < 50) {
                return `## ${trimmed}`;
            }
            // If line is all caps and short, make it a header
            if (trimmed === trimmed.toUpperCase() && trimmed.length < 30) {
                return `## ${trimmed}`;
            }
            return line;
        });
        return formattedLines.join('\n');
    }
    static formatLinks(text) {
        // Convert URLs to markdown links
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        return text.replace(urlRegex, (url) => {
            try {
                const domain = new URL(url).hostname;
                return `[${domain}](${url})`;
            }
            catch {
                return url;
            }
        });
    }
    static formatLists(text) {
        const lines = text.split('\n');
        const formattedLines = lines.map((line) => {
            const trimmed = line.trim();
            // Convert dash lists to markdown
            if (trimmed.startsWith('- ')) {
                return trimmed;
            }
            // Convert numbered lists
            if (/^\d+\.\s/.test(trimmed)) {
                return trimmed;
            }
            // Convert bullet points
            if (trimmed.startsWith('• ')) {
                return `- ${trimmed.substring(2)}`;
            }
            return line;
        });
        return formattedLines.join('\n');
    }
    static createSummary(text, maxLength = 200) {
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
        let summary = '';
        for (const sentence of sentences) {
            const trimmed = sentence.trim();
            if (summary.length + trimmed.length + 1 <= maxLength) {
                summary += (summary ? ' ' : '') + trimmed;
            }
            else {
                break;
            }
        }
        return summary + (summary.length < text.length ? '...' : '');
    }
    static extractKeyPoints(text, maxPoints = 5) {
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
        const keyPoints = [];
        for (const sentence of sentences) {
            const trimmed = sentence.trim();
            // Look for sentences that might be key points
            if (trimmed.includes('important') ||
                trimmed.includes('key') ||
                trimmed.includes('main') ||
                trimmed.includes('primary') ||
                trimmed.includes('essential') ||
                trimmed.startsWith('The') ||
                trimmed.startsWith('This') ||
                trimmed.startsWith('It')) {
                keyPoints.push(trimmed);
                if (keyPoints.length >= maxPoints)
                    break;
            }
        }
        return keyPoints;
    }
    static createTable(headers, rows) {
        if (!headers.length || !rows.length)
            return '';
        const table = [];
        // Add headers
        table.push(`| ${headers.join(' | ')} |`);
        table.push(`| ${headers.map(() => '---').join(' | ')} |`);
        // Add rows
        for (const row of rows) {
            const paddedRow = row.map(cell => cell || '');
            table.push(`| ${paddedRow.join(' | ')} |`);
        }
        return table.join('\n');
    }
    static sanitizeForMarkdown(text) {
        return text
            .replace(/[<>]/g, '') // Remove angle brackets
            .replace(/[&]/g, '&amp;') // Escape ampersands
            .replace(/\n{3,}/g, '\n\n') // Limit consecutive newlines
            .trim();
    }
}
exports.MarkdownFormatter = MarkdownFormatter;
