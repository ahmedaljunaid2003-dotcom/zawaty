import Link from "next/link";
import GiftRevealClient from "@/components/GiftRevealClient";
import { getGiftRevealByToken } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function GiftRevealPage(props: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await props.params;
  const gift = getGiftRevealByToken(token);

  if (!gift) {
    return (
      <div className="min-h-screen bg-[#09090B] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="font-serif text-3xl text-[#F5DFAA]">رابط الهدية غير موجود</h1>
        <p className="text-sm text-zinc-400">
          تأكد من صحة رمز الهدية أو رقم الطلب وحاول مرة أخرى.
        </p>
        <Link
          href="/"
          className="rounded-full bg-[#C8A461] text-[#09090B] font-bold px-6 py-2.5 text-sm"
        >
          العودة إلى ذواتي
        </Link>
      </div>
    );
  }

  return <GiftRevealClient gift={gift as unknown as Parameters<typeof GiftRevealClient>[0]["gift"]} />;
}
