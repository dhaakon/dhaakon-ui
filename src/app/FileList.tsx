'use client';

import { forwardRef, useEffect, useRef, type HTMLAttributes } from 'react';
import { useLocale } from 'react-aria-components';
import { cn } from '../lib/cn';
import { Progress } from '../components/Progress/Progress';
import { XIcon } from '../lib/icons';
import { useMergedRef } from './mergeRefs';

export interface UploadFile {
  id: string;
  name: string;
  /** Size in bytes. Omitted from the row when it is not a non-negative finite number. */
  size?: number;
  /** 0–100 while uploading; omit when done. */
  progress?: number;
  error?: string;
}

export interface FileListLabels {
  /** Accessible name of a row's remove button. Default ``(name) => `Remove ${name}` ``. */
  remove?: (name: string) => string;
  /** Accessible name of a row's progress bar. Default ``(name) => `Uploading ${name}` ``. */
  uploading?: (name: string) => string;
}

export interface FileListProps extends HTMLAttributes<HTMLUListElement> {
  files: readonly UploadFile[];
  onRemove?: (id: string) => void;
  /** Accessible name of the list. Default "Files". */
  label?: string;
  /** Wording of the rows, for translation. */
  labels?: FileListLabels;
}

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

/** Binary steps (1 KB = 1,024 B), one decimal below 100 of a unit, digits in the reader's locale. */
function formatBytes(bytes: number | undefined, locale: string) {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return null;
  let unit = 0;
  let value = bytes;
  while (value >= 1024 && unit < UNITS.length - 1) { value /= 1024; unit++; }
  const digits = value >= 100 || unit === 0 ? 0 : 1;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)} ${UNITS[unit]}`;
}

/**
 * Selected or uploading files, with progress and a remove control.
 *
 * The companion to `DropZone`: the zone accepts files, this shows what
 * happened to them. Failures stay in the list with their reason rather than
 * vanishing.
 */
export const FileList = forwardRef<HTMLUListElement, FileListProps>(function FileList({ files, onRemove, label = 'Files', labels, className, ...rest }, ref) {
  const { locale } = useLocale();
  const listRef = useRef<HTMLUListElement | null>(null);
  const setRefs = useMergedRef(listRef, ref);
  // Removing a file unmounts the button that had focus; hand it to the neighbouring
  // row (or the list itself once it is empty) rather than dropping it on <body>.
  const refocus = useRef<number | null>(null);
  useEffect(() => {
    const index = refocus.current;
    if (index == null) return;
    refocus.current = null;
    const list = listRef.current;
    if (!list || list.contains(document.activeElement)) return;
    const buttons = list.querySelectorAll<HTMLElement>('.dhk-filelist__remove');
    (buttons[Math.min(index, buttons.length - 1)] ?? list).focus();
  });

  return (
    <ul className={cn('dhk-filelist', className)} aria-label={label} tabIndex={-1} {...rest} ref={setRefs}>
      {files.map((f, index) => {
        const size = formatBytes(f.size, locale);
        return (
          <li className="dhk-filelist__item" key={f.id}>
            <span className="dhk-filelist__meta" aria-hidden>◫</span>
            <span className="dhk-filelist__name" title={f.name}>{f.name}</span>
            <span className="dhk-filelist__end">
              {size != null && <span className="dhk-filelist__meta">{size}</span>}
              {onRemove && (
                <button
                  type="button"
                  className="dhk-tag__remove dhk-filelist__remove"
                  aria-label={labels?.remove?.(f.name) ?? `Remove ${f.name}`}
                  onClick={() => {
                    refocus.current = index;
                    onRemove(f.id);
                  }}
                >
                  <XIcon />
                </button>
              )}
            </span>
            {f.progress != null && f.error == null && (
              <div className="dhk-filelist__progress">
                <Progress
                  aria-label={labels?.uploading?.(f.name) ?? `Uploading ${f.name}`}
                  value={f.progress}
                  showValue={false}
                  tone="accent"
                />
              </div>
            )}
            {f.error != null && <span className="dhk-filelist__error">{f.error}</span>}
          </li>
        );
      })}
    </ul>
  );
});
