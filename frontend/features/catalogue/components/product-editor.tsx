"use client";
import {
	useContext,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
	type ChangeEvent,
	type ReactNode,
} from "react";
import Image from "next/image";
import {
	CloudUpload,
	ArrowUp,
	Trash2,
	Save,
	Send,
	RotateCcw,
	ImagePlus,
	ChevronDown,
	LoaderCircle,
} from "lucide-react";
import { Button } from "./product-controls";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "../../../components/shadcn/collapsible";
import { Button as ShadcnButton } from "../../../components/shadcn/button";
import { Icon } from "../../../components/ui/icon";
import { ProductSection as SectionCard } from "./product-controls";
import { apiOrigin } from "../../../lib/api/client";
import { catalogueCopy } from "../../../lib/i18n/catalogue";
import { languageNames, locales, type Locale } from "../../../lib/i18n/locales";
import {
	productFlowCopy,
	sellerProductsCopy,
} from "../../../lib/i18n/seller-products";
import type { ProductBody, ProductDetail, Taxonomy } from "../types";
import {
	CatalogueValidation,
	Control,
	Attributes,
	fieldId,
} from "./catalogue-fields";
import { VariantEditor, VariantPrices } from "./variant-editor";
import { ProductSteps, productStepForIssue } from "./product-steps";

import { ProductVideo } from "./product-video";
import { mediaCopy } from "../media-copy";
import type { MediaUploadStage } from "../media-upload";

