"use client";
import toast from "react-hot-toast";
import {
	useEffect,
	useRef,
	useState,
	type FormEvent,
	type ReactNode,
} from "react";
import type { SellerBusinessOptions } from "../../organizations/components/seller-business-ui";
import {
	useSellerWorkflow,
	WorkflowState,
} from "../../organizations/components/workflow-state";
import { apiOrigin } from "../../../lib/api/client";
import { BusinessDialog } from "../../../components/accounts/seller-settings-ui";
import { Button } from "../../../components/shadcn/button";
import { Input } from "../../../components/shadcn/input";
import { Label } from "../../../components/shadcn/label";
import {
	NativeSelect,
	NativeSelectOption,
} from "../../../components/shadcn/native-select";
import { Textarea } from "../../../components/shadcn/textarea";
import { Alert } from "../../../components/ui/alert";
import { Icon } from "../../../components/ui/icon";
import {
	StatusBadge,
	statusVariant,
} from "../../../components/ui/status-badge";
import { organizationCopy, label } from "../../../lib/i18n/organizations";
import { reviewFlowCopy } from "../../../lib/i18n/review-flow";
import { sellerBusinessCopy } from "../../../lib/i18n/seller-business";
import type { Locale } from "../../../lib/i18n/locales";
import type {
	Application,
	Profile,
	ReviewCase,
} from "../../organizations/api/organizations";
import { ApprovedRevisionDetails } from "../../organizations/components/approval-status";
import {
	missingRegistrationDetails,
	RegistrationDetails,
	registrationDetailLabel,
	registrationPayload,
	type RegistrationDraft,
} from "./registration-details";
import { registrationCopy } from "../registration-copy";
import { ConfirmDialog } from "../../orders/components/detail-dialog";
import { SellerSubmittedReview } from "./submitted-review";

export function EvidenceList({
	item,
	locale,
	context,
}: {
	item: ReviewCase;
	locale: Locale;
	context: string;
}) {
	const t = organizationCopy[locale];
	return (
		<ul className="list-none p-0 my-4 flex flex-col gap-3">
			{item.evidence.map((file) => (
				<li
					key={file.id}
					className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-border p-3"
				>
					<span>
						{label(t, file.category)} · <bdi>{Math.ceil(file.size / 1024)}</bdi>{" "}
						{t.kib}
					</span>
					<a
						className="text-action underline"
						href={`${apiOrigin(process.env.NEXT_PUBLIC_API_URL)}/api/v1/verification/evidence/${context}/${file.id}/`}
						referrerPolicy="no-referrer"
					>
						{t.download}
					</a>
				</li>
			))}
		</ul>
	);
}
function historyAction(t: (typeof organizationCopy)[Locale], action: string) {
	return action.includes("internal")
		? t.internal
		: action.includes("assign")
			? t.assign
			: action.endsWith("approved")
				? t.approved
				: action.endsWith("rejected")
					? t.rejected
					: action.endsWith("needs_information")
						? t.needs_information
						: action.includes("upload")
							? t.upload
							: t.application;
}
export function ReviewHistory({
	item,
	locale,
}: {
	item: ReviewCase;
	locale: Locale;
}) {
	const t = organizationCopy[locale];
	return (
		<details className="my-4">
			<summary className="cursor-pointer py-3 font-bold">
				{t.history} · {t.revision} {item.revision}
			</summary>
			<ul className="list-none p-0 flex flex-col gap-3">
				{item.history.map((event) => (
					<li key={event.id} className="border-s-2 border-border ps-3">
						<time dir="ltr" className="text-sm text-muted">
							{new Date(event.created_at).toLocaleString(locale)}
						</time>
						<p>{historyAction(t, event.action)}</p>
						{event.reason && (
							<p className="whitespace-pre-wrap break-words">{event.reason}</p>
						)}
					</li>
				))}
			</ul>
		</details>
	);
}
type ApplicationPanelProps = {
	locale: Locale;
	context: string;
	profile: Profile;
	renderHeading: (history?: ReactNode) => ReactNode;
	sellerBusiness?: SellerBusinessOptions;
};
export function ApplicationPanel(props: ApplicationPanelProps) {
	return props.sellerBusiness && props.context === "seller" ? (
		<SellerApplicationPanel {...props} sellerBusiness={props.sellerBusiness} />
	) : null;
}

