import { z } from 'zod';

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors?: string[];
  errorDetails?: z.ZodError;
}

export class SchemaValidator {
  static validate<T>(
    schema: z.ZodSchema<T>,
    data: unknown
  ): ValidationResult<T> {
    try {
      const result = schema.safeParse(data);
      
      if (result.success) {
        return {
          success: true,
          data: result.data,
        };
      } else {
        return {
          success: false,
          errors: result.error.errors.map(e => `${e.path.join('.')}: ${e.message}`),
          errorDetails: result.error,
        };
      }
    } catch (error) {
      return {
        success: false,
        errors: [`Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`],
      };
    }
  }

  static validateWithFallback<T>(
    schema: z.ZodSchema<T>,
    data: unknown,
    fallback: T
  ): T {
    const result = this.validate(schema, data);
    return result.success ? result.data! : fallback;
  }

  static createErrorResponse(errors: string[]): { error: string; details: string[] } {
    return {
      error: 'Validation failed',
      details: errors,
    };
  }

  static formatZodError(error: z.ZodError): string {
    return error.errors
      .map(e => `${e.path.join('.')}: ${e.message}`)
      .join(', ');
  }
}

export class DataSanitizer {
  static sanitizeString(value: unknown): string {
    if (typeof value === 'string') {
      return value.trim();
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }
    return '';
  }

  static sanitizeNumber(value: unknown): number {
    if (typeof value === 'number') {
      return value;
    }
    if (typeof value === 'string') {
      const parsed = parseFloat(value);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  }

  static sanitizeBoolean(value: unknown): boolean {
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

  static sanitizeArray<T>(value: unknown, itemSanitizer: (item: unknown) => T): T[] {
    if (Array.isArray(value)) {
      return value.map(itemSanitizer);
    }
    return [];
  }

  static sanitizeObject<T extends Record<string, any>>(
    value: unknown,
    schema: Record<keyof T, (val: unknown) => T[keyof T]>
  ): T {
    if (typeof value === 'object' && value !== null) {
      const result = {} as T;
      for (const [key, sanitizer] of Object.entries(schema)) {
        result[key as keyof T] = sanitizer((value as any)[key]);
      }
      return result;
    }
    return {} as T;
  }
}

export class SchemaBuilder {
  static createOptionalSchema<T>(schema: z.ZodSchema<T>): z.ZodOptional<z.ZodType<T>> {
    return schema.optional();
  }

  static createNullableSchema<T>(schema: z.ZodSchema<T>): z.ZodNullable<z.ZodType<T>> {
    return schema.nullable();
  }

  static createLiteralSchema<T extends string | number | boolean>(
    value: T
  ): z.ZodLiteral<T> {
    return z.literal(value);
  }
}

// Common validation patterns
export const CommonSchemas = {
  email: z.string().email(),
  url: z.string().url(),
  uuid: z.string().uuid(),
  date: z.string().datetime(),
  integer: z.number().int(),
  positive: z.number().positive(),
  nonNegative: z.number().nonnegative(),
  stringMin: (min: number) => z.string().min(min),
  stringMax: (max: number) => z.string().max(max),
  stringLength: (length: number) => z.string().length(length),
  arrayMin: (min: number) => z.array(z.any()).min(min),
  arrayMax: (max: number) => z.array(z.any()).max(max),
  arrayLength: (length: number) => z.array(z.any()).length(length),
} as const;