export function ProductEditor({
	locale,
	body,
	item,
	taxonomy,
	busy,
	dirty = true,
	onReload,
	onChange,
	onSave,
	onSubmit,
	step,
	onStepChange,
	canSubmit,
	prices,
	onUpload,
	onUploadVideo,
	mediaUpload,
}: {
	locale: Locale;
	body: ProductBody;
	item: ProductDetail;
	taxonomy: Taxonomy;
	busy: boolean;
	dirty?: boolean;
	onReload?: () => void;
	onChange: (b: ProductBody) => void;
	onSave: () => void;
	onSubmit: () => void;
	canSubmit: boolean;
	step: number;
	onStepChange: (step: number) => void;
	prices?: ReactNode;
	onUpload: (file: File) => void;
	onUploadVideo: (file: File) => void;
	mediaUpload: MediaUploadStage | null;
}) {
	const t = catalogueCopy[locale];
	const s = sellerProductsCopy[locale];
	const media = mediaCopy[locale];
	const category = taxonomy.categories.find((c) => c.code === body.category);
	const [dropping, setDropping] = useState(false);
	const [openPhotoDetails, setOpenPhotoDetails] = useState<string[]>([]);
	const [visibleStagedPhotos, setVisibleStagedPhotos] = useState(6);
	const flow = productFlowCopy[locale];
	const form = useRef<HTMLFormElement>(null);
	const { issues } = useContext(CatalogueValidation);
	useEffect(() => {
		const target = issues
			.map((issue) => productStepForIssue(issue.path))
			.find((value) => value !== undefined);
		if (target !== undefined) onStepChange(target);
	}, [issues, onStepChange]);
	useLayoutEffect(() => {
		form.current
			?.querySelector<HTMLElement>(`[data-product-step="${step}"]`)
			?.focus({ preventScroll: true });
	}, [step]);
	function changeStep(next: number) {
		if (busy || next < 1 || next > 3) return;
		if (next > step) {
			const controls = form.current?.querySelectorAll<
				HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
			>(
				`[data-product-step="${step}"] input, [data-product-step="${step}"] select, [data-product-step="${step}"] textarea`,
			);
			if (
				controls &&
				Array.from(controls).some((control) => !control.reportValidity())
			)
				return;
		}
		onStepChange(next);
	}

	const update = (values: Partial<ProductBody>) =>
		onChange({ ...body, ...values });
	function fileChanged(e: ChangeEvent<HTMLInputElement>) {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (file && !busy) onUpload(file);
	}
	const staged = (id: string) => item.images.find((image) => image.id === id);
	const availableImages = item.images
		.filter((image) => !body.images.some((ref) => ref.id === image.id))
		.reverse();
	const photoUpload =
		mediaUpload === "preparingPhoto" || mediaUpload === "uploadingPhoto"
			? mediaUpload
			: null;
	return (
		<div className="mx-auto w-full max-w-4xl space-y-6">
			<ProductSteps
				locale={locale}
				current={step}
				onChange={changeStep}
				disabled={busy}
			/>
			<form
				ref={form}
				id="product-source-form"
				className="min-w-0 space-y-5 text-base"
				aria-busy={busy}
				onSubmit={(e) => {
					e.preventDefault();
					if (!busy && dirty) onSave();
				}}
				noValidate
			>
				<fieldset
					disabled={busy}
					className="m-0 min-w-0 space-y-5 border-0 p-0"
				>
					<div
						hidden={step !== 1}
						data-product-step="1"
						tabIndex={-1}
						className="min-w-0 outline-none"
					>
						<SectionCard
							id="product-details"
							className="scroll-mt-28"
							title={s.details}
							description={s.detailsHelp}
						>
							<div className="space-y-5">
								<div className="grid gap-4 desktop:grid-cols-2">
									<Control
										path="body.title"
										required
										label={t.productTitle}
										maxLength={200}
										hint={t.basicInfoHelp}
										value={body.title}
										onChange={(title) => update({ title })}
									/>
									<Control
										path="body.category"
										required
										label={t.category}
										hint={
											taxonomy.categories.some((category) => category.active)
												? undefined
												: s.noCategories
										}
										value={body.category}
										options={[
											{ value: "", label: s.chooseCategory },
											...taxonomy.categories
												.filter((c) => c.active)
												.map((c) => ({
													value: c.code,
													label: c.labels[locale],
												})),
										]}
										onChange={(code) =>
											update({ category: code, attributes: {} })
										}
									/>
									<Control
										path="body.brand"
										label={t.brand}
										maxLength={100}
										value={body.brand}
										onChange={(brand) => update({ brand })}
									/>
									<Control
										path="body.locale"
										label={t.language}
										value={body.locale}
										options={locales.map((l) => ({
											value: l,
											label: languageNames[l],
										}))}
										onChange={(l) => update({ locale: l as Locale })}
									/>
								</div>
								<Control
									path="body.description"
									required
									label={t.description}
									textarea
									maxLength={6000}
									hint={t.plainText}
									value={body.description}
									onChange={(description) => update({ description })}
								/>
								<div className="space-y-3">
									<h3 className="text-body font-semibold text-foreground">
										{t.attributes}
									</h3>
									<p className="text-caption text-muted">{t.attributesHelp}</p>
									<Attributes
										fields={
											category?.attributes.filter((a) => !a.variant) ?? []
										}
										values={body.attributes}
										path="body.attributes"
										onChange={(attributes) => update({ attributes })}
									/>
								</div>
							</div>
						</SectionCard>
					</div>
					<div
						hidden={step !== 2}
						data-product-step="2"
						tabIndex={-1}
						className="min-w-0 outline-none"
					>
						<SectionCard
							id="product-options"
							className="scroll-mt-28"
							title={s.options}
							description={s.optionsHelp}
						>
							<VariantEditor
								locale={locale}
								variants={body.variants}
								category={category}
								taxonomy={taxonomy}
								onChange={(variants) => update({ variants })}
							/>
						</SectionCard>
						<SectionCard
							id="product-prices-new"
							className="scroll-mt-28"
							title={s.newPrices}
							description={s.pricesHelp}
						>
							<VariantPrices
								locale={locale}
								variants={body.variants}
								onChange={(variants) => update({ variants })}
							/>
						</SectionCard>
					</div>
					<div
						hidden={step !== 3}
						data-product-step="3"
						tabIndex={-1}
						className="min-w-0 space-y-4 outline-none"
					>
						<SectionCard
							id={fieldId("body.images")}
							tabIndex={-1}
							className="scroll-mt-28"
							title={s.photos}
							description={s.photosHelp}
						>
							<label
								htmlFor="catalogue-file"
								className={`relative flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-dashed border-solid px-3 py-3 focus-within:ring-2 focus-within:ring-action/40 transition-colors motion-reduce:transition-none ${
									dropping ? "border-action bg-info" : "border-border bg-page"
								} ${busy ? "cursor-default" : "cursor-pointer hover:border-action/60 hover:bg-info/50"}`}
								onDragOver={(e) => {
									e.preventDefault();
									e.dataTransfer.dropEffect = busy ? "none" : "copy";
									setDropping(!busy);
								}}
								onDragLeave={() => setDropping(false)}
								onDrop={(e) => {
									e.preventDefault();
									setDropping(false);
									const file = e.dataTransfer.files?.[0];
									if (file && !busy) onUpload(file);
								}}
							>
								<span className="grid size-9 shrink-0 place-items-center rounded-lg bg-info text-action">
									{photoUpload ? (
										<LoaderCircle className="size-5 motion-safe:animate-spin" />
									) : (
										<CloudUpload className="size-5" />
									)}
								</span>
								<span className="min-w-0 flex-1">
									<span className="block text-sm font-semibold text-action">
										{t.upload}
									</span>
									<span
										id="catalogue-photo-limits"
										className="block text-caption text-muted"
									>
										{t.imageRule}
									</span>
								</span>
								<input
									className="sr-only"
									disabled={busy}
									id="catalogue-file"
									type="file"
									accept="image/jpeg,image/png,image/webp"
									aria-label={t.upload}
									aria-describedby="catalogue-photo-limits"
									onChange={fileChanged}
								/>
							</label>
							{photoUpload && (
								<p role="status" className="m-0 mt-2 text-sm text-muted">
									{media[photoUpload]}
								</p>
							)}
							{body.images.length ? (
								<div className="mt-4 grid min-w-0 gap-2">
									<h3 className="m-0 text-sm font-semibold">
										{media.attachedPhotos}
									</h3>
									{body.images.map((image, index) => (
										<div
											key={image.id}
											className="grid min-w-0 gap-2 rounded-xl border border-solid border-border bg-surface p-3"
										>
											<div className="flex min-w-0 flex-wrap items-center gap-3">
												<span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-solid border-border bg-page">
													{staged(image.id) ? (
														<Image
															unoptimized
															loading="lazy"
															className="h-full w-full object-contain"
															src={
																apiOrigin(process.env.NEXT_PUBLIC_API_URL) +
																staged(image.id)?.url
															}
															alt=""
															width={80}
															height={80}
														/>
													) : (
														<Icon name="image" className="size-6 text-muted" />
													)}
												</span>
												<p className="m-0 min-w-0 flex-1 text-sm font-semibold text-foreground wrap-anywhere">
													{index === 0
														? t.cover
														: `${t.imageLabel} ${index + 1}`}
												</p>
												<div className="ms-auto flex flex-wrap gap-1.5">
													{index > 0 && (
														<Button
															variant="secondary"
															compact
															onClick={() =>
																update({
																	images: [
																		image,
																		...body.images.filter(
																			(ref) => ref.id !== image.id,
																		),
																	],
																})
															}
														>
															{t.cover}
														</Button>
													)}
													<Button
														variant="secondary"
														compact
														disabled={index === 0}
														title={t.up}
														onClick={() => {
															const images = [...body.images];
															[images[index - 1], images[index]] = [
																images[index],
																images[index - 1],
															];
															update({ images });
														}}
													>
														<ArrowUp className="size-4" />
														<span className="sr-only">{t.up}</span>
													</Button>
													<Button
														variant="secondary"
														compact
														onClick={() =>
															update({
																images: body.images.filter(
																	(ref) => ref.id !== image.id,
																),
															})
														}
													>
														<Trash2 className="size-4" />
														{t.remove}
													</Button>
												</div>
											</div>
											<Collapsible
												open={
													openPhotoDetails.includes(image.id) ||
													issues.some(({ path }) =>
														path.startsWith(`body.images.${index}.`),
													)
												}
												onOpenChange={(open) =>
													setOpenPhotoDetails((current) =>
														open
															? [...current, image.id]
															: current.filter((id) => id !== image.id),
													)
												}
											>
												<CollapsibleTrigger asChild>
													<ShadcnButton
														type="button"
														variant="ghost"
														size="sm"
														className="group min-h-9 text-muted"
													>
														{media.photoDetails}
														<ChevronDown className="size-3.5 group-data-[state=open]:rotate-180" />
													</ShadcnButton>
												</CollapsibleTrigger>
												<CollapsibleContent className="grid min-w-0 gap-3 pt-2 sm:grid-cols-2">
													<Control
														path={`body.images.${index}.alt`}
														label={t.alt}
														maxLength={200}
														value={image.alt}
														onChange={(alt) =>
															update({
																images: body.images.map((ref) =>
																	ref.id === image.id ? { ...ref, alt } : ref,
																),
															})
														}
													/>
													<Control
														path={`body.images.${index}.variant`}
														label={s.options}
														value={image.variant ?? ""}
														options={[
															{ value: "", label: s.allOptions },
															...body.variants
																.filter((v) => v.id)
																.map((v) => ({
																	value: v.id as string,
																	label: v.sku,
																})),
														]}
														onChange={(variant) =>
															update({
																images: body.images.map((ref) =>
																	ref.id === image.id
																		? { ...ref, variant: variant || null }
																		: ref,
																),
															})
														}
													/>
												</CollapsibleContent>
											</Collapsible>
										</div>
									))}
								</div>
							) : (
								<p className="m-0 mt-3 text-sm text-muted">
									{media.coverRequired}
								</p>
							)}
							{availableImages.length > 0 && (
								<div className="mt-4 space-y-3 border-t border-border pt-3">
									<h3 className="text-body font-semibold text-foreground">
										{s.readyPhotos}
									</h3>
									<p className="text-caption text-muted">{s.photoLimit}</p>
									<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
										{availableImages
											.slice(0, visibleStagedPhotos)
											.map((image, index) => (
												<div
													key={image.id}
													className="min-w-0 space-y-2 rounded-xl border border-solid border-border bg-surface p-2.5"
												>
													<div className="flex h-28 items-center justify-center overflow-hidden rounded-control bg-surface">
														<Image
															unoptimized
															loading="lazy"
															className="h-full w-full object-contain"
															src={
																apiOrigin(process.env.NEXT_PUBLIC_API_URL) +
																image.url
															}
															alt={`${t.imageLabel} ${index + 1}`}
															width={image.width}
															height={image.height}
														/>
													</div>
													<p className="text-caption text-muted">
														<bdi dir="ltr">
															{image.width} × {image.height}
														</bdi>
													</p>
													<Button
														variant={
															!body.images.length && index === 0
																? "primary"
																: "secondary"
														}
														compact
														className="w-full"
														disabled={busy || body.images.length >= 12}
														aria-label={`${s.attachPhoto} · ${t.imageLabel} ${index + 1}`}
														onClick={() => {
															if (
																!busy &&
																body.images.length < 12 &&
																!body.images.some((ref) => ref.id === image.id)
															) {
																update({
																	images: [
																		...body.images,
																		{ id: image.id, alt: "", variant: null },
																	],
																});
															}
														}}
													>
														<ImagePlus className="size-4" />
														{s.attachPhoto}
													</Button>
												</div>
											))}
									</div>
									{availableImages.length > visibleStagedPhotos && (
										<Button
											compact
											variant="secondary"
											onClick={() =>
												setVisibleStagedPhotos((count) => count + 6)
											}
										>
											{media.morePhotos}
										</Button>
									)}
								</div>
							)}
						</SectionCard>
						<ProductVideo
							locale={locale}
							videos={item.videos ?? []}
							selected={body.video}
							busy={busy}
							uploading={mediaUpload === "uploadingVideo"}
							onUpload={onUploadVideo}
							onChange={(video) => update({ video })}
						/>
					</div>
				</fieldset>
			</form>

			<div hidden={step !== 2} className="space-y-5">
				{prices}
			</div>
			{step === 3 && (
				<p className="rounded-2xl bg-info/60 p-4 text-sm leading-relaxed text-muted">
					{flow.submitHelp}
				</p>
			)}
			<footer className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-solid border-border bg-surface p-3 shadow-xs">
				<Button
					variant="secondary"
					className="mt-0!"
					disabled={busy || step === 1}
					onClick={() => changeStep(step - 1)}
				>
					<Icon name="arrow" className="size-4 rotate-180 rtl:rotate-0" />
					{flow.previous}
				</Button>
				<div className="flex flex-wrap gap-3">
					{onReload && (
						<Button
							className="mt-0!"
							variant="secondary"
							disabled={busy}
							onClick={onReload}
						>
							<RotateCcw className="size-4" />
							{t.reload}
						</Button>
					)}
					<Button
						className="mt-0!"
						variant="secondary"
						form="product-source-form"
						type="submit"
						disabled={busy || !dirty}
					>
						<Save className="size-4" />
						{s.saveDraft}
					</Button>
					{step < 3 ? (
						<Button
							className="mt-0!"
							disabled={busy}
							onClick={() => changeStep(step + 1)}
						>
							{flow.next}
							<Icon name="arrow" className="size-4 rtl:rotate-180" />
						</Button>
					) : (
						<Button
							className="mt-0!"
							disabled={busy || !canSubmit}
							onClick={onSubmit}
						>
							<Send className="size-4" />
							{flow.submit}
						</Button>
					)}
				</div>
			</footer>
		</div>
	);
}
