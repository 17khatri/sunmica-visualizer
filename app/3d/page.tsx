import type { Metadata } from "next";
import { ThreeStudio } from "@/components/ThreeStudio";

export const metadata: Metadata = {
  title: "3D Studio | Sunmica Visualizer",
  description:
    "A separate 3D demo mode for selecting parts and applying laminate textures.",
};

export default function ThreeDPage() {
  return (
    <main className="min-h-screen bg-[#efe4d3] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div className="mx-auto max-w-7xl">
        <ThreeStudio />
      </div>
    </main>
  );
}

