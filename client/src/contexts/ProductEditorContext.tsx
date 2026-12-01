"use client";

import { createContext, useCallback, useContext, useMemo, useState, ReactNode } from "react";

import ProductEditor from "@/components/products/ProductEditor";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Product } from "@/types/product";

interface ProductEditorContextType {
  /** 상품 추가 모달 열기 */
  openCreate: () => void;
  /** 상품 수정 모달 열기 */
  openEdit: (product: Product) => void;
  /** 상품이 추가·수정·삭제될 때마다 증가. 목록과 상세 패널이 이 값이 바뀌면 다시 조회함 */
  productsVersion: number;
}

const ProductEditorContext = createContext<ProductEditorContextType | null>(null);

// 편집 대상: undefined면 닫힘, null이면 새 상품, Product면 수정
type EditorTarget = Product | null | undefined;

export function ProductEditorProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<EditorTarget>(undefined);
  const [productsVersion, setProductsVersion] = useState(0);

  const openCreate = useCallback(() => setTarget(null), []);
  const openEdit = useCallback((product: Product) => setTarget(product), []);

  const handleSaved = useCallback(() => {
    setProductsVersion((v) => v + 1);
    setTarget(undefined);
  }, []);

  const value = useMemo(
    () => ({ openCreate, openEdit, productsVersion }),
    [openCreate, openEdit, productsVersion]
  );

  const isOpen = target !== undefined;
  const product = target ?? undefined;

  return (
    <ProductEditorContext.Provider value={value}>
      {children}
      <Dialog open={isOpen} onOpenChange={(open) => !open && setTarget(undefined)}>
        <DialogContent className="flex max-h-[85vh] flex-col gap-0 p-0 sm:max-w-lg">
          <DialogHeader className="px-6 pt-6 pb-4">
            <DialogTitle className="text-lg">{product ? "상품 정보 수정" : "새 상품 추가"}</DialogTitle>
          </DialogHeader>
          {/* key: 다른 상품을 열 때 폼 상태를 새로 시작 */}
          {isOpen && (
            <ProductEditor key={product?.id ?? "new"} product={product} onSaved={handleSaved} />
          )}
        </DialogContent>
      </Dialog>
    </ProductEditorContext.Provider>
  );
}

export function useProductEditor() {
  const ctx = useContext(ProductEditorContext);
  if (!ctx) throw new Error("useProductEditor must be used within ProductEditorProvider");
  return ctx;
}
