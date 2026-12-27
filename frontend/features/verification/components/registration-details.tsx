"use client";

import { useId, type ReactNode } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import { Button } from "../../../components/shadcn/button";
import { Card } from "../../../components/shadcn/card";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "../../../components/shadcn/collapsible";
import { Input } from "../../../components/shadcn/input";
import {
	NativeSelect,
	NativeSelectOption,
} from "../../../components/shadcn/native-select";
import { Textarea } from "../../../components/shadcn/textarea";
import { languageNames, locales, type Locale } from "../../../lib/i18n/locales";
import { organizationCopy } from "../../../lib/i18n/organizations";
import {
	profileFields,
	type Profile,
} from "../../organizations/api/organizations";
import { registrationCopy } from "../registration-copy";

type ProfileField = (typeof profileFields)[number];
type RegistrationProfile = Pick<Profile, "kind" | "registration"> &
	Partial<Pick<Profile, ProfileField>>;
type ExtraField =
	| "first_name"
	| "last_name"
	| "gender"
	| "birth_date"
	| "preferred_language"
	| "about"
	| "public_latitude"
	| "public_longitude";
export type RegistrationDraft = Partial<
	Record<ProfileField | ExtraField, string>
>;
const details = [
	"first_name",
	"last_name",
	"display_name",
	"contact_phone",
	"business_type",
	"legal_name",
	"representative",
] as const;

type RequiredDetail = (typeof details)[number] | "location";

function registrationValue(
	profile: RegistrationProfile,
	changes: RegistrationDraft,
	key: keyof RegistrationDraft,
) {
	return (
		changes[key] ??
		(profileFields.some((field) => field === key)
			? profile[key as ProfileField]
			: profile.registration?.[key]) ??
		""
	);
}

export function missingRegistrationDetails(
	profile: RegistrationProfile,
	changes: RegistrationDraft,
	newChecklist: boolean,
) {
	const fields: RequiredDetail[] = [
		...(newChecklist ? (["first_name", "last_name"] as const) : []),
		"display_name",
		"contact_phone",
		"business_type",
		"legal_name",
	];
	if (profile.kind === "company") fields.push("representative");
	fields.push("location");
	return fields.filter(
		(key) => !registrationValue(profile, changes, key).trim(),
	);
}

export function registrationDetailLabel(locale: Locale, key: RequiredDetail) {
	const t = registrationCopy[locale];
	switch (key) {
		case "location":
			return t.privateLocation;
		case "display_name":
			return t.businessName;
		case "first_name":
		case "last_name":
			return t[key];
		default:
			return organizationCopy[locale][key];
	}
}

export function registrationPayload(
	profile: RegistrationProfile,
	changes: RegistrationDraft,
	version?: number,
) {
	const values = Object.fromEntries(
		profileFields.map((key) => [key, changes[key] ?? profile[key] ?? ""]),
	);
	const registration = Object.fromEntries(
		Object.entries(changes).filter(
			([key]) => !profileFields.some((item) => item === key),
		),
	);
	if ("public_latitude" in changes || "public_longitude" in changes) {
		registration.public_latitude = registrationValue(
			profile,
			changes,
			"public_latitude",
		);
		registration.public_longitude = registrationValue(
			profile,
			changes,
			"public_longitude",
		);
	}
	return {
		...values,
		...(version === undefined ? {} : { version }),
		registration: {
			...registration,
			...("birth_date" in registration && !registration.birth_date
				? { birth_date: null }
				: {}),
		},
	};
}

