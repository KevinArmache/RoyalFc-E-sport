import { CmsImage } from "@/components/team/cms-image";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { cn } from "@/lib/utils";

const initials = (name) => name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();

// L'encadrement, en lignes compactes.
export function StaffGrid({ staff, as: Heading = "h4", withBio = false }) {
  return (
    <ul className={cn("grid grid-cols-1 gap-3 sm:gap-4", staff.length > 1 && "sm:grid-cols-2", staff.length > 2 && "xl:grid-cols-3")}>
      {staff.map((member) => (
        <li
          key={member.id}
          {...exampleProps(member)}
          data-spotlight=""
          suppressHydrationWarning
          className="flex items-start gap-4 rounded-lg border border-border bg-card p-4 sm:p-5"
        >
          {member.photo ? (
            <CmsImage
              media={member.photo}
              alt={member.photo.alt || `Portrait de ${member.name}`}
              sizes="72px"
              className="size-18 shrink-0 rounded-full object-cover grayscale"
            />
          ) : (
            <span aria-hidden="true" className="grid size-18 shrink-0 place-items-center rounded-full bg-foreground text-xl font-extrabold tracking-tight text-background">
              {initials(member.name)}
            </span>
          )}
          <div className="min-w-0 flex-1 self-center wrap-break-word">
            <Heading className="text-lg leading-tight font-bold tracking-tight">{member.name}</Heading>
            <p className="mt-0.5 text-sm text-muted-foreground">{member.role}</p>
            {withBio && member.bio && <p className="mt-2 text-sm text-pretty whitespace-pre-line">{member.bio}</p>}
          </div>
          <ExampleBadge show={member.isExample} />
        </li>
      ))}
    </ul>
  );
}
