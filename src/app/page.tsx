import React from "react";

export default function Page() {
  return (
    <>
      <main className="mx-auto grid w-[min(90dvw,40rem)] gap-y-10 justify-self-center">
        <header className="text-center text-9xl">Make Them Dance</header>
        <section className="grid aspect-square w-full place-items-center border-2 border-dotted border-foreground cursor-pointer">
          <div className="text-center text-7xl">Upload</div>
        </section>
      </main>
    </>
  );
}
