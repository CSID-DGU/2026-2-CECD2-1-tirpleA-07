"use client";

import { useCallback, useEffect, useState } from "react";

import { useProductEditor } from "@/contexts/ProductEditorContext";
import { productService } from "@/services/productService";
import { Product } from "@/types/product";

// 같은 상품을 탭 라벨과 상세 패널이 동시에 조회하므로 진행 중인 요청을 공유.
// 끝난 요청은 지워서, 상세를 다시 열 때마다 서버의 최신 값을 조회함
const inflight = new Map<string, Promise<Product>>();
// 마지막으로 받은 값. 다시 조회하는 동안 먼저 보여줌
const latest = new Map<number, Product>();

function loadProduct(id: number, version: number) {
  const key = `${id}:${version}`;
  let promise = inflight.get(key);
  if (!promise) {
    promise = productService
      .getProductById(id)
      .then((product) => {
        latest.set(id, product);
        return product;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, promise);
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

  /** 지금 서버에 있는 값을 조회해 화면에도 반영함 */
  const reload = useCallback(async () => {
    const product = await productService.getProductById(id);
    latest.set(id, product);
    setResult({ key, product });
    return product;
  }, [id, key]);

  const current = result?.key === key ? result : null;
  // 다시 조회하는 동안에는 직전 데이터를 유지해 화면이 깜빡이지 않게 함
  const stale = result && result.key.startsWith(`${id}:`) ? result : null;

  return {
    product: current ? (current.product ?? null) : (stale?.product ?? latest.get(id) ?? null),
    error: current?.error ?? null,
    isLoading: !current,
    reload,
  };
}
