"use client";

import { useEffect, useRef } from "react";
import type { DocumentGroup } from "@/lib/apply-guides";

type Props = {
  country: string;
  countryName: string;
  groups: DocumentGroup[];
};

/** Only checked item positions are retained; no document, identity or financial
 * details are collected. The text is part of the initial rendered HTML. */
export function ApplicationDocumentsChecklist({ country, countryName, groups }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const output = useRef<HTMLOutputElement>(null);
  const save = useRef<HTMLInputElement>(null);
  const storageNote = useRef<HTMLSpanElement>(null);
  const storageKey = `wta:application-checklist:v1:${country}`;
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);
  // An edited checklist must not silently inherit ticks from an older edition.
  const edition = Array.from(JSON.stringify(groups)).reduce(
    (hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  ).toString(16);

  function fields() {
    return Array.from(root.current?.querySelectorAll<HTMLInputElement>("input[data-document]") ?? []);
  }

  function refreshProgress() {
    if (output.current) output.current.value = `${fields().filter((field) => field.checked).length} of ${total} checked`;
  }

  function updateStorage() {
    refreshProgress();
    try {
      if (save.current?.checked) {
        window.localStorage.setItem(storageKey, JSON.stringify({
          edition,
          checked: fields().map((field) => field.checked),
        }));
        if (storageNote.current) storageNote.current.textContent = "Saved on this device.";
      } else {
        window.localStorage.removeItem(storageKey);
        if (storageNote.current) storageNote.current.textContent = "";
      }
    } catch {
      if (save.current) save.current.checked = false;
      if (storageNote.current) storageNote.current.textContent = "Device storage is unavailable. Your checks still work on this page.";
    }
  }

  useEffect(() => {
    const current = root.current;
    if (!current) return;
    const inputs = Array.from(current.querySelectorAll<HTMLInputElement>("input[data-document]"));
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const record = JSON.parse(raw);
        if (record.edition === edition && Array.isArray(record.checked) &&
          record.checked.length === inputs.length &&
          record.checked.every((value: unknown) => typeof value === "boolean")) {
          inputs.forEach((field, i) => { field.checked = record.checked[i]; });
          if (save.current) save.current.checked = true;
          if (storageNote.current) storageNote.current.textContent = "Saved on this device.";
        } else {
          window.localStorage.removeItem(storageKey);
        }
      }
    } catch {
      // A blocked or malformed local store cannot prevent using the checklist.
    }
    if (output.current) output.current.value = `${inputs.filter((field) => field.checked).length} of ${total} checked`;
    current.dataset.ready = "true";
  }, [edition, storageKey, total]);

  return (
    <div ref={root} className="group">
      <p className="mb-3 font-body text-sm leading-relaxed text-slate">
        Tick the documents you have prepared, where applicable. This is a personal preparation aid, not a visa eligibility assessment. Confirm the required documents with your university and the current official visa checklist.
      </p>
      <p className="hidden print:block print:font-semibold">Applying from {countryName}</p>
      <div className="mb-4 hidden flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-paper p-3 group-data-[ready=true]:flex print:!hidden">
        <output ref={output} aria-live="polite" className="font-utility text-sm font-semibold text-status-open">{0} of {total} checked</output>
        <button type="button" onClick={() => {
          fields().forEach((field) => { field.checked = false; });
          updateStorage();
        }} className="min-h-11 rounded-lg border border-line px-3 font-body text-sm font-semibold text-ink">Reset checks</button>
        <button type="button" onClick={() => window.print()} className="min-h-11 rounded-lg bg-ink px-3 font-body text-sm font-semibold text-paper">Print guide</button>
        <label className="flex min-h-11 items-center gap-2 font-body text-sm text-ink">
          <input ref={save} type="checkbox" onChange={updateStorage} className="h-5 w-5 shrink-0 accent-status-open" />
          Remember checks on this device
        </label>
        <span ref={storageNote} role="status" className="w-full font-body text-xs text-slate" />
      </div>
      <p className="mb-4 font-body text-xs text-slate print:hidden">
        No account needed. Checks from this tool are not sent to us and are not saved by it unless you choose to remember them on this device. Use your browser’s print option to keep a paper copy.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
        {groups.map((group, groupIndex) => (
          <fieldset key={group.group} className="min-w-0 rounded-xl border border-line bg-mist p-4 print:break-inside-avoid print:border-gray-400 print:bg-white">
            <legend className="px-2 font-utility text-xs font-semibold tracking-wide text-slate uppercase">{group.group}</legend>
            <ul className="flex flex-col gap-1">
              {group.items.map((item, index) => {
                const id = `document-${groupIndex}-${index}`;
                return (
                  <li key={item} className="font-body text-sm text-ink">
                    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md py-2 hover:bg-paper print:min-h-0 print:py-1">
                      <input id={id} type="checkbox" data-document="" onChange={updateStorage} className="mt-0.5 h-5 w-5 shrink-0 accent-status-open print:accent-black" />
                      <span className="min-w-0">{item}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}
      </div>
    </div>
  );
}
