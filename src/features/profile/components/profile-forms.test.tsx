import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ChangePasswordForm } from "@/features/profile/components/change-password-form";
import { ProfileDetailsForm } from "@/features/profile/components/profile-details-form";
import { loadMessages } from "@/i18n/messages";

const enMessages = await loadMessages("en");

const mockRefresh = vi.fn();
const mockUpdateUser = vi.fn();
const mockChangePassword = vi.fn();
const mockToastAdd = vi.fn();

function resolveTranslation(
  namespace: string | undefined,
  key: string,
): string {
  const segments = [
    ...(namespace ? namespace.split(".") : []),
    ...key.split("."),
  ];
  let current: unknown = enMessages;

  for (const segment of segments) {
    if (typeof current === "object" && current !== null && segment in current) {
      current = (current as Record<string, unknown>)[segment];
    } else {
      return key;
    }
  }

  return typeof current === "string" ? current : key;
}

vi.mock("next-intl", () => ({
  useTranslations: (namespace?: string) => (key: string) =>
    resolveTranslation(namespace, key),
}));

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({
    refresh: mockRefresh,
  }),
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    updateUser: (...args: unknown[]) => mockUpdateUser(...args),
    changePassword: (...args: unknown[]) => mockChangePassword(...args),
  },
}));

vi.mock("@/components/ui/toast", () => ({
  toast: {
    add: (...args: unknown[]) => mockToastAdd(...args),
  },
}));

describe("Profile forms", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUpdateUser.mockResolvedValue({ data: { status: true } });
    mockChangePassword.mockResolvedValue({ data: { token: null } });
  });

  it("updates display name and avatar via Better Auth updateUser", async () => {
    render(
      <ProfileDetailsForm
        user={{
          id: "usr_1",
          name: "Ada Lovelace",
          email: "ada@example.com",
          emailVerified: true,
          image: null,
        }}
      />,
    );

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Ada King" },
    });
    fireEvent.change(screen.getByLabelText("Avatar URL"), {
      target: { value: "https://example.com/ada.png" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(mockUpdateUser).toHaveBeenCalledWith({
        name: "Ada King",
        image: "https://example.com/ada.png",
      });
    });
    expect(mockToastAdd).toHaveBeenCalledWith({
      type: "success",
      title: "Profile updated successfully.",
    });
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it("changes password via Better Auth changePassword", async () => {
    render(<ChangePasswordForm />);

    fireEvent.change(screen.getByLabelText("Current password"), {
      target: { value: "old-password-123" },
    });
    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "new-password-456" },
    });
    fireEvent.change(screen.getByLabelText("Confirm new password"), {
      target: { value: "new-password-456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update password" }));

    await waitFor(() => {
      expect(mockChangePassword).toHaveBeenCalledWith({
        currentPassword: "old-password-123",
        newPassword: "new-password-456",
        revokeOtherSessions: true,
      });
    });
    expect(mockToastAdd).toHaveBeenCalledWith({
      type: "success",
      title: "Password updated successfully.",
    });
  });
});
