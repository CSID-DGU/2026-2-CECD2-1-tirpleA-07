"use client";

import { useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, BadgePercent, Link, LoaderCircle, Sparkles } from "lucide-react";
import { Control, Controller, useForm, useWatch } from "react-hook-form";
import { NumericFormat } from "react-number-format";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getDisplayDiscountRate } from "@/lib/discount";
import { ApiError } from "@/services/api";
import { productService } from "@/services/productService";
import { Product } from "@/types/product";
import { DEFAULT_PRODUCT_FORM_VALUES, ProductFormValues, productSchema } from "@/types/productSchema";
import { ProductImageViewer } from "./ProductImageViewer";

const FORM_ID = "product-editor-form";
const DESCRIPTION_MAX = 1500;

function FormField({
  id,
  label,
  required,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <Field data-invalid={!!error} className="min-w-0 gap-2">
      <FieldLabel htmlFor={id} className="gap-1">
        {label}
        {required && (
          <span className="text-destructive" aria-hidden>
            *
          </span>
        )}
      </FieldLabel>
      {children}
      <FieldError>{error}</FieldError>
    </Field>
  );
}

// 천 단위 쉼표가 붙는 숫자 입력. 비우면 undefined가 되어 검증에서 걸림
function NumberField({
  control,
  name,
  label,
  suffix,
  onChanged,
  onBlurred,
}: {
  control: Control<ProductFormValues>;
  name: "listPrice" | "price" | "quantity";
  label: string;
  suffix?: string;
  onChanged?: () => void;
  onBlurred?: () => void;
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <FormField id={name} label={label} required error={fieldState.error?.message}>
          <InputGroup variant="filled">
            <NumericFormat
              id={name}
              customInput={InputGroupInput}
              getInputRef={field.ref}
              name={field.name}
              inputMode="numeric"
              placeholder="0"
              className="tabular-nums"
              thousandSeparator=","
              allowNegative={false}
              decimalScale={0}
              aria-required
              aria-invalid={fieldState.invalid}
              value={field.value ?? ""}
              onValueChange={({ floatValue }, { source }) => {
                // 사용자가 입력한 변경만 반영 (값이 바깥에서 바뀌어 다시 그려진 경우는 제외)
                if (source !== "event") return;
                field.onChange(floatValue);
                onChanged?.();
              }}
              onBlur={() => {
                field.onBlur();
                onBlurred?.();
              }}
            />
            {suffix && <InputGroupAddon align="inline-end">{suffix}</InputGroupAddon>}
          </InputGroup>
        </FormField>
      )}
    />
  );
}

// 저장하면 광고가 자동 생성되는 경우에만 보이는 안내.
// 백엔드 조건: 상품 등록이면 새 상품 광고, 수정이면 판매가가 내려갔을 때만 할인 광고
function AdNotice({ product, price }: { product?: Product; price: number | undefined }) {
  if (!product) {
    return (
      <p className="flex items-center gap-1.5 text-event-new">
        <Sparkles className="size-4 shrink-0" />
        등록하면 새 상품 광고가 생성됩니다
      </p>
    );
  }
  if (price === undefined || price >= product.price) return null;
  return (
    <p className="flex items-center gap-1.5 text-event-discount">
      <BadgePercent className="size-4 shrink-0" />
      저장하면 할인 광고가 생성됩니다
    </p>
  );
}

// 저장된 판매가와 입력 중인 판매가가 다를 때만 보이는 가격 변동 (표시 방식은 광고 기록 카드와 같음)
function PriceChange({ product, price }: { product?: Product; price: number | undefined }) {
  if (!product || price === undefined || price === product.price) return null;
  return (
    <p className="flex items-center gap-1 border-t border-dashed bg-muted px-3 py-2 tabular-nums">
      <span className="sr-only">판매가 변동</span>
      <span className="text-muted-foreground line-through">{product.price.toLocaleString()} 원</span>
      <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="font-medium">{price.toLocaleString()} 원</span>
    </p>
  );
}

// 입력 중인 정가·판매가로 계산한 할인율 (표시 방식은 상세 패널과 같음)
function CurrentDiscount({ listPrice, price }: { listPrice: number | undefined; price: number | undefined }) {
  // 아직 입력하지 않았거나 판매가가 정가보다 높으면 계산할 수 없음
  const isValid = !!listPrice && price !== undefined && price <= listPrice;
  const isDiscounted = isValid && price < listPrice;
  return (
    <span className={`tabular-nums ${isDiscounted ? "text-event-discount" : "text-muted-foreground"}`}>
      <span className="sr-only">할인율 </span>
      {!isValid ? "—" : isDiscounted ? `${getDisplayDiscountRate(listPrice, price)}%↓` : "0%"}
    </span>
  );
}

