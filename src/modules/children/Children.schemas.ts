import { z } from "zod";
import { clearableString, pastDate, requiredString } from "../../utils/validation";

const genders = { male: "Male", female: "Female", other: "Other" } as const;

const gender = z
  .string({ error: "Gender is required" })
  .transform((value) => value.trim().toLowerCase())
  .pipe(
    z.enum(["male", "female", "other"], {
      error: "Gender must be Male, Female or Other",
    }),
  )
  .transform((value) => genders[value]);

export const createChildSchema = z.object({
  name: requiredString("Name"),
  dateOfBirth: pastDate("Date of birth"),
  gender,
  doctor: clearableString("Doctor"),
  hospital: clearableString("Hospital"),
});

export const updateChildSchema = createChildSchema
  .partial()
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    "Please provide at least one field to update",
  );
