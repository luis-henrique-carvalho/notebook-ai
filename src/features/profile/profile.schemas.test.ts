import { describe, expect, it } from "vitest";
import {
  createChangePasswordSchema,
  createProfileDetailsSchema,
  mapProfileErrorCode,
} from "@/features/profile/profile.schemas";

const validationMessages = {
  nameRequired: "Name must be at least 2 characters.",
  invalidImageUrl: "Enter a valid http or https URL.",
  currentPasswordRequired: "Current password is required.",
  passwordMin: "New password must be at least 8 characters.",
  passwordsMismatch: "The new passwords do not match.",
};

describe("profile schemas", () => {
  it("validates profile details with optional empty or http(s) avatar URL", () => {
    const schema = createProfileDetailsSchema(validationMessages);

    expect(schema.safeParse({ name: "Ada Lovelace", image: "" }).success).toBe(
      true,
    );
    expect(
      schema.safeParse({
        name: "Ada Lovelace",
        image: "https://example.com/ada.png",
      }).success,
    ).toBe(true);
    expect(
      schema.safeParse({
        name: "Ada Lovelace",
        image: "/api/storage/avatar/usr_1/avatar.png",
      }).success,
    ).toBe(true);
    expect(
      schema.safeParse({ name: "A", image: "ftp://bad.url" }).success,
    ).toBe(false);
  });

  it("validates password change payload and confirmation match", () => {
    const schema = createChangePasswordSchema(validationMessages);

    expect(
      schema.safeParse({
        currentPassword: "old-password-123",
        newPassword: "new-password-456",
        confirmPassword: "new-password-456",
        revokeOtherSessions: true,
      }).success,
    ).toBe(true);

    expect(
      schema.safeParse({
        currentPassword: "old-password-123",
        newPassword: "new-password-456",
        confirmPassword: "different-password",
        revokeOtherSessions: false,
      }).success,
    ).toBe(false);
  });

  it("maps Better Auth profile error codes with safe fallback", () => {
    expect(mapProfileErrorCode("INVALID_PASSWORD")).toBe("INVALID_PASSWORD");
    expect(mapProfileErrorCode("CREDENTIAL_ACCOUNT_NOT_FOUND")).toBe(
      "CREDENTIAL_ACCOUNT_NOT_FOUND",
    );
    expect(mapProfileErrorCode("UNKNOWN")).toBe("GENERIC");
    expect(mapProfileErrorCode(undefined)).toBe("GENERIC");
  });
});
