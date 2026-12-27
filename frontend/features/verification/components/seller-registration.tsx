"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { LockKeyhole, Upload } from "lucide-react";
import { Button } from "../../../components/shadcn/button";
import { Input } from "../../../components/shadcn/input";
import type { Locale } from "../../../lib/i18n/locales";
import { organizationCopy } from "../../../lib/i18n/organizations";
import { sellerHref } from "../../../lib/routes/account-routes";
import {
	orgRequest,
	type Application,
	type Profile,
} from "../../organizations/api/organizations";
import { registrationCopy } from "../registration-copy";
import {
	missingRegistrationDetails,
	RegistrationDetails,
	registrationPayload,
	type RegistrationDraft,
} from "./registration-details";

const checklist = {
	individual: ["seller_photo", "identity"],
	company: ["workplace_photo", "representative_identity", "business_license"],
} as const;
type Kind = keyof typeof checklist;

export function SellerRegistration({
	locale,
	disabled,
	hasIndividual,
	create,
	onDirtyChange,
}: {
	locale: Locale;
	disabled: boolean;
	hasIndividual: boolean;
	create: (data: Record<string, unknown>) => Promise<Profile | undefined>;
	onDirtyChange: (dirty: boolean) => void;
}) {
	const id = useId();
	const router = useRouter();
	const t = registrationCopy[locale];
	const org = organizationCopy[locale];
	const [choice, setKind] = useState<Kind>("individual");
	const kind = hasIndividual ? "company" : choice;
	const [changes, setChanges] = useState<RegistrationDraft>({});
	const [files, setFiles] = useState<Record<string, File | undefined>>({});
	const [busy, setBusy] = useState(false);
	const [showMissing, setShowMissing] = useState(false);
	const running = useRef(false);
	const categories = checklist[kind];
	const missingDetails = missingRegistrationDetails({ kind }, changes, true);
	const dirty =
		Object.values(changes).some(Boolean) || Object.values(files).some(Boolean);
	useEffect(() => {
		onDirtyChange(dirty || busy);
	}, [dirty, busy, onDirtyChange]);
	useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

	async function finish(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (running.current || disabled || !changes.display_name?.trim()) return;
		const submit =
			(event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
			"submit";
		const chosen = categories.flatMap((key) => {
			const file = files[key];
			return file ? [{ key, file }] : [];
		});
		if (
			submit &&
			(chosen.length !== categories.length || missingDetails.length)
		) {
			setShowMissing(true);
			toast.error(t.submitMissing);
			return;
		}
		running.current = true;
		setBusy(true);
		let profile: Profile | undefined;
		try {
			const payload = registrationPayload({ kind }, changes);
			profile = await create({ ...payload, kind });
			if (!profile) return;

			const base = `verification/seller/profiles/${profile.id}/`;
			if (chosen.length || submit) {
				let current = (await orgRequest<Application>(base + "application/"))
					.current;
				for (const { key, file } of chosen) {
					const body = new FormData();
					body.set("version", String(current.version));
					body.set("category", key);
					body.set("file", file);
					await orgRequest(base + "evidence/", body);
					current = (await orgRequest<Application>(base + "application/"))
						.current;
				}
				if (submit)
					await orgRequest(base + "application/", {
						action: "submit",
						version: current.version,
					});
			}
			toast.success(submit ? t.pending : org.saved);
		} catch {
			toast.error(org.failed);
		} finally {
			if (profile) {
				setChanges({});
				setFiles({});
				onDirtyChange(false);
				router.replace(sellerHref(locale, `organizations/${profile.id}`));
			}
			running.current = false;
			setBusy(false);
		}
	}

	return (
		<section className="space-y-5">
			<div className="space-y-2 text-center">
				{hasIndividual && (
					<Link
						href={sellerHref(locale, "organizations")}
						className="text-sm font-medium text-action"
					>
						{org.profileCount}
					</Link>
				)}
				<h1 className="m-0 text-page-title font-bold">{t.title}</h1>
				<p className="m-0 text-sm text-muted">{t.intro}</p>
			</div>
			<form onSubmit={finish} className="space-y-4" aria-busy={busy}>
				<RegistrationDetails
					locale={locale}
					profile={{ kind }}
					changes={changes}
					missingDetails={showMissing ? missingDetails : []}
					disabled={disabled || busy}
					onChange={(patch) =>
						setChanges((current) => ({ ...current, ...patch }))
					}
					sellerType={
						<fieldset
							disabled={busy || disabled}
							className="m-0 flex flex-wrap gap-3 border-0 border-b border-solid border-border p-0 pb-4"
						>
							<legend className="mb-2 text-sm font-semibold">{t.kind}</legend>
							{(["individual", "company"] as const).map((value) => (
								<label
									key={value}
									className="flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm has-checked:border-action has-checked:bg-info"
								>
									<input
										type="radio"
										name={id}
										checked={kind === value}
										disabled={value === "individual" && hasIndividual}
										onChange={() => {
											setKind(value);
											setFiles({});
										}}
										className="accent-action"
									/>
									{value === "individual" ? t.individual : org.company}
								</label>
							))}
						</fieldset>
					}
					documents={
						<fieldset
							key={kind}
							disabled={disabled || busy}
							className="m-0 min-w-0 border-0 p-0"
						>
							<legend className="p-0 text-base font-semibold">
								{org.checklist}
							</legend>
							<p className="m-0 mt-1 flex items-start gap-1.5 text-xs text-muted">
								<LockKeyhole className="size-3.5 shrink-0" aria-hidden="true" />
								{org.privateInfoHelp}
							</p>
							<div className="mt-2 divide-y divide-border">
								{categories.map((key) => (
									<div
										key={key}
										className="flex flex-wrap items-center justify-between gap-2 py-2.5"
									>
										<span
											className="min-w-0 text-sm font-medium"
											id={`${id}-${key}-label`}
										>
											{t[key]}
											{files[key] && (
												<bdi className="block max-w-56 truncate text-xs text-muted">
													{files[key]?.name}
												</bdi>
											)}
										</span>
										<label className="relative inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium focus-within:ring-2 focus-within:ring-action">
											<Upload className="size-3.5" aria-hidden="true" />
											{files[key] ? org.replace : org.upload}
											<Input
												id={`${id}-${key}`}
												type="file"
												aria-labelledby={`${id}-${key}-label`}
												aria-describedby={`${id}-file-help`}
												className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
												accept={
													key.endsWith("_photo")
														? "image/jpeg,image/png"
														: "application/pdf,image/jpeg,image/png"
												}
												onChange={(event) => {
													const file = event.target.files?.[0];
													if (
														file &&
														(!file.size || file.size > 10 * 1024 * 1024)
													) {
														event.target.value = "";
														setFiles((current) => ({
															...current,
															[key]: undefined,
														}));
														toast.error(org.fileHelp);
														return;
													}
													setFiles((current) => ({ ...current, [key]: file }));
												}}
											/>
										</label>
									</div>
								))}
							</div>
							<p id={`${id}-file-help`} className="m-0 mt-2 text-xs text-muted">
								{org.fileHelp}
							</p>
						</fieldset>
					}
				/>
				<div className="flex flex-wrap justify-end gap-2">
					<Button
						type="submit"
						value="draft"
						variant="outline"
						disabled={disabled || busy || !changes.display_name?.trim()}
					>
						{t.save}
					</Button>
					<Button
						type="submit"
						value="submit"
						disabled={disabled || busy || !changes.display_name?.trim()}
					>
						{org.submit}
					</Button>
				</div>
			</form>
		</section>
	);
}
