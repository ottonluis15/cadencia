import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Dumbbell, HelpCircle, History, ListChecks, Menu, User, X } from 'lucide-react';
import styles from './AppShell.module.css';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Dumbbell;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Treinos', icon: Dumbbell, end: true },
  { to: '/exercicios', label: 'Exercícios', icon: ListChecks },
  { to: '/historico', label: 'Histórico', icon: History },
  { to: '/perfil', label: 'Perfil', icon: User },
  { to: '/ajuda', label: 'Ajuda', icon: HelpCircle },
];

export interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!drawerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        menuBtnRef.current?.focus();
      }
    };

    const firstLink = drawerRef.current?.querySelector<HTMLAnchorElement>('a');
    firstLink?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen]);

  return (
    <div className={styles.shell}>
      <header className={styles.mobileHeader}>
        <button
          ref={menuBtnRef}
          type="button"
          className={styles.menuButton}
          onClick={() => setDrawerOpen(true)}
          aria-label="Abrir menu"
          aria-expanded={drawerOpen}
          aria-controls="cadencia-drawer"
        >
          <Menu size={24} aria-hidden="true" />
        </button>
        <span className={styles.mobileBrand}>Cadência</span>
      </header>

      <aside className={styles.sidebar} aria-label="Navegação principal">
        <div className={styles.brandBlock}>
          <svg
            className={styles.brandMark}
            viewBox="0 0 32 32"
            width="28"
            height="28"
            aria-hidden="true"
          >
            <circle
              cx="16"
              cy="16"
              r="11.5"
              fill="none"
              stroke="#1F4FD1"
              strokeWidth="4.5"
            />
            <path
              d="M16 4.5 A11.5 11.5 0 0 1 27.5 16"
              fill="none"
              stroke="#F2B705"
              strokeWidth="4.5"
            />
            <circle cx="16" cy="16" r="3" fill="#EEF2F7" />
          </svg>
          <span className={styles.brandText}>Cadência</span>
        </div>

        <nav className={styles.navList}>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={label}
              aria-label={label}
              className={({ isActive }) =>
                `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
              }
            >
              <Icon size={22} aria-hidden="true" className={styles.navIcon} />
              <span className={styles.navLabel}>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      {drawerOpen ? (
        <div
          className={styles.drawerBackdrop}
          onClick={() => {
            setDrawerOpen(false);
            menuBtnRef.current?.focus();
          }}
        />
      ) : null}

      <aside
        id="cadencia-drawer"
        ref={drawerRef}
        className={`${styles.drawer} ${drawerOpen ? styles.drawerOpen : ''}`}
        aria-label="Menu de navegação"
        aria-hidden={!drawerOpen}
      >
        <div className={styles.drawerHeader}>
          <span className={styles.brandText}>Cadência</span>
          <button
            type="button"
            className={styles.drawerClose}
            onClick={() => {
              setDrawerOpen(false);
              menuBtnRef.current?.focus();
            }}
            aria-label="Fechar menu"
          >
            <X size={24} aria-hidden="true" />
          </button>
        </div>

        <nav className={styles.navList}>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
              }
            >
              <Icon size={22} aria-hidden="true" className={styles.navIcon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className={styles.main} id="main-content">
        <div className={styles.mainInner}>{children}</div>
      </main>
    </div>
  );
}
