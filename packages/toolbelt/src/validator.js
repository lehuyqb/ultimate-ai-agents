"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommonSchemas = exports.SchemaBuilder = exports.DataSanitizer = exports.SchemaValidator = void 0;
const zod_1 = require("zod");
class SchemaValidator {
    static validate(schema, data) {
        try {
            const result = schema.safeParse(data);
            if (result.success) {
                return {
                    success: true,
                    data: result.data,
                };
            }
            else {
                return {
                    success: false,
                    errors: result.error.errors.map(e => `${e.path.join('.')}: ${e.message}`),
                    errorDetails: result.error,
                };
            }
        }
        catch (error) {
            return {
                success: false,
                errors: [`Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`],
            };
        }
    }
    static validateWithFallback(schema, data, fallback) {
        const result = this.validate(schema, data);
        return result.success ? result.data : fallback;
    }
    static createErrorResponse(errors) {
        return {
            error: 'Validation failed',
            details: errors,
        };
    }
    static formatZodError(error) {
        return error.errors
            .map(e => `${e.path.join('.')}: ${e.message}`)
            .join(', ');
    }
}
exports.SchemaValidator = SchemaValidator;
class DataSanitizer {
    static sanitizeString(value) {
        if (typeof value === 'string') {
            return value.trim();
        }
        if (typeof value === 'number' || typeof value === 'boolean') {
            return String(value);
        }
        return '';
    }
    static sanitizeNumber(value) {
        if (typeof value === 'number') {
            return value;
        }
        if (typeof value === 'string') {
            const parsed = parseFloat(value);
            return isNaN(parsed) ? 0 : parsed;
        }
        return 0;
    }
    static sanitizeBoolean(value) {
        if (typeof value === 'boolean') {
            return value;
        }
        if (typeof value === 'string') {
            return ['true', '1', 'yes', 'on'].includes(value.toLowerCase());
        }
        if (typeof value === 'number') {
            return value !== 0;
        }
        return false;
    }
    static sanitizeArray(value, itemSanitizer) {
        if (Array.isArray(value)) {
            return value.map(itemSanitizer);
        }
        return [];
    }
    static sanitizeObject(value, schema) {
        if (typeof value === 'object' && value !== null) {
            const result = {};
            for (const [key, sanitizer] of Object.entries(schema)) {
                result[key] = sanitizer(value[key]);
            }
            return result;
        }
        return {};
    }
}
exports.DataSanitizer = DataSanitizer;
class SchemaBuilder {
    static createOptionalSchema(schema) {
        return schema.optional();
    }
    static createNullableSchema(schema) {
        return schema.nullable();
    }
    static createLiteralSchema(value) {
        return zod_1.z.literal(value);
    }
}
exports.SchemaBuilder = SchemaBuilder;
// Common validation patterns
exports.CommonSchemas = {
    email: zod_1.z.string().email(),
    url: zod_1.z.string().url(),
    uuid: zod_1.z.string().uuid(),
    date: zod_1.z.string().datetime(),
    integer: zod_1.z.number().int(),
    positive: zod_1.z.number().positive(),
    nonNegative: zod_1.z.number().nonnegative(),
    stringMin: (min) => zod_1.z.string().min(min),
    stringMax: (max) => zod_1.z.string().max(max),
    stringLength: (length) => zod_1.z.string().length(length),
    arrayMin: (min) => zod_1.z.array(zod_1.z.any()).min(min),
    arrayMax: (max) => zod_1.z.array(zod_1.z.any()).max(max),
    arrayLength: (length) => zod_1.z.array(zod_1.z.any()).length(length),
};
