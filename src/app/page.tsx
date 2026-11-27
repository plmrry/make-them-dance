import React from "react";
import Image from "next/image";
import Beach from "./demo-images/beach-reference.jpeg";
import LivingRoom from "./demo-images/living-room.jpeg";
import Paddler from "./demo-images/paddler.jpeg";
import { ImageUpload } from "./image-upload";

export default function Page() {
  return (
    <>
      <main className="@container mx-auto grid w-[min(90dvw,40rem)] gap-y-10 justify-self-center">
        <header className="text-center text-9xl">Make Them Dance</header>
        <ImageUpload>
          <span className="text-center text-7xl">Upload</span>
        </ImageUpload>
      </main>
    </>
  );
}
