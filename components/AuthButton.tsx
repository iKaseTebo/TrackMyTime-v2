'use client';

import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";

export function AuthButton() {
  return (
    <>
      <SignedIn>
        <UserButton appearance={{ elements: { rootBox: "h-9 w-9" } }} />
      </SignedIn>

      <SignedOut>
        <SignInButton mode="modal">
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
          >
            Log in / Sign up
          </button>
        </SignInButton>
      </SignedOut>
    </>
  );
}
