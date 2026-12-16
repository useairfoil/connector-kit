import type { Demo } from "@useairfoil/connector-kit";

import { accountId, clock, customers, id, kinds, other, round, suppliers, users } from "./shared";

export const appRows = (context: Demo.DemoContext) => {
  const { faker, now } = context;
  const { daysAgo, hoursFrom, monthEnd } = clock(context);
  const readAt = now;
  const projects = [
    ["Spring rebrand", customers[2], "INPROGRESS"],
    ["Website rebuild", customers[4], "INPROGRESS"],
    ["Summer campaign", customers[6], "CLOSED"],
  ] as const;
  const tasks = ["Discovery", "Design", "Build", "Review"] as const;

  return {
    asset_types: [
      {
        assetTypeId: other(300),
        assetTypeName: "Computer equipment",
        fixedAssetAccountId: accountId("710"),
        depreciationExpenseAccountId: accountId("416"),
        accumulatedDepreciationAccountId: accountId("711"),
        bookDepreciationSetting: {
          depreciationMethod: "StraightLine",
          averagingMethod: "FullMonth",
          effectiveLifeYears: 3,
        },
        locks: 3,
        readAt,
      },
    ],
    assets: ["MacBook Pro 16", "MacBook Air 13", "Studio display"].map((name, n) => ({
      assetId: other(310 + n),
      assetName: name,
      assetNumber: `FA-${String(n + 1).padStart(4, "0")}`,
      assetTypeId: other(300),
      assetStatus: "Registered",
      purchaseDate: daysAgo(300 + n * 90),
      purchasePrice: [2_499, 1_199, 1_499][n],
      serialNumber: `C02${faker.string.alphanumeric({ length: 8, casing: "upper" })}`,
      accountingBookValue: round([2_499, 1_199, 1_499][n] * 0.6),
      readAt,
    })),
    asset_settings: [
      {
        id: "settings",
        assetNumberPrefix: "FA-",
        assetNumberSequence: "0004",
        assetStartDate: daysAgo(1000),
        lastDepreciationDate: monthEnd(1),
        optInForTax: false,
        readAt,
      },
    ],
    projects: projects.map(([name, contact, status], n) => ({
      projectId: other(400 + n),
      contactId: id(kinds.contact, contact),
      name,
      status,
      currencyCode: "GBP",
      deadlineUtc: daysAgo(-30 + n * 60),
      estimate: { currency: "GBP", value: 8_000 + n * 2_000 },
      minutesLogged: 2_400 + n * 600,
      readAt,
    })),
    project_tasks: projects.flatMap((_, n) =>
      tasks.map((name, t) => ({
        taskId: other(420 + n * 10 + t),
        projectId: other(400 + n),
        name,
        status: "ACTIVE",
        chargeType: "TIME",
        rate: { currency: "GBP", value: 95 },
        estimateMinutes: 600,
        totalMinutes: 480 + t * 60,
        readAt,
      })),
    ),
    project_time_entries: projects.flatMap((_, n) =>
      Array.from({ length: 8 }, (_, e) => ({
        timeEntryId: other(500 + n * 20 + e),
        projectId: other(400 + n),
        taskId: other(420 + n * 10 + (e % tasks.length)),
        userId: id(kinds.user, e % 2),
        dateUtc: hoursFrom(daysAgo(e * 3 + n * 40), 9),
        dateEnteredUtc: hoursFrom(daysAgo(e * 3 + n * 40), 17),
        duration: 60 + (e % 4) * 30,
        description: `${tasks[e % tasks.length]} session`,
        status: e < 4 ? "ACTIVE" : "INVOICED",
        readAt,
      })),
    ),
    project_users: users.slice(0, 2).map(([first, last], n) => ({
      userId: id(kinds.user, n),
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}@northwindstudio.example`,
      readAt,
    })),
    folders: [
      { Id: other(600), Name: "Inbox", FileCount: 2, IsInbox: true, readAt },
      {
        Id: other(601),
        Name: "Contracts",
        FileCount: 2,
        IsInbox: false,
        readAt,
      },
    ],
    files: [
      ["Ridgeway contract.pdf", 601],
      ["Hamilton Smith SOW.pdf", 601],
      ["Poster proof.png", 600],
      ["Rent invoice.pdf", 600],
    ].map(([name, folder], n) => ({
      Id: other(610 + n),
      Name: String(name),
      MimeType: String(name).endsWith(".png") ? "image/png" : "application/pdf",
      Size: faker.number.int({ min: 50_000, max: 2_000_000 }),
      FolderId: other(Number(folder)),
      User: { Id: id(kinds.user, 0), FullName: "Emma Lawson" },
      CreatedDateUtc: daysAgo(20 + n * 15),
      UpdatedDateUtc: daysAgo(20 + n * 15),
      readAt,
    })),
    file_associations: [0, 1, 2, 3].map((n) => {
      const contact = [customers[4], customers[2], suppliers[4], suppliers[3]][n];
      return {
        id: `${other(610 + n)}|${id(kinds.contact, contact)}`,
        FileId: other(610 + n),
        ObjectId: id(kinds.contact, contact),
        ObjectGroup: "Contact",
        ObjectType: n < 2 ? "Customer" : "Supplier",
        SendWithObject: false,
        AssociationDateUtc: daysAgo(20 + n * 15),
        readAt,
      };
    }),
  };
};