type ProductEditorProps = {
  open: boolean;
  /** 수정할 상품. 없으면 새 상품 등록 */
  product?: Product;
  onClose: () => void;
  /** 저장이 끝난 뒤 호출 (목록·상세 새로고침과 모달 닫기는 호출한 쪽에서 처리) */
  onSaved: () => void;
};

export default function ProductEditor({ open, product, onClose, onSaved }: ProductEditorProps) {
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
  // 버튼이 비활성으로 바뀌기 전에 연달아 눌린 저장을 막음 (중복 등록은 광고까지 중복 생성됨)
  const isSavingRef = useRef(false);
  const {
    register,
    control,
    handleSubmit,
    getValues,
    getFieldState,
    trigger,
    setFocus,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    mode: "onTouched",
    defaultValues: product
      ? {
          name: product.name,
          imageUrl: product.imageUrl ?? "",
          listPrice: product.listPrice,
          price: product.price,
          // 선택값은 서버에서 null로 올 수 있음
          category: product.category ?? "",
          quantity: product.quantity,
          description: product.description ?? "",
        }
      : DEFAULT_PRODUCT_FORM_VALUES,
  });
  const [imageUrl, description, listPrice, price] = useWatch({
    control,
    name: ["imageUrl", "description", "listPrice", "price"],
  });

  // 저장 중에는 닫지 않고, 바뀐 내용이 있으면 확인을 거침
  const requestClose = () => {
    if (isSubmitting) return;
    if (isDirty) setIsConfirmingDiscard(true);
    else onClose();
  };

  const onSubmit = async (data: ProductFormValues) => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    try {
      if (product) await productService.updateProduct(product.id, data);
      else await productService.createProduct(data);
    } catch (error) {
      console.error("Failed to save product:", error);
      toast.error(product ? "변경사항을 저장하지 못했습니다" : "상품을 등록하지 못했습니다", {
        description: error instanceof ApiError ? error.message : "잠시 후 다시 시도해 주세요",
      });
      return;
    } finally {
      isSavingRef.current = false;
    }
    toast.success(product ? "변경사항이 저장되었습니다" : "상품이 등록되었습니다");
    onSaved();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => !next && requestClose()}>
        <DialogContent
          // 2단 폭은 max-w-4xl(56rem). 화면이 그보다 좁으면 기본값처럼 좌우 1rem 여백을 남김.
          // 닫기 버튼은 제목 줄과 가운데를 맞춤.
          // 높이 고정: 창이 가운데 정렬이라, 가격 변동이나 오류 문구로 길어지면 입력 중에 폼이 위로 튐
          className="flex max-h-[85vh] flex-col gap-0 *:data-[slot=dialog-close]:top-3 *:data-[slot=dialog-close]:right-3 p-0 *:data-[slot=dialog-close]:top-3 *:data-[slot=dialog-close]:right-3 sm:max-w-lg md:h-[53.5rem] md:max-w-[min(var(--container-4xl),calc(100%-2rem))]"
          // 수정은 첫 칸의 글자가 전체 선택되지 않게 창에만 포커스, 등록은 바로 상품명을 입력하게 함
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            if (product) (e.currentTarget as HTMLElement).focus();
            else setFocus("name");
          }}
        >
          {/* 수정할 때는 상품 ID를 제목 옆에, 추가할 때는 안내 문구를 제목 아래에 둠 */}
          <DialogHeader className={`border-b p-4 ${product ? "flex-row items-center" : ""}`}>
            <DialogTitle>{product ? "상품 정보 수정" : "새 상품 추가"}</DialogTitle>
            <DialogDescription>{product ? `상품 #${product.id}` : "상품 정보를 입력해 주세요"}</DialogDescription>
          </DialogHeader>

          <form
            id={FORM_ID}
            noValidate
            onSubmit={(e) => handleSubmit(onSubmit)(e)}
            // 저장이 광고 생성으로 이어지므로 입력칸에서 Enter로 저장되지 않게 함 (상품 설명의 줄바꿈은 허용)
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault();
            }}
            // 왼쪽: 입력칸, 오른쪽: 상품 설명. 2단일 때는 단마다 따로 스크롤하고, 좁은 화면에서는 한 단으로 이어짐
            className="min-h-0 flex-1 overflow-y-auto md:grid md:grid-cols-2 md:grid-rows-[minmax(0,1fr)] md:overflow-hidden"
          >
            <FieldGroup className="gap-5 p-4 *:shrink-0 md:overflow-y-auto">
              <ProductImageViewer
                src={imageUrl || null}
                alt="상품 이미지 미리보기"
                footer={
                  <Field data-invalid={!!errors.imageUrl} className="gap-0">
                    <FieldLabel htmlFor="imageUrl" className="sr-only">
                      이미지 URL
                    </FieldLabel>
                    {/* 푸터 전체가 입력칸. 테두리 없이 포커스는 아이콘 색으로 표시 */}
                    <div className="group/url flex items-center gap-2 px-3">
                      <Link className="size-4 shrink-0 text-muted-foreground group-focus-within/url:text-foreground" />
                      <Input
                        id="imageUrl"
                        type="url"
                        placeholder="이미지 URL을 입력해 주세요"
                        className="h-9 rounded-none border-0 px-0 focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent"
                        aria-invalid={!!errors.imageUrl}
                        {...register("imageUrl")}
                      />
                    </div>
                    <FieldError className="px-3 pb-2.5">{errors.imageUrl?.message}</FieldError>
                  </Field>
                }
              />

              <FormField id="name" label="상품명" required error={errors.name?.message}>
                <Input
                  id="name"
                  variant="filled"
                  placeholder="상품 이름을 입력해 주세요"
                  aria-required
                  aria-invalid={!!errors.name}
                  {...register("name")}
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField id="category" label="카테고리" error={errors.category?.message}>
                  <Input
                    id="category"
                    variant="filled"
                    placeholder="예: 유럽"
                    aria-invalid={!!errors.category}
                    {...register("category")}
                  />
                </FormField>
                <NumberField control={control} name="quantity" label="수량" />
              </div>

              <div className="overflow-hidden rounded-[20px] border border-dashed bg-card text-sm">
                <div role="group" aria-labelledby="price-group-label" className="flex">
                  <div className="flex w-20 shrink-0 flex-col gap-1 p-3 leading-snug">
                    <span id="price-group-label" className="font-medium">
                      가격
                    </span>
                    <CurrentDiscount listPrice={listPrice} price={price} />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-3 border-l border-dashed p-3">
                    {/* 판매가는 정가 이하여야 하므로 정가가 바뀌면 판매가도 다시 검사 */}
                    <NumberField
                      control={control}
                      name="listPrice"
                      label="정가"
                      suffix="원"
                      onChanged={() => {
                        if (getFieldState("price").error) trigger("price");
                      }}
                      onBlurred={() => {
                        if (getValues("price") !== undefined) trigger("price");
                      }}
                    />
                    <NumberField control={control} name="price" label="판매가" suffix="원" />
                  </div>
                </div>
                {/* 입력칸이 밀리지 않게 아래에 둠 */}
                <PriceChange product={product} price={price} />
              </div>
            </FieldGroup>

            {/* 오른쪽 단 전체가 입력 영역. 배경 없이 선 하나로만 구분 */}
            <Field
              data-invalid={!!errors.description}
              className="min-h-0 gap-0 border-t md:border-t-0 md:border-l"
            >
              <FieldLabel htmlFor="description" className="px-4 pt-4 pb-2">
                상품 설명
              </FieldLabel>
              <Textarea
                id="description"
                // 2단일 때는 내용 길이와 상관없이 남은 높이를 채우고, 넘치면 안에서 스크롤
                className="min-h-40 resize-none rounded-none border-0 px-4 py-0 text-foreground focus-visible:ring-0 aria-invalid:ring-0 md:field-sizing-fixed md:h-0 md:grow dark:bg-transparent"
                placeholder="상품의 특징, 소개 등의 내용을 입력해 주세요"
                aria-invalid={!!errors.description}
                {...register("description")}
              />
              <div className="flex items-center gap-2 px-4 py-3">
                <FieldError>{errors.description?.message}</FieldError>
                <span
                  className={`ml-auto text-xs tabular-nums ${
                    description.length > DESCRIPTION_MAX ? "text-destructive" : "text-muted-foreground"
                  }`}
                >
                  {description.length} / {DESCRIPTION_MAX}
                </span>
              </div>
            </Field>
          </form>

          <div className="flex items-center gap-2 rounded-b-xl border-t bg-muted/50 p-4">
            {product && (
              // TODO: 삭제 API가 광고 이벤트 참조 때문에 실패함. 백엔드가 고쳐지면 확인 창과 함께 연결
              // disabled 버튼은 툴팁이 뜨지 않아 aria-disabled 사용
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="destructive"
                    aria-disabled
                    className="cursor-not-allowed opacity-50 hover:bg-destructive/10 dark:hover:bg-destructive/20"
                  >
                    삭제
                  </Button>
                </TooltipTrigger>
                <TooltipContent>준비 중</TooltipContent>
              </Tooltip>
            )}
            <div role="status" className="mr-2 ml-auto">
              <AdNotice product={product} price={price} />
            </div>
            <Button variant="outline" onClick={requestClose} disabled={isSubmitting}>
              취소
            </Button>
            <Button type="submit" form={FORM_ID} disabled={isSubmitting || (!!product && !isDirty)}>
              {isSubmitting && <LoaderCircle data-icon="inline-start" className="animate-spin" />}
              {product ? "저장" : "등록"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isConfirmingDiscard} onOpenChange={setIsConfirmingDiscard}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>변경사항을 버릴까요?</AlertDialogTitle>
            <AlertDialogDescription>저장하지 않은 내용이 사라집니다.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>계속 작성</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onClose}>
              버리기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
