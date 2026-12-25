import { z } from "zod";
import { date, pastDate, requiredString } from "../../utils/validation";

const administered = z.boolean({
  error: "The administered field must be true or false",
});

export const createImmunisationSchema = z.object({
  childId: requiredString("Child ID"),
  vaccineId: requiredString("Vaccine ID"),
  dueDate: date("Due date"),
  // The app records vaccines already given; send false to schedule one.
  administered: administered.default(true),
  administeredDate: pastDate("Date given").nullable().optional(),
});

export const updateImmunisationSchema = z
  .object({
    administered: administered.optional(),
    administeredDate: pastDate("Date given").nullable().optional(),
    dueDate: date("Due date").optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    "Please provide at least one field to update",
  );
