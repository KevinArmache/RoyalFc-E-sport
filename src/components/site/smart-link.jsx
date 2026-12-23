import Link from "next/link";
import { isWebUrl } from "@/cms/links";

// Lien saisi dans le dashboard : page du site, ancre, ou adresse extérieure.
export function SmartLink({ href, newTab = false, children, ...props }) {
  const target = newTab ? { target: "_blank", rel: "noopener noreferrer" } : {};
  if (href.startsWith("/")) return <Link href={href} {...target} {...props}>{children}</Link>;
  return (
    <a href={href} {...(isWebUrl(href) && !newTab ? { rel: "noopener" } : target)} {...props}>
      {children}
    </a>
  );
}
