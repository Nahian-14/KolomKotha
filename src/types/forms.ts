export type FieldError = "required" | "invalidEmail" | "tooLong" | "invalid";

export type FormState = {
  status: "idle" | "success" | "error";
  /** A form-level problem. */
  error?: "invalid" | "rateLimited" | "serverError" | "unavailable";
  /** Per-field problems, mapped to translated messages in the client. */
  fields?: Partial<Record<string, FieldError>>;
};

export const initialFormState: FormState = { status: "idle" };
