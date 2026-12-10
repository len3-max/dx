import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_PAGES === "true";
const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1];
// NEXT_PUBLIC_BASE_PATH wins (e.g. "/dx" for jnuhpsy.com/dx); otherwise fall
// back to the repository name used by <owner>.github.io/<repo>.
const basePath = isGitHubPages
  ? (process.env.NEXT_PUBLIC_BASE_PATH ??
    (repositoryName ? `/${repositoryName}` : ""))
  : "";

// Date the site was built, in Korean time (CI runners use UTC); shown in the footer.
const buildDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
}).format(new Date());

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_DATE: buildDate },
  ...(isGitHubPages
    ? {
        output: "export",
        basePath,
        assetPrefix: basePath,
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
