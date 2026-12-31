import type { Book } from "@/lib/books-shared";

/** Book cover: the uploaded image, or a generated typographic cover. */
export function BookCover({ book, className = "", small }: { book: Book; className?: string; /** Thumbnail: the title only. */ small?: boolean }) {
  if (book.cover) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={book.cover} alt={book.title} className={`h-full w-full object-cover ${className}`} />;
  }
  return (
    <div
      className={`flex h-full w-full flex-col justify-between text-white ${small ? "p-3" : "p-4"} ${className}`}
      style={{ background: `linear-gradient(160deg, ${book.color} 0%, color-mix(in srgb, ${book.color} 55%, #000) 100%)` }}
    >
      <span className={`font-bold uppercase opacity-80 ${small ? "text-[7px] tracking-[.2em]" : "text-[9px] tracking-[.25em]"}`}>Quranlab</span>
      <div>
        <p className={`font-serif font-semibold leading-tight ${small ? "text-[15px]" : "text-[20px]"}`}>{book.title}</p>
        {!small && <p className="mt-1 text-[11px] opacity-85">{book.subtitle}</p>}
      </div>
      <span className={`self-start font-arabic opacity-80 ${small ? "text-[15px]" : "text-[22px]"}`} dir="rtl">ٱلْقُرْآن</span>
    </div>
  );
}
