"use client";

import { Suspense } from "react";
import { GoogleCallbackInner } from "./GoogleCallbackInner";

function GoogleCallbackFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <p>Authentification en cours...</p>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense fallback={<GoogleCallbackFallback />}>
      <GoogleCallbackInner />
    </Suspense>
  );
}