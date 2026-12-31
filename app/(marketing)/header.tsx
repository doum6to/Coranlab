import { auth } from "@/lib/supabase/server";
import { UserButton } from "@/components/user-button";

import { HeaderLogin, HeaderLogo } from "./header-links";
import { LanguageSwitch } from "./language-switch";

export const Header = async () => {
  const { userId } = await auth();

  return (
    <header className="h-16 w-full px-4 sm:h-20 sm:px-6">
      <div className="mx-auto flex h-full items-center justify-between lg:max-w-[1040px]">
        <HeaderLogo />
        <div className="flex items-center gap-1 sm:gap-3">
          <LanguageSwitch />
          {userId ? <UserButton /> : <HeaderLogin />}
        </div>
      </div>
    </header>
  );
};
