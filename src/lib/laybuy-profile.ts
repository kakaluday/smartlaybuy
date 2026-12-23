export type LaybuyProfileFields = {
  name?: string | null;
  email?: string | null;
  dateOfBirth?: string | null;
  address?: string | null;
  deliveryAddress?: string | null;
  mobilePhone?: string | null;
  idType?: string | null;
  idNumber?: string | null;
};

/** Fields required by signup-schema that must be present before laybuy checkout. */
export function missingLaybuyProfileFields(user: LaybuyProfileFields) {
  const missing: string[] = [];
  if (!user.name || user.name.trim().length < 2) missing.push("full name");
  if (!user.email || !user.email.trim()) missing.push("email");
  if (!user.dateOfBirth || !user.dateOfBirth.trim()) missing.push("date of birth");
  if (!user.address || user.address.trim().length < 5) missing.push("address");
  if (!user.deliveryAddress || user.deliveryAddress.trim().length < 5) missing.push("delivery address");
  if (!user.mobilePhone || user.mobilePhone.trim().length < 7) missing.push("mobile phone");
  if (!user.idType || !user.idType.trim()) missing.push("ID type");
  if (!user.idNumber || user.idNumber.trim().length < 3) missing.push("ID number");
  return missing;
}

export function isLaybuyProfileComplete(user: LaybuyProfileFields) {
  return missingLaybuyProfileFields(user).length === 0;
}
