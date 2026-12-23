import { PlainPage } from "@/components/site/plain-page";
import { ThemeToggle } from "@/components/theme-toggle";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata = { robots: PRIVATE_ROBOTS };

export default function AuthLayout({ children }) {
  return (
    <PlainPage action={<ThemeToggle />}>
      <div className="w-full max-w-md animate-rise-in [&_[data-slot=card]]:bg-card/85 [&_[data-slot=card]]:backdrop-blur-xl">
        {children}
      </div>
    </PlainPage>
  );
}
