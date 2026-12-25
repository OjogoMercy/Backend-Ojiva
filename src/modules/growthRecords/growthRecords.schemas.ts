import { z } from "zod";
import {
  measurement,
  pastDate,
  requiredString,
} from "../../utils/validation";

export const createRecordSchema = z.object({
  childId: requiredString("Child ID"),
  height: measurement("Height"),
  weight: measurement("Weight"),
  date: pastDate("Date").optional(),
});

export const updateRecordSchema = createRecordSchema
  .omit({ childId: true })
  .partial()
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    "Please provide at least one field to update",
  );
