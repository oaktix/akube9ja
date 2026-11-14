import Link from "next/link";
import { House, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6 bg-stone-50">
      <div className="max-w-md w-full rounded-[18px] border border-stone-200 bg-white p-8 text-center space-y-5 shadow-lg">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-700 font-mono text-2xl font-semibold">
          404
        </div>
        <div>
          <h2 className="text-xl font-semibold text-stone-900 tracking-tight">
            Page Not Found
          </h2>
          <p className="text-xs text-stone-500 mt-1 leading-relaxed">
            The page or fairly used listing you are looking for does not exist or may have been moved.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-700 transition-colors"
          >
            <House weight="bold" className="h-4 w-4" />
            <span>Go Home</span>
          </Link>
          <Link
            href="/marketplace"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 px-5 py-2.5 text-xs font-bold text-stone-700 hover:bg-stone-50 transition-colors"
          >
            <MagnifyingGlass weight="bold" className="h-4 w-4" />
            <span>Marketplace</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

