import React from 'react';
import { ageToday } from '../utils/birthday.js';

/**
 * In-app birthday notification: "🎂 It's Priya's birthday today!".
 * Shown once per day per contact until acknowledged; the cake icon stays in the chat list all day.
 */
export default function BirthdayNotice({ people, onWish, onDismiss }) {
  if (people.length === 0) return null;
  const names = people.map((p) => p.name);
  const title =
    people.length === 1
      ? `It's ${names[0]}'s birthday today!`
      : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} have birthdays today!`;
  const age = people.length === 1 ? ageToday(people[0].birthday) : null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[45] flex justify-center px-3" role="region" aria-label="Birthday notification">
      <div className="pointer-events-auto w-full max-w-md animate-pop-in overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-2xl dark:border-amber-500/30 dark:bg-wa-panelDark" role="status" aria-live="polite">
        <div className="flex items-start gap-3 p-4">
          <span className="grid h-12 w-12 shrink-0 animate-bounce place-items-center rounded-full bg-amber-100 text-2xl dark:bg-amber-500/20" aria-hidden="true">🎂</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-900 dark:text-wa-text">{title}</p>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-wa-mutedDark">
              {age && age > 0 ? `Turning ${age} today. ` : ''}Send a quick wish — a cake icon appears next to their chat all day.
            </p>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {people.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onWish(p)}
                    className="rounded-full bg-brand-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-wa-panelDark"
                  >
                    🎉 Wish {p.name.split(' ')[0]}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <button type="button" onClick={onDismiss} aria-label="Dismiss birthday notification" className="shrink-0 rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-white/10">✕</button>
        </div>
      </div>
    </div>
  );
}
