'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Top nav item that highlights when its section is active. Active for its own
// path and anything nested beneath it.
export default function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      className={`whitespace-nowrap transition ${
        active ? 'text-ink' : 'text-muted hover:text-ink'
      }`}
    >
      {children}
    </Link>
  );
}
