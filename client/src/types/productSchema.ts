import type { DefaultValues } from "react-hook-form";
import { z } from "zod";

const NUMBER_ERROR = { error: "숫자를 입력해 주세요" };

// 글자 수 제한은 백엔드 DTO와 맞춤
export const productSchema = z
  .object({
    // 등록은 255자까지 받지만 수정이 225자까지라, 등록한 상품을 수정할 수 있게 작은 쪽에 맞춤
    name: z.string().trim().min(1, "상품명을 입력해 주세요").max(225, "상품명은 225자 이하로 입력해 주세요"),
    imageUrl: z
      .url("유효한 URL을 입력해 주세요")
      .max(255, "이미지 URL은 255자 이하로 입력해 주세요")
      .or(z.literal("")),
    listPrice: z.number(NUMBER_ERROR).min(1, "정가는 1 이상이어야 합니다"),
    price: z.number(NUMBER_ERROR).nonnegative("판매가는 0 이상이어야 합니다"),
    category: z.string().max(255, "카테고리는 255자 이하로 입력해 주세요"),
    quantity: z.number(NUMBER_ERROR).int().nonnegative("수량은 0 이상의 정수여야 합니다"),
    description: z.string().max(1500, "상품 설명은 1500자 이하로 입력해 주세요"),
  })
  .refine((v) => v.price <= v.listPrice, {
    path: ["price"],
    error: "판매가는 정가 이하여야 합니다",
    // 다른 칸이 비어 있어도 두 가격이 입력됐으면 바로 검사
    when: ({ value }) => {
      const v = value as { price?: unknown; listPrice?: unknown };
      return typeof v.price === "number" && typeof v.listPrice === "number";
    },
  });

export type ProductFormValues = z.infer<typeof productSchema>;

// 숫자 칸은 비워 두고 시작 (입력하지 않으면 검증에서 걸림)
export const DEFAULT_PRODUCT_FORM_VALUES: DefaultValues<ProductFormValues> = {
  name: "",
  imageUrl: "",
  category: "",
  description: "",
};
