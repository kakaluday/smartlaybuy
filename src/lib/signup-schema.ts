import { z } from "zod";
import { dobError } from "@/lib/dob";

export const signupSchema = z
  .object({
    email: z.string().email("Enter a valid email"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    name: z.string().min(2, "Full name is required"),
    dateOfBirth: z.string().superRefine((value, ctx) => {
      const message = dobError(value);
      if (message) ctx.addIssue({ code: "custom", message });
    }),
    address: z.string().min(5, "Address is required"),
    // Optional so "same as above" can omit or send an empty delivery address.
    deliveryAddress: z.string().optional().default(""),
    homePhone: z.string().optional().default(""),
    mobilePhone: z.string().min(7, "Mobile phone is required"),
    idType: z.enum(["Drivers Licence", "Passport", "18+ Card", "Other"], {
      message: "Select an ID type",
    }),
    idNumber: z.string().min(3, "ID number is required"),
    acceptTerms: z.boolean().refine((v) => v === true, { message: "You must accept the Smartlaybuy agreement" }),
    acceptAge: z.boolean().refine((v) => v === true, { message: "You must confirm you are 18+" }),
    sameAsDelivery: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.sameAsDelivery) return;
    if (data.deliveryAddress.trim().length < 5) {
      ctx.addIssue({
        code: "custom",
        path: ["deliveryAddress"],
        message: "Delivery address is required",
      });
    }
  });

export type SignupInput = z.infer<typeof signupSchema>;

export function resolvedSignupDeliveryAddress(data: {
  sameAsDelivery: boolean;
  address: string;
  deliveryAddress: string;
}) {
  return (data.sameAsDelivery ? data.address : data.deliveryAddress).trim();
}
