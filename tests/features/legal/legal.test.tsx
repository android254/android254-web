import { cleanup, render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { CodeOfConduct } from "~/features/legal/code-of-conduct";
import { ContactEmail } from "~/features/legal/contact-email";
import { DeleteAccount } from "~/features/legal/delete-account";
import { effectiveNote, isDraft } from "~/features/legal/details";
import { legalMeta } from "~/features/legal/meta";
import { PrivacyPolicy } from "~/features/legal/privacy-policy";
import { TermsOfService } from "~/features/legal/terms-of-service";

afterEach(cleanup);

const complete = {
  effectiveDate: "8 January 2027",
  contactEmail: "hello@example.com",
  usageDataRetention: "1 year",
};

function renderPage(Component: ComponentType) {
  const Stub = createRoutesStub([{ path: "*", Component }]);
  render(<Stub />);
}

describe("legal pages", () => {
  it.each([
    ["Privacy policy", PrivacyPolicy],
    ["Terms of service", TermsOfService],
    ["Delete your Android254 account", DeleteAccount],
    ["Code of conduct", CodeOfConduct],
  ])("%s has a title and working contents links", (title, Page) => {
    renderPage(Page);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(title);
    const targets = [...document.querySelectorAll('nav a[href^="#"]')].map((link) =>
      link.getAttribute("href")!.slice(1),
    );
    expect(targets.length).toBeGreaterThan(0);
    expect(targets.filter((id) => !document.getElementById(id))).toEqual([]);
    expect(new Set(targets).size).toBe(targets.length);
  });

  it("says how to report a problem by email", () => {
    renderPage(CodeOfConduct);
    expect(screen.getByRole("heading", { name: "Report a problem" })).toBeTruthy();
    const report = document.getElementById("report-a-problem");
    expect(report?.parentElement?.querySelector('a[href^="mailto:"]')?.textContent).toBe(
      "droiddevelopers254@gmail.com",
    );
  });

  it("links the delete page to a section that exists in the privacy policy", () => {
    renderPage(DeleteAccount);
    const link = screen.getByRole("link", { name: "privacy policy" });
    const target = new URL(link.getAttribute("href")!, "https://example.com");
    expect(target.pathname).toBe("/privacy");
    cleanup();
    renderPage(PrivacyPolicy);
    expect(document.getElementById(target.hash.slice(1))).not.toBeNull();
  });
});

describe("legal details", () => {
  it("keeps the pages out of search engines until every detail is set", () => {
    const noindex = { name: "robots", content: "noindex" };
    expect(isDraft(complete)).toBe(false);
    expect(legalMeta("Terms", "Rules", complete)).not.toContainEqual(noindex);
    expect(legalMeta("Terms", "Rules", { ...complete, contactEmail: null })).toContainEqual(
      noindex,
    );
  });

  it("shows the date and email once they are set", () => {
    expect(effectiveNote(complete)).toBe("Effective 8 January 2027");
    render(<ContactEmail email={complete.contactEmail} />);
    expect(screen.getByRole("link").getAttribute("href")).toBe("mailto:hello@example.com");
  });
});
