import { z } from "zod";

export const requiredString = (label: string, max = 100) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} is too long`);

export const email = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Invalid email address"));

/** A date string that is not in the future (one day of slack for time zones). */
export const pastDate = (label: string) =>
  date(label).refine(
    (value) => value.getTime() <= Date.now() + 24 * 60 * 60 * 1000,
    `${label} cannot be in the future`,
  );

export const date = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date format")
    .transform((value) => new Date(value));

/** A positive number, sent either as a number or as a numeric string. */
export const measurement = (label: string) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && /^\s*-?\d+(\.\d+)?\s*$/.test(value)
        ? Number(value)
        : value,
    z
      .number({ error: `${label} must be a number` })
      .positive(`${label} must be greater than 0`)
      .max(1000, `${label} is too large`),
  );

/** Optional paging: without ?limit every row is returned, as before. */
export const pagination = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .transform(({ page, limit }) =>
    limit ? { skip: (page - 1) * limit, take: limit } : {},
  );

/** Optional free text; an empty string or null clears the stored value. */
export const clearableString = (label: string, max = 100) =>
  z
    .string({ error: `${label} must be text` })
    .trim()
    .max(max, `${label} is too long`)
    .nullable()
    .transform((value) => value || null)
    .optional();