function SellerApplicationPanel({
	locale,
	context,
	profile,
	renderHeading,
	sellerBusiness,
}: ApplicationPanelProps & { sellerBusiness: SellerBusinessOptions }) {
	const path = `verification/${context}/profiles/${profile.id}/application/`;
	const state = useSellerWorkflow<Application>(path, locale, {
		...sellerBusiness,
		editAfterValidationError: true,
	});
	const t = organizationCopy[locale];
	const copy = sellerBusinessCopy[locale];
	const current = state.data?.current;
	const draftProfile = current?.status === "draft" ? profile : undefined;
	const registration = registrationCopy[locale];
	const newChecklist = (current?.checklist_version ?? 1) >= 2;
	const [profileChanges, setProfileChanges] = useState<RegistrationDraft>({});
	const [profileVersion, setProfileVersion] = useState<number>();
	const hasProfileChanges = !!Object.keys(profileChanges).length;
	const documentLabel = (key: string) =>
		newChecklist
			? (registration[key as keyof typeof registration] ?? label(t, key))
			: label(t, key);
	const [alternatives, setAlternatives] = useState<Record<string, string>>({});
	const [replaceId, setReplaceId] = useState("");
	const [category, setCategory] = useState("");
	const [hasFile, setHasFile] = useState(false);
	const [pendingRebase, setPendingRebase] = useState(false);
	const [pendingAction, setPendingAction] = useState<
		null | "submit" | "revise"
	>(null);
	const [uploadOpen, setUploadOpen] = useState(false);
	const [alternativesOpen, setAlternativesOpen] = useState(false);
	const [showMissing, setShowMissing] = useState(false);
	const alternativeBaseline = useRef<Record<string, string> | null>(null);
	const appliedCase = useRef("");
	const evidenceForm = useRef<HTMLFormElement>(null);
	const callback = useRef(sellerBusiness.onDirtyChange);
	callback.current = sellerBusiness.onDirtyChange;
	const alternativesDirty = Object.entries(alternatives).some(
		([key, value]) =>
			value !==
			(alternativeBaseline.current?.[key] ??
				current?.alternative_requests[key] ??
				""),
	);
	const evidenceDirty = hasFile || !!replaceId;
	const dirty =
		alternativesDirty || evidenceDirty || hasProfileChanges || state.busy;
	useEffect(() => {
		callback.current(dirty);
	}, [dirty]);
	useEffect(() => () => callback.current(false), []);
	useEffect(() => {
		if (!state.denied) return;
		setAlternatives({});
		setProfileChanges({});
		setProfileVersion(undefined);
		alternativeBaseline.current = null;
		setReplaceId("");
		setCategory("");
		setHasFile(false);
		setPendingRebase(false);
		setUploadOpen(false);
		setAlternativesOpen(false);
	}, [state.denied]);
	useEffect(() => {
		// Rebase only an acknowledged alternative/revision command, on fresh GET data.
		if (
			pendingRebase &&
			current &&
			!state.blocked &&
			!state.loading &&
			!state.busy
		) {
			setAlternatives({});
			alternativeBaseline.current = null;
			setPendingRebase(false);
		}
	}, [pendingRebase, current, state.blocked, state.loading, state.busy]);
	useEffect(() => {
		// A clean override is not a draft: drop it once the server copy changes.
		if (!current || state.loading) return;
		const token = `${current.version}:${JSON.stringify(current.alternative_requests)}`;
		if (appliedCase.current === token) return;
		appliedCase.current = token;
		const baseline = alternativeBaseline.current;
		if (!baseline) return;
		alternativeBaseline.current = { ...current.alternative_requests };
		setAlternatives((values) => {
			const kept: Record<string, string> = {};
			for (const [key, value] of Object.entries(values))
				if (value !== (baseline[key] ?? "")) kept[key] = value;
			return kept;
		});
	}, [current, state.loading]);
	useEffect(() => {
		// Evidence inputs exist only while drafting, so a filed case cannot keep them dirty.
		if (!current || current.status === "draft") return;
		setHasFile(false);
		setReplaceId("");
		setCategory("");
		setUploadOpen(false);
		setAlternativesOpen(false);
		evidenceForm.current?.reset();
	}, [current]);
	const disabled = state.busy || state.blocked || state.loading;
	const requests = { ...current?.alternative_requests, ...alternatives };
	const missingDetails = draftProfile
		? missingRegistrationDetails(draftProfile, profileChanges, newChecklist)
		: [];
	const missingDocuments =
		current?.categories.filter(
			(key) =>
				!current.evidence.some((file) => file.category === key) &&
				!requests[key]?.trim(),
		) ?? [];
	const missingItems = [
		...missingDetails.map((key) => registrationDetailLabel(locale, key)),
		...missingDocuments.map(documentLabel),
	];
	function confirmSubmit() {
		if (draftProfile && missingItems.length) {
			setShowMissing(true);
			toast.error(registration.missingItems);
			return;
		}
		setShowMissing(false);
		setPendingAction("submit");
	}

	async function action(type: string) {
		if (!current || disabled) return false;
		const result = await state.mutate(path, {
			action: type,
			version: current.version,
			...(type !== "revise" && hasProfileChanges
				? {
						profile: registrationPayload(
							profile,
							profileChanges,
							profileVersion ?? profile.version,
						),
					}
				: {}),
			alternative_requests: Object.fromEntries(
				Object.entries(requests).filter(([, value]) => value.trim()),
			),
		});
		if (result) {
			toast.success(type === "submit" ? registration.pending : t.saved);
			setProfileChanges({});
			setProfileVersion(undefined);
			if (result.data) {
				setAlternatives({});
				alternativeBaseline.current = null;
			} else setPendingRebase(true);
		}
		return !!result;
	}
	async function upload(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!current || disabled) return;
		const form = event.currentTarget;
		const data = new FormData(form);
		data.set("version", String(current.version));
		if (!replaceId) data.delete("replace_id");
		if (
			await state.mutate(
				`verification/${context}/profiles/${profile.id}/evidence/`,
				data,
			)
		) {
			toast.success(t.saved);
			form.reset();
			setHasFile(false);
			setReplaceId("");
			setCategory("");
			setUploadOpen(false);
		}
	}
	function closeUpload() {
		setUploadOpen(false);
		setHasFile(false);
		setReplaceId("");
		setCategory("");
		evidenceForm.current?.reset();
	}
	const history = (
		<BusinessDialog
			locale={locale}
			title={t.history}
			trigger={
				<Button
					variant="outline"
					type="button"
					size="sm"
					className="min-h-11 sm:min-h-8"
				>
					<Icon name="history" className="size-4" />
					{t.history}
				</Button>
			}
		>
			<div className="space-y-5">
				{state.data?.revisions.map((item) => (
					<div key={item.id} className="min-w-0">
						<h3 className="m-0 text-sm font-semibold">
							{t.revision} <bdi>{item.revision}</bdi>
						</h3>
						<ul className="m-0 mt-3 list-none space-y-4 p-0">
							{item.history.map((event) => (
								<li key={event.id} className="border-s-2 border-border ps-3">
									<time dir="ltr" className="block text-xs text-muted">
										{new Date(event.created_at).toLocaleString(locale)}
									</time>
									<p className="m-0 mt-0.5 text-sm font-medium">
										{event.action === "verification_submit"
											? copy.historySubmitted
											: event.action === "verification_revision_started"
												? copy.historyDraft
												: historyAction(t, event.action)}
									</p>
									{event.reason && (
										<p className="m-0 mt-1 text-sm whitespace-pre-wrap break-words text-muted">
											{event.reason}
										</p>
									)}
								</li>
							))}
						</ul>
					</div>
				))}
				{!state.data?.revisions.length && (
					<p className="m-0 text-sm text-muted">{t.empty}</p>
				)}
			</div>
		</BusinessDialog>
	);
	const uploadDialog = current?.status === "draft" && (
		<BusinessDialog
			locale={locale}
			title={t.upload}
			description={t.fileHelp}
			open={uploadOpen}
			busy={state.busy}
			onOpenChange={(open) => {
				if (open) setUploadOpen(true);
				else if (evidenceDirty) sellerBusiness.choose(closeUpload);
				else closeUpload();
			}}
		>
			<form ref={evidenceForm} onSubmit={upload} aria-busy={state.busy}>
				{state.error && <Alert role="alert">{state.error}</Alert>}
				<fieldset disabled={disabled} className="min-w-0 space-y-4">
					<div className="grid min-w-0 gap-4 sm:grid-cols-2">
						<div className="grid min-w-0 gap-2">
							<Label htmlFor="field-category" className="font-bold">
								{t.category}
							</Label>
							<NativeSelect
								id="field-category"
								name="category"
								value={category || current.categories[0] || ""}
								onChange={(event) => setCategory(event.target.value)}
							>
								{current.categories.map((key) => (
									<NativeSelectOption key={key} value={key}>
										{documentLabel(key)}
									</NativeSelectOption>
								))}
							</NativeSelect>
						</div>
						<div className="grid min-w-0 gap-2">
							<Label htmlFor="field-replace_id" className="font-bold">
								{t.replace}
							</Label>
							<NativeSelect
								id="field-replace_id"
								name="replace_id"
								value={replaceId}
								onChange={(event) => setReplaceId(event.target.value)}
							>
								<NativeSelectOption value="">{t.newFile}</NativeSelectOption>
								{current.evidence.map((file, index) => (
									<NativeSelectOption key={file.id} value={file.id}>
										{documentLabel(file.category)} · {index + 1}
									</NativeSelectOption>
								))}
							</NativeSelect>
						</div>
					</div>
					<div className="grid min-w-0 gap-2">
						<Label htmlFor="field-file" className="font-bold">
							{t.file}
						</Label>
						<Input
							id="field-file"
							name="file"
							type="file"
							accept={
								["workplace_photo", "seller_photo"].includes(
									category || current.categories[0],
								)
									? "image/jpeg,image/png"
									: "application/pdf,image/jpeg,image/png"
							}
							required
							onChange={(event) => setHasFile(!!event.target.files?.length)}
						/>
					</div>
					<Button type="submit" disabled={disabled} className="min-h-11">
						{t.upload}
					</Button>
				</fieldset>
			</form>
		</BusinessDialog>
	);
	const alternativesDialog = current?.status === "draft" && (
		<BusinessDialog
			locale={locale}
			title={t.alternative}
			description={t.alternativeHelp}
			open={alternativesOpen}
			busy={state.busy}
			onOpenChange={(open) => {
				if (open) setAlternativesOpen(true);
				else if (alternativesDirty)
					sellerBusiness.choose(() => {
						setAlternatives({});
						alternativeBaseline.current = null;
						setAlternativesOpen(false);
					});
				else setAlternativesOpen(false);
			}}
			trigger={
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={disabled}
					className="min-h-11 sm:min-h-8"
				>
					<Icon name="file" className="size-4" />
					{t.alternative}
				</Button>
			}
		>
			{state.error && <Alert role="alert">{state.error}</Alert>}
			<p className="m-0 text-sm leading-relaxed text-muted">
				{t.alternativeHint}
			</p>
			<fieldset disabled={disabled} className="mt-4 min-w-0 space-y-4">
				{current.categories.map((key) => (
					<div key={key} className="grid min-w-0 gap-2">
						<Label htmlFor={`field-alternative-${key}`} className="font-bold">
							{documentLabel(key)}
						</Label>
						<Textarea
							id={`field-alternative-${key}`}
							maxLength={1000}
							value={
								alternatives[key] ?? current.alternative_requests[key] ?? ""
							}
							onChange={(event) => {
								if (!alternativeBaseline.current) {
									alternativeBaseline.current = {
										...current.alternative_requests,
									};
								}
								setAlternatives((values) => ({
									...values,
									[key]: event.target.value,
								}));
							}}
						/>
					</div>
				))}
				<Button
					type="button"
					disabled={disabled}
					className="min-h-11"
					onClick={async () => {
						if (await action("save")) setAlternativesOpen(false);
					}}
				>
					{t.save}
				</Button>
			</fieldset>
		</BusinessDialog>
	);
	const caseStatus = current && (
		<p
			className="m-0 flex flex-wrap items-center gap-2"
			data-testid="case-status"
		>
			<StatusBadge variant={statusVariant(current.status)}>
				{label(t, current.status)}
			</StatusBadge>
			<span className="text-sm text-muted">
				{t.revision}{" "}
				<bdi>{new Intl.NumberFormat(locale).format(current.revision)}</bdi>
			</span>
		</p>
	);
	const documentRows = current && (
		<ul className="m-0 list-none divide-y divide-border p-0">
			{current.categories.map((key) => {
				const files = current.evidence.filter((file) => file.category === key);
				const provided =
					files.length > 0 || Boolean(current.accepted_alternatives[key]);
				const requested = Boolean(current.alternative_requests[key]?.trim());
				return (
					<li key={key} className="space-y-1.5 py-2.5">
						<div className="flex flex-wrap items-center gap-2">
							<span className="min-w-0 flex-1 text-sm font-medium">
								{documentLabel(key)}
							</span>
							<StatusBadge
								size="sm"
								variant={provided ? "success" : requested ? "info" : "warning"}
							>
								{provided ? t.present : requested ? t.requested : t.missing}
							</StatusBadge>
						</div>
						{current.status === "draft" && (
							<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={disabled}
									onClick={() => {
										setCategory(key);
										setReplaceId(files[0]?.id ?? "");
										setUploadOpen(true);
									}}
								>
									{files.length ? t.replace : t.upload}
								</Button>
								{files.map((file, index) => (
									<a
										key={file.id}
										className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-action hover:underline"
										href={`${apiOrigin(process.env.NEXT_PUBLIC_API_URL)}/api/v1/verification/evidence/${context}/${file.id}/`}
										referrerPolicy="no-referrer"
									>
										<Icon
											name="arrow-down"
											className="size-3.5"
											aria-hidden="true"
										/>
										{t.download}
										{files.length > 1 && (
											<>
												{" "}
												<bdi>{index + 1}</bdi>
											</>
										)}
										<span className="sr-only"> · {documentLabel(key)}</span>
									</a>
								))}
							</div>
						)}
					</li>
				);
			})}
		</ul>
	);

	return (
		<section className="min-w-0 space-y-4" aria-label={t.application}>
			{renderHeading(current ? history : undefined)}
			<WorkflowState
				locale={locale}
				showRetry={state.blocked}
				state={{
					...state,
					error: uploadOpen || alternativesOpen ? "" : state.error,
					refresh: () =>
						sellerBusiness.choose(() => {
							// A confirmed reload discards every draft in this panel.
							setAlternatives({});
							alternativeBaseline.current = null;
							setReplaceId("");
							setCategory("");
							setHasFile(false);
							setPendingRebase(false);
							setShowMissing(false);
							setProfileChanges({});
							setProfileVersion(undefined);
							setUploadOpen(false);
							setAlternativesOpen(false);
							evidenceForm.current?.reset();
							void state.refresh();
						}),
				}}
			/>
			{current && draftProfile && (
				<>
					<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
						<p className="m-0 text-sm text-muted">{registration.intro}</p>
						{caseStatus}
					</div>
					{profile.entitlement && (
						<p className="m-0 text-sm text-muted">
							{reviewFlowCopy[locale].retained}
						</p>
					)}
					<ApprovedRevisionDetails profile={profile} locale={locale} />
					<RegistrationDetails
						locale={locale}
						profile={draftProfile}
						sellerType={
							<div className="space-y-1 border-b border-border pb-3">
								<h2 className="m-0 text-sm font-semibold">
									{registration.kind}
								</h2>
								<p className="m-0 text-sm text-muted">
									{draftProfile.kind === "individual"
										? registration.individual
										: t.company}
								</p>
							</div>
						}
						documents={
							<section>
								<h2 className="m-0 text-base font-semibold">{t.checklist}</h2>
								<p className="m-0 mt-1 text-xs text-muted">
									{t.privateInfoHelp}
								</p>
								{documentRows}
								<div className="border-t border-border pt-2">
									{alternativesDialog}
								</div>
							</section>
						}
						changes={profileChanges}
						disabled={disabled}
						missingDetails={showMissing ? missingDetails : []}
						onChange={(changes) => {
							setProfileVersion((version) => version ?? draftProfile.version);
							setProfileChanges((existing) => ({
								...existing,
								...changes,
							}));
						}}
					/>
					{uploadDialog}
					{showMissing && missingItems.length > 0 && (
						<Alert role="alert" className="m-0">
							<span className="block font-semibold">
								{registration.missingItems}
							</span>
							<span className="mt-1 block">{missingItems.join(" · ")}</span>
						</Alert>
					)}
					<div className="flex flex-wrap justify-end gap-2">
						<Button
							type="button"
							variant="outline"
							disabled={disabled || (!hasProfileChanges && !alternativesDirty)}
							onClick={() => void action("save")}
						>
							{registration.save}
						</Button>
						<Button type="button" disabled={disabled} onClick={confirmSubmit}>
							<Icon name="send" className="size-4" />
							{t.submit}
						</Button>
					</div>
				</>
			)}
			{current && current.status !== "draft" && (
				<SellerSubmittedReview
					locale={locale}
					profile={profile}
					review={current}
					documentLabel={documentLabel}
					disabled={disabled}
					onRevise={() => setPendingAction("revise")}
				/>
			)}
			<ConfirmDialog
				locale={locale}
				open={!!pendingAction}
				title={pendingAction === "submit" ? t.submit : t.revise}
				body={
					pendingAction === "submit"
						? t.submitConfirm
						: profile.entitlement
							? t.reviseHelp
							: copy.editRequestHelp
				}
				confirmLabel={pendingAction === "submit" ? t.submit : t.revise}
				busy={disabled}
				onCancel={() => setPendingAction(null)}
				onConfirm={() => {
					const type = pendingAction;
					setPendingAction(null);
					if (type) void action(type);
				}}
			/>
		</section>
	);
}
