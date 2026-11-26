"use client";

import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({ currentPage, totalPages, onPageChange, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pagesToShow = 5;
  const offset = Math.floor(pagesToShow / 2);

  const startPage = Math.max(1, Math.min(currentPage - offset, totalPages - pagesToShow + 1));
  const endPage = Math.min(totalPages, Math.max(pagesToShow, currentPage + offset));

  const showStartEllipsis = startPage > 1;
  const showEndEllipsis = endPage < totalPages;

  const pageNumbers = Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i);

  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    onPageChange(page);
  };

  return (
    <nav
      className={`flex items-center justify-between gap-2 mt-6 pt-4 border-t border-[#e0e0e0] ${className || ""}`}
      aria-label="Pagination"
    >
      <div className="flex items-center gap-1">
        <button
          onClick={() => goToPage(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
          className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${currentPage === 1
            ? "border-[#e0e0e0] text-stone-400 bg-[#f5f5f7]"
            : "border-stone-200 text-[#1d1d1f] hover:bg-stone-50 hover:text-brand-700"
          }`}
        >
          <ArrowLeft className="h-3 w-3" /> <span>Previous</span>
        </button>

        {showStartEllipsis && (
          <>
            <button
              onClick={() => goToPage(1)}
              className="rounded-full px-3 py-1.5 text-xs font-medium text-stone-500 border border-[#e0e0e0] bg-[#f5f5f7] hover:bg-stone-200 transition-colors"
            >
              <span className="font-mono">1</span>
            </button>
            <span className="px-1 text-xs text-stone-400">…</span>
          </>
        )}

        {pageNumbers.map((page) => (
          <button
            key={page}
            onClick={() => goToPage(page)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${page === currentPage
              ? "bg-[#1d1d1f] text-white border-transparent"
              : "border-[#e0e0e0] text-stone-600 hover:bg-[#f5f5f7] hover:text-stone-900"
            }`}
          >
            {page}
          </button>
        ))}

        {showEndEllipsis && (
          <>
            <span className="px-1 text-xs text-stone-400">…</span>
            <button
              onClick={() => goToPage(totalPages)}
              className="rounded-full px-3 py-1.5 text-xs font-medium text-stone-500 border border-[#e0e0e0] bg-[#f5f5f7] hover:bg-stone-200 transition-colors"
            >
              <span className="font-mono">{totalPages}</span>
            </button>
          </>
        )}

        <button
          onClick={() => goToPage(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Next page"
          className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${currentPage === totalPages
            ? "border-[#e0e0e0] text-stone-400 bg-[#f5f5f7]"
            : "border-stone-200 text-[#1d1d1f] hover:bg-stone-50 hover:text-brand-700"
          }`}
        >
          <span>Next</span> <ArrowRight className="h-3 w-3" />
        </button>
      </div>

      <div className="text-[10px] text-stone-400 font-mono">
        Page <span className="text-stone-700 font-bold">{currentPage}</span> of <span className="text-stone-700 font-bold">{totalPages}</span>
      </div>
    </nav>
  );
}
