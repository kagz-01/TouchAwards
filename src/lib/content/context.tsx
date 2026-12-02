import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_SITE_CONTENT, type StorefrontContent } from "./defaults";

const SiteContentContext = createContext<StorefrontContent>(DEFAULT_SITE_CONTENT);

export function SiteContentProvider({
  content,
  children,
}: {
  content: StorefrontContent;
  children: ReactNode;
}) {
  return <SiteContentContext.Provider value={content}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}
