"use client";

export default function TestPage() {
  console.log("URL:", typeof URL);
  console.log("document:", typeof document);
  console.log("querySelector:", typeof document.querySelector);
  return <div>TEST PAGE</div>;
}
