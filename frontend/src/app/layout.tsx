import type { Metadata, Viewport } from "next";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import "./globals.css";
import { PageTitle } from "@/components/layout/PageTitle";
import { StoreProvider } from "@/redux/StoreProvider";

// App-wide metadata for the document head; the title is set by PageTitle.
export const metadata: Metadata = {
  description: "Private media tracker for games, movies, series, anime, and books",
};

// Fit the phone screen (including notches) and match the browser bar to the app background.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#302a20",
};

// Root layout wrapping the entire app
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <AppRouterCacheProvider>
          <StoreProvider>
            <PageTitle />
            {children}
          </StoreProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
