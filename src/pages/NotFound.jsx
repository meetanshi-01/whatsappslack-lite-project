import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center dark:bg-gray-950">
      <p className="text-6xl font-bold text-brand-500">404</p>
      <h1 className="mt-2 text-xl font-semibold text-gray-900 dark:text-gray-100">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-gray-500 dark:text-gray-400">
        The page you're looking for doesn't exist in WhatsAppSlack Lite.
      </p>
      <Link
        to="/chat"
        className="mt-6 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
      >
        Back to Chat
      </Link>
    </main>
  );
}
