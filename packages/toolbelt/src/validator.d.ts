import { z } from 'zod';
export interface ValidationResult<T> {
    success: boolean;
    data?: T;
    errors?: string[];
    errorDetails?: z.ZodError;
}
export declare class SchemaValidator {
    static validate<T>(schema: z.ZodSchema<T>, data: unknown): ValidationResult<T>;
    static validateWithFallback<T>(schema: z.ZodSchema<T>, data: unknown, fallback: T): T;
    static createErrorResponse(errors: string[]): {
        error: string;
        details: string[];
    };
    static formatZodError(error: z.ZodError): string;
}
export declare class DataSanitizer {
    static sanitizeString(value: unknown): string;
    static sanitizeNumber(value: unknown): number;
    static sanitizeBoolean(value: unknown): boolean;
    static sanitizeArray<T>(value: unknown, itemSanitizer: (item: unknown) => T): T[];
    static sanitizeObject<T extends Record<string, any>>(value: unknown, schema: Record<keyof T, (val: unknown) => T[keyof T]>): T;
}
export declare class SchemaBuilder {
    static createOptionalSchema<T>(schema: z.ZodSchema<T>): z.ZodOptional<z.ZodType<T>>;
    static createNullableSchema<T>(schema: z.ZodSchema<T>): z.ZodNullable<z.ZodType<T>>;
    static createLiteralSchema<T extends string | number | boolean>(value: T): z.ZodLiteral<T>;
}
export declare const CommonSchemas: {
    readonly email: z.ZodString;
    readonly url: z.ZodString;
    readonly uuid: z.ZodString;
    readonly date: z.ZodString;
    readonly integer: z.ZodNumber;
    readonly positive: z.ZodNumber;
    readonly nonNegative: z.ZodNumber;
    readonly stringMin: (min: number) => z.ZodString;
    readonly stringMax: (max: number) => z.ZodString;
    readonly stringLength: (length: number) => z.ZodString;
    readonly arrayMin: (min: number) => z.ZodArray<z.ZodAny, "many">;
    readonly arrayMax: (max: number) => z.ZodArray<z.ZodAny, "many">;
    readonly arrayLength: (length: number) => z.ZodArray<z.ZodAny, "many">;
};
