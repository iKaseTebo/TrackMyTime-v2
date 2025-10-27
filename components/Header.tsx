import Link from "next/link";
import { AuthButton } from "@/components/AuthButton";

const navigation = [
  { href: "/employees", label: "Employees" },
  { href: "/calendar", label: "Calendar" },
];

export function Header() {
  return (
    <header className="w-full border-b border-blue-100 bg-white shadow-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link
          href="/"
          className="flex items-center gap-3 text-lg font-semibold text-slate-900"
        >
          <svg
            className="h-9 w-9 text-blue-600"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <rect
              x="1.5"
              y="1.5"
              width="29"
              height="29"
              rx="5"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              d="M9 21L13.5 16.5L17 19.5L23 13"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>TrackMyTime</span>
        </Link>

        <div className="flex items-center gap-6">
          <nav aria-label="Primary">
            <ul className="flex items-center gap-8 text-sm font-medium text-slate-600">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-blue-600"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <AuthButton />
        </div>
      </div>
    </header>
  );
}
