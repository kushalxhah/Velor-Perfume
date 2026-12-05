import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { versionAssetUrl } from '../../data/products.js';
import UserAvatar from '../common/UserAvatar.jsx';

const NAV_LINKS = [
  { id: 'hero', label: 'Home', page: 'home' },
  { id: 'why-velor', label: 'Why VELOR', page: 'home' },
  { id: 'gender', label: 'Shop by Gender', page: 'home' },
  { id: 'all-products', label: 'All Products', page: 'all-products' },
  { id: 'about', label: 'About', page: 'home' },
  { id: 'deal', label: '5-Pack Offer', page: 'home' },
];

export default function Navbar({
  currentPage = 'home',
  products = [],
  onQuickView,
  onNavigateHome,
  onOpenAllProducts,
  cartCount,
  user,
  onOpenAuth,
  onOpenAccount,
  onLogout,
  onOpenCart,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState(() => {
    if (currentPage === 'all-products') return 'all-products';
    const hashId = typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : '';
    return NAV_LINKS.some((item) => item.id === hashId) ? hashId : 'hero';
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [navQuery, setNavQuery] = useState('');
  const [pillStyle, setPillStyle] = useState({ opacity: 0 });
  const [badgePulse, setBadgePulse] = useState(false);

  const headerRef = useRef(null);
  const navListRef = useRef(null);
  const userMenuRef = useRef(null);
  const searchWrapRef = useRef(null);
  const searchInputRef = useRef(null);
  const linkRefs = useRef({});
  const prevCountRef = useRef(cartCount);
  const isHoveringRef = useRef(false);
  const isProgrammaticScrollRef = useRef(false);
  const scrollLockTimerRef = useRef(null);
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;

  const movePillToEl = useCallback((el) => {
    const listEl = navListRef.current;
    if (!el || !listEl) return;
    const containerEl = listEl.parentElement || listEl;
    const rect = el.getBoundingClientRect();
    const parentRect = containerEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    setPillStyle({
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      left: `${rect.left - parentRect.left}px`,
      top: `${rect.top - parentRect.top}px`,
      opacity: 1,
    });
  }, []);

  const syncActivePill = useCallback(() => {
    if (isHoveringRef.current) return;
    if (!activeIdRef.current) {
      setPillStyle((prev) => ({ ...prev, opacity: 0 }));
      return;
    }
    const activeEl = linkRefs.current[activeIdRef.current];
    if (activeEl) {
      movePillToEl(activeEl);
    } else {
      setPillStyle((prev) => ({ ...prev, opacity: 0 }));
    }
  }, [movePillToEl]);

  const clearScrollLock = useCallback(() => {
    isProgrammaticScrollRef.current = false;
    if (scrollLockTimerRef.current) {
      clearTimeout(scrollLockTimerRef.current);
      scrollLockTimerRef.current = null;
    }
  }, []);

  const beginProgrammaticScroll = useCallback((targetId) => {
    setActiveId(targetId);
    isProgrammaticScrollRef.current = true;
    if (scrollLockTimerRef.current) {
      clearTimeout(scrollLockTimerRef.current);
    }
    scrollLockTimerRef.current = setTimeout(() => {
      isProgrammaticScrollRef.current = false;
      scrollLockTimerRef.current = null;
    }, 1100);
  }, []);

  const getActiveSectionId = useCallback(() => {
    if (window.scrollY <= 20) {
      return NAV_LINKS[0].id;
    }

    const docEl = document.documentElement;
    if (window.innerHeight + window.scrollY >= docEl.scrollHeight - 4) {
      return NAV_LINKS[NAV_LINKS.length - 1].id;
    }

    const headerHeight = headerRef.current?.getBoundingClientRect().height || 88;
    const triggerY = Math.min(window.innerHeight * 0.35, headerHeight + 140);

    let currentId = NAV_LINKS[0].id;
    for (const { id } of NAV_LINKS) {
      const sectionEl = document.getElementById(id);
      if (!sectionEl) continue;
      const rect = sectionEl.getBoundingClientRect();
      if (rect.top <= triggerY) {
        currentId = id;
      }
    }
    return currentId;
  }, []);

  useEffect(() => {
    if (currentPage === 'all-products') {
      setActiveId('all-products');
    } else if (currentPage === 'home') {
      const next = getActiveSectionId();
      setActiveId(next);
    } else {
      setActiveId('');
      setPillStyle((prev) => ({ ...prev, opacity: 0 }));
    }
  }, [currentPage, getActiveSectionId]);

  useEffect(() => {
    let rafId = null;

    const updateFromScroll = () => {
      rafId = null;
      const scrollTop = Math.max(
        window.scrollY || 0,
        window.pageYOffset || 0,
        document.documentElement?.scrollTop || 0
      );
      setScrolled(scrollTop > 36);
      if (currentPage !== 'home') return;
      if (isProgrammaticScrollRef.current) return;
      const nextId = getActiveSectionId();
      setActiveId((prev) => (prev === nextId ? prev : nextId));
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateFromScroll);
    };

    const onUserScrollIntent = (e) => {
      if (
        e.type === 'keydown' &&
        !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)
      ) {
        return;
      }
      clearScrollLock();
    };

    const onHashChange = () => {
      const hashId = window.location.hash.replace(/^#/, '');
      if (NAV_LINKS.some((item) => item.id === hashId)) {
        beginProgrammaticScroll(hashId);
      }
    };

    // Sync initial state in case the page loaded scrolled (e.g. browser scroll restoration)
    const initialScrollTop = Math.max(
      window.scrollY || 0,
      window.pageYOffset || 0,
      document.documentElement?.scrollTop || 0
    );
    setScrolled(initialScrollTop > 36);
    if (currentPage === 'home' && !window.location.hash) {
      setActiveId(getActiveSectionId());
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', clearScrollLock, { passive: true });
    window.addEventListener('wheel', onUserScrollIntent, { passive: true });
    window.addEventListener('touchmove', onUserScrollIntent, { passive: true });
    window.addEventListener('keydown', onUserScrollIntent);
    window.addEventListener('hashchange', onHashChange);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      clearScrollLock();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scrollend', clearScrollLock);
      window.removeEventListener('wheel', onUserScrollIntent);
      window.removeEventListener('touchmove', onUserScrollIntent);
      window.removeEventListener('keydown', onUserScrollIntent);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [beginProgrammaticScroll, clearScrollLock, currentPage, getActiveSectionId]);

  useEffect(() => {
    if (prevCountRef.current !== cartCount) {
      prevCountRef.current = cartCount;
      setBadgePulse(true);
      const timer = setTimeout(() => setBadgePulse(false), 300);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [cartCount]);

  useEffect(() => {
    if (!isHoveringRef.current) {
      const activeEl = linkRefs.current[activeId];
      if (activeEl) movePillToEl(activeEl);
    }
  }, [activeId, movePillToEl]);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => syncActivePill());
    const settleTimer = window.setTimeout(() => syncActivePill(), 400);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
    };
  }, [scrolled, currentPage, syncActivePill]);

  useEffect(() => {
    const listEl = navListRef.current;
    const rafId = window.requestAnimationFrame(() => syncActivePill());
    window.addEventListener('resize', syncActivePill);

    let observer;
    if (listEl && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(syncActivePill);
      observer.observe(listEl);
    }

    let mounted = true;
    document.fonts?.ready?.then(() => {
      if (mounted) syncActivePill();
    });

    return () => {
      mounted = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncActivePill);
      observer?.disconnect();
    };
  }, [syncActivePill]);

  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const onOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    if (!user) setUserMenuOpen(false);
  }, [user]);

  const handleNavMouseEnter = () => {
    isHoveringRef.current = true;
  };

  const handleNavMouseLeave = () => {
    isHoveringRef.current = false;
    const activeEl = linkRefs.current[activeId];
    if (activeEl) {
      movePillToEl(activeEl);
    } else {
      setPillStyle((prev) => ({ ...prev, opacity: 0 }));
    }
  };

  const handleSectionClick = (e, id) => {
    e.preventDefault();
    setMobileOpen(false);
    if (id === 'all-products') {
      setActiveId('all-products');
      onOpenAllProducts?.('all');
      return;
    }
    beginProgrammaticScroll(id);
    if (currentPage !== 'home') {
      onNavigateHome?.(id);
      return;
    }

    const targetEl = document.getElementById(id);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (window.location.hash !== `#${id}`) {
      window.history.replaceState(null, '', `#${id}`);
    }
  };

  const searchMatches = useMemo(() => {
    const q = navQuery.trim().toLowerCase();
    const list = products.filter((p) => p.id !== 'velor-deal-5');
    if (!q) return list.slice(0, 5);
    return list
      .filter((p) => {
        const haystack = [
          p.name,
          p.notes,
          p.notesInline,
          p.topNotes,
          p.heartNotes,
          p.baseNotes,
          p.flavorTone,
          p.category,
          p.categoryTag,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 6);
  }, [navQuery, products]);

  useEffect(() => {
    if (!searchOpen) return undefined;
    searchInputRef.current?.focus();
    const onOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [searchOpen]);

  return (
    <header ref={headerRef} className={`header-wrapper${scrolled ? ' scrolled' : ''}`}>
      <nav
        className="navbar"
        aria-label="Main Navigation"
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget) syncActivePill();
        }}
      >
        <a
          href="#hero"
          className="brand-logo"
          onClick={(e) => handleSectionClick(e, 'hero')}
        >
          <span className="brand-crest" aria-hidden="true">
            <svg viewBox="0 0 36 30" width="28" height="24" fill="none">
              <path
                d="M4 5L18 26L32 5M9.5 5L18 18.5L26.5 5"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="brand-wordmark">
            <span className="brand-logo-text">VELOR</span>
            <span className="brand-logo-sub">PERFUMES</span>
          </span>
        </a>

        <div className="nav-menu-container">
          <div className="nav-hover-pill" style={pillStyle} />
          <ul
            className="nav-links"
            ref={navListRef}
            onMouseEnter={handleNavMouseEnter}
            onMouseLeave={handleNavMouseLeave}
          >
            {NAV_LINKS.map((item) => (
              <li
                key={item.id}
                className={`nav-link-item${activeId === item.id ? ' active' : ''}`}
              >
                <a
                  href={item.page === 'all-products' ? '/all-products' : `/#${item.id}`}
                  ref={(node) => {
                    linkRefs.current[item.id] = node;
                  }}
                  onMouseEnter={(e) => movePillToEl(e.currentTarget)}
                  onClick={(e) => handleSectionClick(e, item.id)}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="nav-actions">
          {currentPage !== 'profile' && (
          <div className="nav-search-wrap" ref={searchWrapRef}>
            <button
              type="button"
              className={`nav-icon-btn${searchOpen ? ' active' : ''}`}
              onClick={() => setSearchOpen((prev) => !prev)}
              title="Search Fragrances"
              aria-label="Search VELOR Perfumes"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>

            {searchOpen && (
              <div className="nav-search-popover" role="dialog" aria-label="Search Fragrances">
                <div className="nav-search-input-row">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={navQuery}
                    onChange={(e) => setNavQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchMatches[0] && onQuickView) {
                        onQuickView(searchMatches[0].id);
                        setSearchOpen(false);
                      }
                    }}
                    placeholder="Search perfumes, notes (e.g. Sakura, Noir)..."
                  />
                  {navQuery && (
                    <button
                      type="button"
                      className="home-search-clear"
                      onClick={() => setNavQuery('')}
                      aria-label="Clear search"
                    >
                      ×
                    </button>
                  )}
                </div>

                <div className="nav-search-results">
                  {searchMatches.length > 0 ? (
                    searchMatches.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="nav-search-item"
                        onClick={() => {
                          onQuickView?.(item.id);
                          setSearchOpen(false);
                        }}
                      >
                        <img src={versionAssetUrl(item.image)} alt={item.name} />
                        <div className="nav-search-item-info">
                          <strong>{item.name}</strong>
                          <span>{item.notesInline || item.notes}</span>
                        </div>
                        <span className="nav-search-item-price">
                          ₹{Number(item.price).toLocaleString()}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="nav-search-empty">
                      No perfumes found for &ldquo;{navQuery.trim()}&rdquo;
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          )}

          {user ? (
            <button
              type="button"
              className="nav-user-pill"
              onClick={onOpenAccount}
              aria-label="Open Profile"
            >
              <UserAvatar
                src={user.avatar}
                name={user.name}
                email={user.email}
                imgClassName="nav-user-avatar"
                fallbackClassName="nav-user-monogram"
              />
              <span className="nav-user-name">
                {(user.name || 'Member').split(' ')[0]}
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="nav-auth-btn"
              onClick={onOpenAuth}
            >
              SIGN IN
            </button>
          )}

          <button
            className="nav-icon-btn"
            onClick={onOpenCart}
            title="View Cart"
            aria-label="Open Shopping Cart"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span
              className="cart-counter"
              style={{ transform: badgePulse ? 'scale(1.3)' : 'scale(1)' }}
            >
              {cartCount}
            </span>
          </button>

          <button
            className="mobile-nav-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle Mobile Navigation"
          >
            {mobileOpen ? '✕' : '☰'}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="mobile-nav-dropdown">
          {NAV_LINKS.map((item) => (
            <a
              key={item.id}
              href={item.page === 'all-products' ? '/all-products' : `/#${item.id}`}
              className={activeId === item.id ? 'active' : ''}
              onClick={(e) => handleSectionClick(e, item.id)}
            >
              {item.label}
            </a>
          ))}
          <div className="mobile-nav-auth-row">
            {user ? (
              <>
                <button
                  type="button"
                  className="mobile-nav-auth-btn"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAccount();
                  }}
                >
                  {user.name} (Account)
                </button>
                <button
                  type="button"
                  className="mobile-nav-auth-btn logout"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout();
                  }}
                >
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                className="mobile-nav-auth-btn"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth();
                }}
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
