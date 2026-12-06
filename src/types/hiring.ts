import { z } from "zod";

export const OpenRoleSchema = z.object({
  title: z.string(),
  url: z.string(),
  location: z.string().nullable(),
  team: z.string().nullable(),
});

export const CompanyHiringSchema = z.object({
  companyId: z.string(),
  checkedAt: z.string(),
  /**
   * roles_listed: a public job board linked from their site returned roles.
   * careers_page / careers_page_other_board: a careers link exists, roles not machine-readable.
   * no_careers_link, no_site, blocked_by_robots: nothing to show.
   */
  status: z.enum(["roles_listed", "careers_page", "careers_page_other_board", "no_careers_link", "no_site", "blocked_by_robots"]),
  careersUrl: z.string().nullable(),
  board: z.enum(["lever", "greenhouse", "ashby", "workable"]).nullable(),
  /** board: from a job board's API. page: read from the careers page's own HTML, less reliable. */
  rolesFrom: z.enum(["board", "page"]).nullable().default(null),
  roles: z.array(OpenRoleSchema),
});

export const HiringFileSchema = z.object({
  generatedAt: z.string(),
  companies: z.array(CompanyHiringSchema),
});

export type OpenRole = z.infer<typeof OpenRoleSchema>;
export type CompanyHiring = z.infer<typeof CompanyHiringSchema>;
export type HiringFile = z.infer<typeof HiringFileSchema>;
