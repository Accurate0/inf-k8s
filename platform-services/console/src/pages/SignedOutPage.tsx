import { Boxes } from 'lucide-react';

export function SignedOutPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4">
      <Boxes className="size-8 text-accent" />
      <p className="text-muted">You're signed out of the console.</p>
      <a href="/" className="rounded-md bg-accent px-4 py-2 font-medium text-white">
        Sign in again
      </a>
    </div>
  );
}
