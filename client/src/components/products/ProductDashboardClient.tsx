"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import ProductTable from "@/components/products/ProductTable";
import { Product } from "@/types/product";
import { SortType, productService } from "@/services/productService";
import { useInspector } from "@/contexts/InspectorContext";
import { useProductEditor } from "@/contexts/ProductEditorContext";

export default function ProductDashboardClient() {
  const { open } = useInspector();
  const { openCreate, productsVersion } = useProductEditor();

  const [products, setProducts] = useState<Product[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortType, setSortType] = useState<SortType>("CREATED_AT_DESC");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const searchTermRef = useRef("");
  const currentPageRef = useRef(0);
  const sortTypeRef = useRef<SortType>("CREATED_AT_DESC");

  const fetchProducts = useCallback(async (search: string, page: number, sort: SortType) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await productService.getProducts(search || undefined, page, 20, sort);
      setProducts(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch (error) {
      console.error("상품 목록 조회 실패:", error);
      setError("상품 목록을 불러오지 못했습니다.");
      setProducts([]);
      setTotalPages(0);
      setTotalElements(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 처음 진입 시, 그리고 상품이 추가·수정·삭제될 때(productsVersion) 현재 조건으로 다시 조회
  useEffect(() => {
    fetchProducts(searchTermRef.current, currentPageRef.current, sortTypeRef.current);
  }, [fetchProducts, productsVersion]);

  const handleSearch = useCallback((term: string) => {
    searchTermRef.current = term;
    setSearchTerm(term);
    setCurrentPage(0);
    currentPageRef.current = 0;
    fetchProducts(term, 0, sortType);
  }, [fetchProducts, sortType]);

  const handlePageChange = useCallback((page: number) => {
    currentPageRef.current = page;
    setCurrentPage(page);
    fetchProducts(searchTerm, page, sortType);
  }, [fetchProducts, searchTerm, sortType]);

  const handleSortChange = useCallback((sort: SortType) => {
    sortTypeRef.current = sort;
    setSortType(sort);
    setCurrentPage(0);
    currentPageRef.current = 0;
    fetchProducts(searchTerm, 0, sort);
  }, [fetchProducts, searchTerm]);

  const handleSelectProduct = useCallback((id: number) => {
    open({ type: "product", id });
  }, [open]);

  return (
    <div className="h-full">
      <ProductTable
        products={products}
        onSelect={handleSelectProduct}
        onAddNew={openCreate}
        currentPage={currentPage}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={handlePageChange}
        searchTerm={searchTerm}
        onSearch={handleSearch}
        sortType={sortType}
        onSortChange={handleSortChange}
        isLoading={isLoading}
        error={error}
      />
    </div>
  );
}
