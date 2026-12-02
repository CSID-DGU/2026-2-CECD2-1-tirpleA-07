"use client";

import { createContext, useCallback, useContext, useMemo, useState, ReactNode } from "react";

import ProductEditor from "@/components/products/ProductEditor";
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

// 편집 창을 한 번 여는 단위. key가 바뀌면 폼 상태를 새로 시작함.
// 닫힌 뒤에도 남겨 두어 닫히는 애니메이션 동안 내용이 유지됨
type EditorSession = { key: number; product?: Product };

export function ProductEditorProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<EditorSession | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [productsVersion, setProductsVersion] = useState(0);

  const start = useCallback((product?: Product) => {
    setSession((prev) => ({ key: (prev?.key ?? 0) + 1, product }));
    setIsOpen(true);
  }, []);
  const openCreate = useCallback(() => start(), [start]);
  const openEdit = useCallback((product: Product) => start(product), [start]);
  const close = useCallback(() => setIsOpen(false), []);

  const handleSaved = useCallback(() => {
    setProductsVersion((v) => v + 1);
    setIsOpen(false);
  }, []);

  const value = useMemo(
    () => ({ openCreate, openEdit, productsVersion }),
    [openCreate, openEdit, productsVersion]
  );

  return (
    <ProductEditorContext.Provider value={value}>
      {children}
      {session && (
        <ProductEditor
          key={session.key}
          open={isOpen}
          product={session.product}
          onClose={close}
          onSaved={handleSaved}
        />
      )}
    </ProductEditorContext.Provider>
  );
}

export function useProductEditor() {
  const ctx = useContext(ProductEditorContext);
  if (!ctx) throw new Error("useProductEditor must be used within ProductEditorProvider");
  return ctx;
}
