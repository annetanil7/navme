"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./navbar.module.css";

const primaryLinks = [
  { href: "/", label: "About Nav" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/ar-navigation", label: "Start NavMe" },
] as const;

const utilityLinks = [
  { href: "/admin", label: "Admin" },
] as const;

function isLinkActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();

  if (pathname === "/") {
    return null;
  }

  return (
    <div className={styles.wrapper}>
      <nav className={styles.navPane}>
        <div className={styles.brandGroup}>
          <Link href="/" className={styles.brand}>
            NavWays
          </Link>
          <div className={styles.liveBadge}>
            <span className={styles.liveDot} />
            Live indoor showcase
          </div>
        </div>

        <div className={styles.navPills}>
          {primaryLinks.map((link) => {
            const active = isLinkActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`${styles.navPill} ${active ? styles.navPillActive : ""}`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className={styles.utilityGroup}>
          {utilityLinks.map((link) => {
            const active = isLinkActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`${styles.utilityLink} ${active ? styles.utilityLinkActive : ""}`}
              >
                {link.label}
              </Link>
            );
          })}
          <button className={styles.iconButton} type="button" aria-label="Search">
            ⌕
          </button>
          <button className={styles.iconButton} type="button" aria-label="Menu">
            ☰
          </button>
        </div>
      </nav>
    </div>
  );
}
