"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import { MEMBERSHIP_STATUSES, OCCUPATIONS } from "@/lib/members/filters";

import { type EditFormState, updateMember } from "./actions";

type Option = { value: string; label: string };

export type MemberFormValues = {
  salutation: string;
  first_name: string;
  full_name_en: string;
  full_name_hi: string;
  father_or_husband_name_en: string;
  father_or_husband_name_hi: string;
  relation_type: string;
  gender: string;
  date_of_birth: string;
  gotra_id: string;
  native_village_id: string;
  occupation_type: string;
  membership_status: string;
  admitted_on: string;
  is_outstation: boolean;
  rrs_numbers: string;
  primary_rrs_no: string;
  verification_status: string;
  directory_consent: string;
};

export function MemberForm({
  memberId,
  locale,
  values: initialValues,
  gotras,
  villages,
  isAdmin,
}: {
  memberId: string;
  locale: string;
  values: MemberFormValues;
  gotras: Option[];
  villages: Option[];
  isAdmin: boolean;
}) {
  const t = useTranslations("edit");
  const tf = useTranslations("member.fields");
  const tm = useTranslations("member");
  const tAuth = useTranslations("auth");
  const [state, action, pending] = useActionState<EditFormState, FormData>(
    updateMember.bind(null, memberId),
    {},
  );
  const values = { ...initialValues, ...(state.values as Partial<MemberFormValues> | undefined) };
  const err = (field: string) => state.fieldErrors?.[field];
  const errText = (field: string) => {
    const key = err(field);
    return key ? t(key as "invalid") : null;
  };

  const text = (name: keyof MemberFormValues, label: string, props: React.ComponentProps<"input"> = {}) => (
    <div className="space-y-1">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        defaultValue={values[name] as string}
        aria-invalid={err(name) ? true : undefined}
        aria-describedby={err(name) ? `${name}-error` : undefined}
        {...props}
      />
      {props.title ? <p className="text-muted-foreground text-xs">{props.title}</p> : null}
      {errText(name) ? (
        <p id={`${name}-error`} className="text-destructive text-sm">
          {errText(name)}
        </p>
      ) : null}
    </div>
  );

  const select = (
    name: keyof MemberFormValues,
    label: string,
    options: Option[],
    {
      allowEmpty = true,
      disabled = false,
      help,
    }: { allowEmpty?: boolean; disabled?: boolean; help?: string } = {},
  ) => (
    <div className="space-y-1">
      <Label htmlFor={name}>{label}</Label>
      <NativeSelect
        id={name}
        name={name}
        defaultValue={values[name] as string}
        disabled={disabled}
        aria-invalid={err(name) ? true : undefined}
      >
        {allowEmpty ? <option value="">{tm("notSet")}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </NativeSelect>
      {/* A disabled select is not submitted; keep the current value. */}
      {disabled ? <input type="hidden" name={name} value={values[name] as string} /> : null}
      {help ? <p className="text-muted-foreground text-xs">{help}</p> : null}
      {errText(name) ? <p className="text-destructive text-sm">{errText(name)}</p> : null}
    </div>
  );

  const consentValues: ("none" | "offline" | "withdrawn" | "given")[] = ["none", "offline", "withdrawn"];
  if (values.directory_consent === "given") consentValues.push("given");
  const consentOptions = consentValues.map((c) => ({ value: c, label: tm(`consent.${c}`) }));
  const verificationOptions = (["unverified", "member-confirmed", "committee-verified"] as const)
    .filter((v) => isAdmin || v !== "committee-verified" || values.verification_status === v)
    .map((v) => ({ value: v, label: tm(`verification.${v}`) }));

  return (
    // Re-mount after each failed save so every field (selects too) shows what was typed.
    <form key={JSON.stringify(state.values ?? null)} action={action} className="space-y-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      {state.error ? (
        <Alert variant={state.error === "noChanges" ? "default" : "destructive"}>
          <AlertDescription>
            {state.error === "genericError" ? tAuth("genericError") : t(state.error as "forbidden")}
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("sectionIdentity")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {text("salutation", tf("salutation"), { maxLength: 20 })}
          {text("first_name", tf("firstName"), { maxLength: 60 })}
          {text("full_name_en", tf("fullNameEn"), { required: true, maxLength: 120 })}
          {text("full_name_hi", tf("fullNameHi"), { maxLength: 120, lang: "hi" })}
          {select("relation_type", tf("relationType"), [
            { value: "S/O", label: tm("relation.so") },
            { value: "D/O", label: tm("relation.do") },
            { value: "W/O", label: tm("relation.wo") },
          ])}
          {select("gender", tf("gender"), [
            { value: "male", label: tm("gender.male") },
            { value: "female", label: tm("gender.female") },
            { value: "other", label: tm("gender.other") },
          ])}
          {text("father_or_husband_name_en", tf("fatherEn"), { maxLength: 120 })}
          {text("father_or_husband_name_hi", tf("fatherHi"), { maxLength: 120, lang: "hi" })}
          {text("date_of_birth", tf("dateOfBirth"), { type: "date" })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("sectionOrigin")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {select("gotra_id", tf("gotra"), gotras)}
          {select("native_village_id", tf("village"), villages)}
          {select(
            "occupation_type",
            tf("occupation"),
            OCCUPATIONS.map((o) => ({ value: o, label: tm(`occupation.${o}`) })),
          )}
          <div className="flex min-h-11 items-center gap-3 self-end">
            <input
              id="is_outstation"
              name="is_outstation"
              type="checkbox"
              defaultChecked={Boolean(values.is_outstation)}
              className="size-5"
            />
            <Label htmlFor="is_outstation">{tf("outstation")}</Label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("sectionMembership")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {select(
            "membership_status",
            tf("membershipStatus"),
            MEMBERSHIP_STATUSES.map((s) => ({ value: s, label: tm(`status.${s}`) })),
            { allowEmpty: false },
          )}
          {text("admitted_on", tf("admittedOn"), { type: "date" })}
          {text("rrs_numbers", tf("rrsNumbers"), { title: t("rrsHelp"), inputMode: "text" })}
          {text("primary_rrs_no", tf("primaryRrsNo"), { title: t("primaryHelp") })}
          {select("verification_status", tf("verification"), verificationOptions, { allowEmpty: false })}
          {select("directory_consent", tf("directoryConsent"), consentOptions, {
            allowEmpty: false,
            disabled: !isAdmin,
            help: isAdmin ? undefined : t("adminOnly"),
          })}
          {isAdmin ? (
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="consent_note">{t("consentNote")}</Label>
              <Textarea
                id="consent_note"
                name="consent_note"
                rows={2}
                maxLength={500}
                defaultValue={(state.values?.consent_note as string | undefined) ?? ""}
                aria-invalid={err("consent_note") ? true : undefined}
              />
              <p className="text-muted-foreground text-xs">{t("consentNoteHelp")}</p>
              {errText("consent_note") ? (
                <p className="text-destructive text-sm">{errText("consent_note")}</p>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <p className="text-muted-foreground text-sm">{t("auditNote")}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending} className="min-h-11">
          {pending ? t("saving") : t("save")}
        </Button>
        <Link
          href={`/admin/members/${memberId}`}
          className="hover:bg-muted inline-flex min-h-11 items-center rounded-md border px-4 text-sm"
        >
          {t("cancel")}
        </Link>
      </div>
    </form>
  );
}
