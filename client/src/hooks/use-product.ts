"use client";

import { useEffect, useState } from "react";

import { useProductEditor } from "@/contexts/ProductEditorContext";
import { productService } from "@/services/productService";
import { Product } from "@/types/product";

// 같은 상품을 탭 라벨과 상세 패널이 동시에 조회하므로 요청을 공유.
// 키에 productsVersion을 포함해 상품이 바뀌면 새로 조회함.
const cache = new Map<string, Promise<Product>>();

function loadProduct(id: number, version: number) {
  const key = `${id}:${version}`;
  let promise = cache.get(key);
  if (!promise) {
    promise = productService.getProductById(id);
    // 실패한 요청은 캐시하지 않아 다음에 다시 시도할 수 있게 함
    promise.catch(() => cache.delete(key));
    cache.set(key, promise);
  }
  return promise;
}

type Result = { key: string; product?: Product; error?: unknown };

/** id로 상품을 조회. 상품이 추가·수정·삭제되면(productsVersion 변경) 다시 조회함 */
export function useProduct(id: number) {
  const { productsVersion } = useProductEditor();
  const key = `${id}:${productsVersion}`;
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let alive = true;
    loadProduct(id, productsVersion).then(
      (product) => alive && setResult({ key, product }),
      (error) => alive && setResult({ key, error })
    );
    return () => {
      alive = false;
    };
  }, [id, productsVersion, key]);

  const current = result?.key === key ? result : null;
  // 다시 조회하는 동안에는 직전 데이터를 유지해 화면이 깜빡이지 않게 함
  const stale = result && result.key.startsWith(`${id}:`) ? result : null;

  return {
    product: current?.product ?? stale?.product ?? null,
    error: current?.error ?? null,
    isLoading: !current,
  };
}
