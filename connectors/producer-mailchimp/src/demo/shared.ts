import type { Demo } from "@useairfoil/connector-kit";

import { createHash } from "node:crypto";

const day = 24 * 60 * 60 * 1000;

export const clock = ({ now }: Demo.DemoContext) => ({
  daysAgo: (days: number) => new Date(now.getTime() - days * day),
  minutesAfter: (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60 * 1000),
});

/** Mailchimp IDs are 10 hex characters. */
export const hexId = (base: number, index: number) => (base + index).toString(16).padStart(10, "0");

/** A member ID is the MD5 of the lowercase email. */
export const memberId = (email: string) =>
  createHash("md5").update(email.toLowerCase()).digest("hex");

// [id, name, from name]
export const lists = [
  ["4f1c2a9b7e", "Northwind Coffee Newsletter", "Northwind Coffee"],
  ["8d3e6b1f02", "Northwind Wholesale", "Northwind Wholesale"],
] as const;

export const interestCategories = [
  ["b61e0a4c3d", 0, "What do you like to brew?"],
  ["2c9f7d1e85", 1, "Your business type"],
] as const;

// [id, category index, name]
export const interests = [
  ["0e4a7c1b9f", 0, "Espresso"],
  ["7d2b9e6a13", 0, "Filter"],
  ["a95c3f0e27", 0, "Cold brew"],
  ["3b8e1d7c60", 1, "Cafe"],
  ["c41f6a2e9d", 1, "Restaurant"],
] as const;

// [id, list index, name, type]
export const segments = [
  [41001n, 0, "VIP", "static"],
  [41002n, 0, "Beta testers", "static"],
  [41003n, 0, "Opened in the last 30 days", "saved"],
  [41004n, 1, "Wholesale leads", "static"],
] as const;

export const storeId = "northwind-shop";

// [id, title, type, [variant title, price]]
export const products = [
  [
    "prod_1001",
    "Ethiopia Yirgacheffe",
    "Whole bean",
    [
      ["250 g", 14.5],
      ["1 kg", 48],
    ],
  ],
  [
    "prod_1002",
    "Colombia Huila",
    "Whole bean",
    [
      ["250 g", 13],
      ["1 kg", 44],
    ],
  ],
  [
    "prod_1003",
    "House Espresso Blend",
    "Whole bean",
    [
      ["250 g", 12],
      ["1 kg", 40],
    ],
  ],
  ["prod_1004", "Decaf Brazil", "Ground", [["250 g", 12.5]]],
  [
    "prod_1005",
    "Ceramic Pour-Over Dripper",
    "Brewing gear",
    [
      ["White", 28],
      ["Black", 28],
    ],
  ],
  ["prod_1006", "Glass Cold Brew Jar", "Brewing gear", [["1 L", 34]]],
] as const;

export const variantId = (product: number, variant: number) =>
  `${products[product][0]}_v${variant + 1}`;

export const promoRules = [
  ["rule_welcome", "Welcome offer", "WELCOME10", 0.1, "percentage"],
  ["rule_ship", "Free shipping weekend", "FREESHIP", 6, "fixed"],
] as const;

export const automationId = "5e7a1c9d3b";
export const automationEmails = [
  ["9a1d4e7b20", "Welcome to Northwind Coffee", 0],
  ["9a1d4e7b21", "How to brew the perfect cup", 2],
  ["9a1d4e7b22", "Your first order, 10% off", 5],
] as const;

export const surveyId = "s7e3a9c1d5";
export const surveyQuestions = [
  ["q1", "How do you brew at home?", "pickOne"],
  ["q2", "How likely are you to recommend us?", "range"],
  ["q3", "What should we roast next?", "text"],
] as const;

export const campaignFolders = [
  ["f1a2b3c4d5", "Newsletters"],
  ["f6e7d8c9b0", "Promotions"],
] as const;

export const links = [
  "https://northwind.example/shop",
  "https://northwind.example/blog/brew-guide",
  "https://northwind.example/subscriptions",
] as const;

// Fake addresses stay on example domains.
export const emailDomains = ["example.com", "example.net", "example.org", "mail.example"] as const;
