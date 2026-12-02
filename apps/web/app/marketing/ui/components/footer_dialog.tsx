import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@workspace/ui/components/dialog'
import { Title } from '@workspace/ui/components/title'

/** Small footer link that opens a legal text in a dialog. */
export default function FooterDialog({
  label,
  title,
  description,
  children,
}: {
  label: string
  title: React.ReactNode
  description: string
  children: React.ReactNode
}) {
  return (
    <Dialog>
      <DialogTrigger className="cursor-pointer rounded-full border border-border px-3 py-1.5 text-xs font-extrabold tracking-[0.12em] uppercase outline-none transition-colors hover:border-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        {label}
      </DialogTrigger>
      <DialogContent className="max-h-[85svh] gap-6 overflow-y-auto rounded-3xl border-2 border-foreground bg-background p-6 shadow-[8px_8px_0_var(--primary)] ring-0 sm:max-w-xl sm:p-8">
        <div className="flex flex-col gap-2 pr-8">
          <DialogTitle asChild>
            <Title as="h2" size="md">
              {title}
            </Title>
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">{description}</DialogDescription>
        </div>
        <div className="flex flex-col gap-5 text-base leading-relaxed text-muted-foreground [&_a]:text-primary [&_a]:underline-offset-4 [&_a:hover]:underline [&_h3]:text-xs [&_h3]:font-extrabold [&_h3]:tracking-[0.14em] [&_h3]:text-foreground [&_h3]:uppercase [&_section]:flex [&_section]:flex-col [&_section]:gap-1.5">
          {children}
        </div>
      </DialogContent>
    </Dialog>
  )
}
