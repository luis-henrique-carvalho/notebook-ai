"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircleIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import {
  createProfileDetailsSchema,
  mapProfileErrorCode,
  type ProfileDetailsInput,
} from "@/features/profile/profile.schemas";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "@/lib/auth-client";
import type { SessionUser } from "@/lib/session.types";

/**
 * Form allowing the signed-in user to update display name and avatar URL via Better Auth.
 */
export function ProfileDetailsForm({ user }: { user: SessionUser }) {
  const router = useRouter();
  const t = useTranslations("Profile.details");
  const tErrors = useTranslations("Profile.errors");
  const [serverError, setServerError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      createProfileDetailsSchema({
        nameRequired: tErrors("nameRequired"),
        invalidImageUrl: tErrors("invalidImageUrl"),
      }),
    [tErrors],
  );

  const form = useForm<ProfileDetailsInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user.name,
      image: user.image ?? "",
    },
  });

  async function onSubmit(values: ProfileDetailsInput) {
    setServerError(null);

    try {
      const response = await authClient.updateUser({
        name: values.name.trim(),
        image: values.image.trim() || null,
      });

      if (response.error) {
        setServerError(tErrors(mapProfileErrorCode(response.error.code)));
        return;
      }

      toast.add({
        type: "success",
        title: t("successToast"),
      });
      router.refresh();
    } catch {
      setServerError(tErrors("GENERIC"));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {serverError ? (
              <Alert variant="destructive">
                <AlertCircleIcon aria-hidden="true" />
                <AlertTitle>{serverError}</AlertTitle>
                <AlertDescription>{t("description")}</AlertDescription>
              </Alert>
            ) : null}

            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="profile-name">
                    {t("nameLabel")}
                  </FieldLabel>
                  <Input
                    {...field}
                    id="profile-name"
                    type="text"
                    autoComplete="name"
                    placeholder={t("namePlaceholder")}
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid ? (
                    <FieldError errors={[fieldState.error]} />
                  ) : null}
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="image"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="profile-image">
                    {t("imageLabel")}
                  </FieldLabel>
                  <Input
                    {...field}
                    id="profile-image"
                    type="url"
                    placeholder={t("imagePlaceholder")}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldDescription>{t("imageHint")}</FieldDescription>
                  {fieldState.invalid ? (
                    <FieldError errors={[fieldState.error]} />
                  ) : null}
                </Field>
              )}
            />

            <Button
              type="submit"
              className="w-fit"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? (
                <Spinner data-icon="inline-start" />
              ) : null}
              <span>
                {form.formState.isSubmitting
                  ? t("savingButton")
                  : t("submitButton")}
              </span>
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
