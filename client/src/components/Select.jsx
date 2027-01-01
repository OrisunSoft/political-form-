import { Children, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { usePresence } from '../usePresence.js';

const SEARCH_FROM = 10;
const GAP = 4;

// Styled replacement for <select>. Takes the same <option> children and calls
// onChange with the same { target: { name, value } } shape.
export default function Select({ id, name, value, onChange, required, disabled, children, ...props }) {
  const { isMr } = useLanguage();
  const autoId = useId();
  const listId = `${id || autoId}-list`;
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);
  const typed = useRef({ text: '', at: 0 });

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [place, setPlace] = useState(null);
  const [invalid, setInvalid] = useState(false);
  const menu = usePresence(open);

  const all = Children.toArray(children).filter(isValidElement).map((option) => ({
    value: String(option.props.value),
    label: Children.toArray(option.props.children).join(''),
  }));
  const current = all.find((o) => o.value === String(value ?? ''));
  // In a required field the empty option is only a hint, not a choice
  const choices = required ? all.filter((o) => o.value !== '') : all;
  const searchable = choices.length > SEARCH_FROM;
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? choices.filter((o) => o.label.toLowerCase().includes(needle) || o.value.toLowerCase().includes(needle))
    : choices;

  const openMenu = () => {
    setQuery('');
    setActive(Math.max(0, choices.findIndex((o) => o === current)));
    setOpen(true);
  };
  const closeMenu = (refocus = true) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };
  const choose = (option) => {
    closeMenu();
    setInvalid(false);
    if (option.value !== String(value ?? '')) onChange({ target: { name, value: option.value, type: 'select' } });
  };

  // Keep the menu attached to the button and inside the screen
  useLayoutEffect(() => {
    if (!open) return undefined;
    const update = (e) => {
      if (e?.target instanceof Node && menuRef.current?.contains(e.target)) return;
      const box = buttonRef.current.getBoundingClientRect();
      const below = window.innerHeight - box.bottom - GAP - 8;
      const above = box.top - GAP - 8;
      const up = below < 220 && above > below;
      setPlace({
        left: Math.max(8, Math.min(box.left, window.innerWidth - menuRef.current.offsetWidth - 8)),
        minWidth: box.width,
        maxHeight: Math.min(360, up ? above : below),
        ...(up ? { bottom: window.innerHeight - box.top + GAP } : { top: box.bottom + GAP }),
      });
    };
    update();
    // On touch screens this would open the keyboard over the list
    if (window.matchMedia('(pointer: fine)').matches) searchRef.current?.focus({ preventScroll: true });
    const onLeave = (e) => {
      if (!menuRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target)) setOpen(false);
    };
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    document.addEventListener('pointerdown', onLeave);
    document.addEventListener('focusin', onLeave);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
      document.removeEventListener('pointerdown', onLeave);
      document.removeEventListener('focusin', onLeave);
    };
  }, [open]);

  useEffect(() => {
    if (open) menuRef.current?.querySelector('.active')?.scrollIntoView({ block: 'nearest' });
  }, [open, active, place?.maxHeight]);

  const jumpTo = (key) => {
    const now = Date.now();
    typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : '') + key.toLowerCase(), at: now };
    const index = choices.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
    if (index >= 0) setActive(index);
  };

  const handleKey = (e) => {
    const inSearch = e.target === searchRef.current;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    const last = shown.length - 1;
    const moves = { ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1) };
    if (!inSearch) Object.assign(moves, { Home: 0, End: last });
    if (e.key in moves) {
      e.preventDefault();
      setActive(moves[e.key]);
    } else if (e.key === 'Enter' || (e.key === ' ' && !inSearch)) {
      e.preventDefault();
      if (shown[active]) choose(shown[active]);
    } else if (e.key === 'Escape') {
      // Close only this menu, not the dialog around it
      e.preventDefault();
      e.nativeEvent.stopPropagation();
      closeMenu();
    } else if (e.key === 'Tab') {
      closeMenu();
    } else if (!inSearch && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      jumpTo(e.key);
    }
  };

  const handleInvalid = (e) => {
    e.preventDefault();
    setInvalid(true);
    const first = [...e.target.form.elements].find((el) => el.willValidate && !el.validity.valid);
    if (first === e.target) setTimeout(() => buttonRef.current?.focus());
  };

  const activeId = open && shown[active] ? `${listId}-${active}` : undefined;

  return (
    <div className="select">
      <button
        {...props}
        ref={buttonRef}
        id={id}
        type="button"
        role="combobox"
        className={`form-control select-btn ${current && current.value !== '' ? '' : 'empty'}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menu.shown ? listId : undefined}
        aria-activedescendant={activeId}
        aria-invalid={invalid || undefined}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={handleKey}
      >
        <span>{current?.label ?? value}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>

      {/* Lets the browser's own form check cover this field */}
      {required && (
        <input
          className="select-check"
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="off"
          value={value ?? ''}
          onChange={() => {}}
          onInvalid={handleInvalid}
          disabled={disabled}
          required
        />
      )}
      {invalid && !value && (
        <p className="select-error" role="alert">{isMr ? 'कृपया यादीतून निवडा.' : 'Please choose from the list.'}</p>
      )}

      {menu.shown &&
        createPortal(
          <div
            ref={menuRef}
            className={`select-menu ${place?.bottom !== undefined ? 'up' : ''} ${menu.closing ? 'closing' : ''}`}
            style={place || { opacity: 0 }}
            onKeyDown={handleKey}
          >
            {searchable && (
              <div className="select-search">
                <Search size={16} aria-hidden="true" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  placeholder={isMr ? 'शोधा' : 'Search'}
                  aria-label={isMr ? 'यादीत शोधा' : 'Search the list'}
                  aria-controls={listId}
                  aria-activedescendant={activeId}
                  autoComplete="off"
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                />
              </div>
            )}
            <ul id={listId} role="listbox" aria-label={props['aria-label']}>
              {shown.map((option, index) => (
                <li
                  key={option.value}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={option === current}
                  className={index === active ? 'active' : undefined}
                  onPointerMove={() => index !== active && setActive(index)}
                  // Keeps focus where it is, so the keyboard still works after a click
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(option)}
                >
                  <span>{option.label}</span>
                  {option === current && <Check size={17} aria-hidden="true" />}
                </li>
              ))}
              {shown.length === 0 && <li className="select-none">{isMr ? 'काही सापडले नाही.' : 'Nothing found.'}</li>}
            </ul>
          </div>,
          document.body
        )}
    </div>
  );
}
