import { getTranslations } from "next-intl/server";
import { ModeToggle } from "@/components/shared/mode-toggle";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { SignOutButton } from "@/features/dashboard/components/sign-out-button";

/**
 * Top bar inside SidebarInset displaying sidebar toggle, workspace title, language switcher, and sign-out.
 */
export async function SiteHeader() {
  const t = await getTranslations("Dashboard");

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 h-4 data-vertical:self-auto"
        />
        <span className="hidden truncate text-base font-medium sm:inline">
          {t("title")}
        </span>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <LocaleSwitcher />
          <ModeToggle />
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
