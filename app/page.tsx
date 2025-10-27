import { RequestForm } from "@/components/RequestForm";

export default function Home() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <RequestForm />
    </section>
  );
}