export function RegistrationDetails({
	locale,
	profile,
	changes,
	disabled,
	onChange,
	sellerType,
	documents,
	missingDetails = [],
}: {
	locale: Locale;
	profile: RegistrationProfile;
	changes: RegistrationDraft;
	disabled: boolean;
	onChange: (changes: RegistrationDraft) => void;
	sellerType?: ReactNode;
	documents?: ReactNode;
	missingDetails?: readonly RequiredDetail[];
}) {
	const id = useId();
	const t = registrationCopy[locale];
	const value = (key: keyof RegistrationDraft) =>
		registrationValue(profile, changes, key);
	function field(
		key:
			| (typeof details)[number]
			| "birth_date"
			| "location"
			| "public_latitude"
			| "public_longitude",
		label: string,
	) {
		const type =
			key === "birth_date" ? "date" : key === "contact_phone" ? "tel" : "text";
		const missing = missingDetails.some((item) => item === key);
		return (
			<div key={key} className="grid min-w-0 gap-1.5">
				<label htmlFor={`${id}-${key}`} className="text-sm font-medium">
					{label}
				</label>
				<Input
					id={`${id}-${key}`}
					aria-required={key === "location" || undefined}
					aria-invalid={missing || undefined}
					aria-describedby={
						[
							key === "location" && `${id}-location-help`,
							missing && `${id}-${key}-error`,
						]
							.filter(Boolean)
							.join(" ") || undefined
					}
					type={type}
					dir={key.startsWith("public_") || type === "tel" ? "ltr" : undefined}
					inputMode={key.startsWith("public_") ? "decimal" : undefined}
					maxLength={
						key === "location"
							? 500
							: key === "contact_phone"
								? 40
								: key.startsWith("public_")
									? 20
									: key.endsWith("name") &&
											key !== "legal_name" &&
											key !== "display_name"
										? 75
										: key === "business_type" || key === "display_name"
											? 150
											: 200
					}
					value={value(key)}
					onChange={(event) => onChange({ [key]: event.target.value })}
				/>
				{key === "location" && (
					<p id={`${id}-location-help`} className="m-0 text-xs text-muted">
						{t.privateLocationHelp}
					</p>
				)}
				{missing && (
					<p id={`${id}-${key}-error`} className="m-0 text-xs text-danger">
						{t.requiredField}
					</p>
				)}
			</div>
		);
	}
	function locationRow(label: string, filled: boolean, children: ReactNode) {
		return (
			<Collapsible className="space-y-2 py-2.5">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<span className="text-sm font-medium">{label}</span>
					<CollapsibleTrigger asChild>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={disabled}
							aria-label={`${filled ? t.editLocation : t.setLocation} · ${label}`}
						>
							<MapPin className="size-4" aria-hidden="true" />
							{filled ? t.editLocation : t.setLocation}
						</Button>
					</CollapsibleTrigger>
				</div>
				<CollapsibleContent>{children}</CollapsibleContent>
			</Collapsible>
		);
	}
	return (
		<div className="grid items-stretch gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
			<Card className="min-w-0 gap-4 border-border p-4 shadow-none sm:p-5">
				{sellerType}
				<fieldset
					disabled={disabled}
					className="m-0 min-w-0 space-y-4 border-0 p-0"
				>
					<legend className="sr-only">{t.title}</legend>
					<div className="grid gap-3 sm:grid-cols-2">
						{details.map(
							(key) =>
								(key !== "representative" || profile.kind === "company") &&
								field(key, registrationDetailLabel(locale, key)),
						)}
					</div>
					<Collapsible className="border-t border-border pt-2">
						<CollapsibleTrigger asChild>
							<Button
								type="button"
								variant="ghost"
								size="sm"
								className="group w-full justify-between px-0 font-semibold"
							>
								{t.additional}
								<ChevronDown
									className="size-4 group-data-[state=open]:rotate-180"
									aria-hidden="true"
								/>
							</Button>
						</CollapsibleTrigger>
						<CollapsibleContent className="grid gap-3 pt-3 sm:grid-cols-2">
							{field("birth_date", t.birth_date)}

							<div className="grid min-w-0 gap-1.5">
								<label htmlFor={`${id}-gender`} className="text-sm font-medium">
									{t.gender}
								</label>
								<NativeSelect
									id={`${id}-gender`}
									value={value("gender")}
									onChange={(event) => onChange({ gender: event.target.value })}
								>
									<NativeSelectOption value="">—</NativeSelectOption>
									{(
										[
											["female", t.woman],
											["male", t.man],
											["other", t.other],
											["prefer_not_to_say", t.undisclosed],
										] as const
									).map(([key, label]) => (
										<NativeSelectOption key={key} value={key}>
											{label}
										</NativeSelectOption>
									))}
								</NativeSelect>
							</div>
							<div className="grid min-w-0 gap-1.5">
								<label
									htmlFor={`${id}-language`}
									className="text-sm font-medium"
								>
									{t.preferred_language}
								</label>
								<NativeSelect
									id={`${id}-language`}
									value={value("preferred_language")}
									onChange={(event) =>
										onChange({ preferred_language: event.target.value })
									}
								>
									<NativeSelectOption value="">—</NativeSelectOption>
									{locales.map((key) => (
										<NativeSelectOption key={key} value={key}>
											{languageNames[key]}
										</NativeSelectOption>
									))}
								</NativeSelect>
							</div>
							<div className="grid gap-1.5 sm:col-span-2">
								<label htmlFor={`${id}-about`} className="text-sm font-medium">
									{t.about}
								</label>
								<Textarea
									id={`${id}-about`}
									rows={3}
									maxLength={2000}
									value={value("about")}
									onChange={(event) => onChange({ about: event.target.value })}
								/>
							</div>
						</CollapsibleContent>
					</Collapsible>
				</fieldset>
			</Card>
			<Card className="min-w-0 gap-4 border-border p-4 shadow-none sm:p-5">
				<section aria-labelledby={`${id}-locations`}>
					<h2 id={`${id}-locations`} className="m-0 text-base font-semibold">
						{t.locations}
					</h2>
					<div className="mt-2 divide-y divide-border">
						{locationRow(
							t.publicPin,
							!!(value("public_latitude") && value("public_longitude")),
							<fieldset
								disabled={disabled}
								className="m-0 min-w-0 space-y-2 border-0 p-0"
							>
								<p className="m-0 text-xs text-muted">{t.coordinates}</p>
								<div className="grid gap-3 sm:grid-cols-2">
									{field("public_latitude", t.public_latitude)}
									{field("public_longitude", t.public_longitude)}
								</div>
								<a
									href="https://www.openstreetmap.org/#map=6/34.6/66.0"
									target="_blank"
									rel="noopener noreferrer"
									className="text-sm text-action"
								>
									{t.openMap}
								</a>
							</fieldset>,
						)}
						<fieldset
							disabled={disabled}
							className="m-0 min-w-0 border-0 p-0 pt-3"
						>
							<legend className="sr-only">{t.privateLocation}</legend>
							{field("location", t.privateLocation)}
						</fieldset>
					</div>
				</section>
				{documents && (
					<div className="border-t border-border pt-4">{documents}</div>
				)}
			</Card>
		</div>
	);
}
