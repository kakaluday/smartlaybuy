import { z } from "zod";

export const profileUpdateSchema = z.object({
  name: z.string().min(2, "Full name is required"),
  address: z.string().min(5, "Address is required"),
  deliveryAddress: z.string().min(5, "Delivery address is required"),
  homePhone: z.string().optional().default(""),
  mobilePhone: z.string().min(7, "Mobile phone is required"),
  sameAsDelivery: z.boolean().optional().default(false),
  dateOfBirth: z.string().optional(),
  idType: z.string().optional(),
  idNumber: z.string().optional(),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
