"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  IconClose,
  IconEnvelope,
  IconMinus,
  IconPerson,
  IconPlus,
  IconSquareGrid,
} from "./Icons";
import { MAILTO, titleForPath } from "@/lib/site";

function navState(pathname: string, hash: string) {
  const onWork = pathname === "/" || pathname.startsWith("/work/");
  return {
    about: pathname === "/about",
    work: onWork && hash !== "#contact",
    contact: pathname === "/" && hash === "#contact",
  };
}

export function WindowShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [hash, setHash] = useState("");

  useEffect(() => {
    const read = () => setHash(window.location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [pathname]);

  const title = titleForPath(pathname);
  const active = navState(pathname, hash);

  return (
    <div className="desk">
      <div className="window">
        <header className="mobile-bar">
          <Link className="wordmark" href="/">
            Kean
          </Link>
          <a className="btn-accent" href={MAILTO}>
            Get in touch
          </a>
        </header>
        <nav className="mobile-links" aria-label="Mobile">
          <Link href="/about">About</Link>
          <Link href="/#work">Work</Link>
          <Link href="/#contact">Contact</Link>
        </nav>

        <header className="toolbar">
          <div className="lights" aria-hidden="true">
            <span className="light close">
              <IconClose />
            </span>
            <span className="light min">
              <IconMinus />
            </span>
            <span className="light zoom">
              <IconPlus />
            </span>
          </div>
          <div className="toolbar-title">{title}</div>
          <div className="toolbar-actions">
            <a className="btn-accent" href={MAILTO}>
              Get in touch
            </a>
          </div>
        </header>

        <div className="window-body">
          <nav className="sidebar" aria-label="Sidebar">
            <Link className="sidebar-app" href="/">
              <span className="sidebar-mark">K</span>
              Kean
            </Link>
            <Link className={`nav-row${active.about ? " active" : ""}`} href="/about">
              <IconPerson />
              About
            </Link>
            <Link className={`nav-row${active.work ? " active" : ""}`} href="/#work">
              <IconSquareGrid />
              Work
            </Link>
            <Link className={`nav-row${active.contact ? " active" : ""}`} href="/#contact">
              <IconEnvelope />
              Contact
            </Link>
          </nav>
          <div className="content">
            {children}
            <p className="site-footer">© Kean · Bali · 2026</p>
          </div>
        </div>
      </div>
    </div>
  );
}
