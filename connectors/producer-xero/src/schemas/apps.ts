import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, IsoDate, Optional, snapshotReadAt } from "./shared";

const DepreciationSettingSchema = Schema.Struct({
  depreciationMethod: field(Optional(Schema.String), "Method, such as `StraightLine`."),
  averagingMethod: field(Optional(Schema.String), "`ActualDays` or `FullMonth`."),
  depreciationRate: field(Optional(Schema.Finite), "Rate."),
  effectiveLifeYears: field(Optional(Schema.Finite), "Effective life in years."),
  depreciationCalculationMethod: field(Optional(Schema.String), "Calculation method."),
});

export const AssetFields = {
  assetId: field(Schema.String, "Asset ID."),
  assetName: field(Optional(Schema.String), "Name."),
  assetNumber: field(Optional(Schema.String), "Number, such as `FA-0001`."),
  assetTypeId: field(Optional(Schema.String), "ID in `asset_types`."),
  assetStatus: field(Optional(Schema.String), "`Draft`, `Registered` or `Disposed`."),
  purchaseDate: field(Optional(IsoDate), "Purchase date, at midnight UTC."),
  purchasePrice: field(Optional(Schema.Finite), "Purchase price."),
  disposalDate: field(Optional(IsoDate), "Disposal date, at midnight UTC."),
  disposalPrice: field(Optional(Schema.Finite), "Disposal price."),
  warrantyExpiryDate: field(Optional(Schema.String), "Warranty expiry date."),
  serialNumber: field(Optional(Schema.String), "Serial number."),
  accountingBookValue: field(Optional(Schema.Finite), "Book value."),
  bookDepreciationSetting: field(Optional(DepreciationSettingSchema), "Depreciation settings."),
  bookDepreciationDetail: field(
    Optional(
      Schema.Struct({
        depreciationStartDate: field(Optional(IsoDate), "Depreciation start date."),
        costLimit: field(Optional(Schema.Finite), "Value to depreciate, if under the price."),
        residualValue: field(Optional(Schema.Finite), "Value left when fully depreciated."),
        priorAccumDepreciationAmount: field(
          Optional(Schema.Finite),
          "Depreciation before this year.",
        ),
        currentAccumDepreciationAmount: field(Optional(Schema.Finite), "Depreciation this year."),
        currentCapitalGain: field(Optional(Schema.Finite), "Capital gain on disposal."),
        currentGainLoss: field(Optional(Schema.Finite), "Gain or loss on disposal."),
      }),
    ),
    "Depreciation amounts.",
  ),
};

export const AssetSchema = Schema.Struct({ ...AssetFields, readAt: snapshotReadAt })
  .annotate({ description: "Fixed assets: draft, registered and disposed." })
  .pipe(Iceberg.identifier("assetId"));

export const AssetTypeFields = {
  assetTypeId: field(Schema.String, "Asset type ID."),
  assetTypeName: field(Optional(Schema.String), "Name."),
  fixedAssetAccountId: field(Optional(Schema.String), "Asset account, in `accounts`."),
  depreciationExpenseAccountId: field(Optional(Schema.String), "Expense account, in `accounts`."),
  accumulatedDepreciationAccountId: field(
    Optional(Schema.String),
    "Accumulated depreciation account, in `accounts`.",
  ),
  bookDepreciationSetting: field(Optional(DepreciationSettingSchema), "Default depreciation."),
  locks: field(Optional(Schema.Finite), "Number of assets with depreciation that use it."),
};

export const AssetTypeSchema = Schema.Struct({ ...AssetTypeFields, readAt: snapshotReadAt })
  .annotate({ description: "Fixed asset types." })
  .pipe(Iceberg.identifier("assetTypeId"));

export const AssetSettingsFields = {
  assetNumberPrefix: field(Optional(Schema.String), "Prefix of asset numbers."),
  assetNumberSequence: field(Optional(Schema.String), "Next asset number."),
  assetStartDate: field(Optional(IsoDate), "Date depreciation started."),
  lastDepreciationDate: field(Optional(IsoDate), "Last depreciation run."),
  defaultGainOnDisposalAccountId: field(Optional(Schema.String), "Gain account, in `accounts`."),
  defaultLossOnDisposalAccountId: field(Optional(Schema.String), "Loss account, in `accounts`."),
  defaultCapitalGainOnDisposalAccountId: field(
    Optional(Schema.String),
    "Capital gain account, in `accounts`.",
  ),
  optInForTax: field(Optional(Schema.Boolean), "Whether tax depreciation is on."),
};

export const AssetSettingsSchema = Schema.Struct({
  id: field(Schema.String, "Always `settings`. The table has one row."),
  ...AssetSettingsFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "Fixed asset settings, one row." })
  .pipe(Iceberg.identifier("id"));

const amount = (description: string) =>
  field(
    Optional(
      Schema.Struct({
        currency: field(Optional(Schema.String), "Currency."),
        value: field(Optional(Schema.Finite), "Amount."),
      }),
    ),
    description,
  );

export const ProjectFields = {
  projectId: field(Schema.String, "Project ID."),
  contactId: field(Optional(Schema.String), "Customer, in `contacts`."),
  name: field(Optional(Schema.String), "Name."),
  status: field(Optional(Schema.String), "`INPROGRESS` or `CLOSED`."),
  currencyCode: field(Optional(Schema.String), "Currency."),
  deadlineUtc: field(Optional(IsoDate), "Deadline."),
  estimate: amount("Estimate."),
  minutesLogged: field(Optional(Schema.Finite), "Minutes logged on all tasks."),
  minutesToBeInvoiced: field(Optional(Schema.Finite), "Minutes not yet invoiced."),
  totalTaskAmount: amount("Value of tasks."),
  totalExpenseAmount: amount("Value of expenses."),
  taskAmountToBeInvoiced: amount("Task value not yet invoiced."),
  taskAmountInvoiced: amount("Task value invoiced."),
  expenseAmountToBeInvoiced: amount("Expense value not yet invoiced."),
  expenseAmountInvoiced: amount("Expense value invoiced."),
  projectAmountInvoiced: amount("Project value invoiced."),
  deposit: amount("Deposit."),
  depositApplied: amount("Deposit applied."),
  creditNoteAmount: amount("Credit notes."),
  totalInvoiced: amount("Total invoiced."),
  totalToBeInvoiced: amount("Total not yet invoiced."),
};

export const ProjectSchema = Schema.Struct({ ...ProjectFields, readAt: snapshotReadAt })
  .annotate({ description: "Projects." })
  .pipe(Iceberg.identifier("projectId"));

export const ProjectTaskFields = {
  taskId: field(Schema.String, "Task ID."),
  projectId: field(Schema.String, "ID in `projects`."),
  name: field(Optional(Schema.String), "Name."),
  status: field(Optional(Schema.String), "`ACTIVE`, `INVOICED` or `LOCKED`."),
  chargeType: field(Optional(Schema.String), "`TIME`, `FIXED` or `NON_CHARGEABLE`."),
  rate: amount("Rate."),
  estimateMinutes: field(Optional(Schema.Finite), "Estimated minutes."),
  totalMinutes: field(Optional(Schema.Finite), "Minutes logged."),
  totalAmount: amount("Value of logged time."),
  minutesInvoiced: field(Optional(Schema.Finite), "Minutes invoiced."),
  minutesToBeInvoiced: field(Optional(Schema.Finite), "Minutes not yet invoiced."),
  fixedMinutes: field(Optional(Schema.Finite), "Minutes on a fixed task."),
  nonChargeableMinutes: field(Optional(Schema.Finite), "Minutes on a non-chargeable task."),
  amountToBeInvoiced: amount("Value not yet invoiced."),
  amountInvoiced: amount("Value invoiced."),
};

export const ProjectTaskSchema = Schema.Struct({ ...ProjectTaskFields, readAt: snapshotReadAt })
  .annotate({ description: "Tasks of projects." })
  .pipe(Iceberg.identifier("taskId"));

export const ProjectTimeEntryFields = {
  timeEntryId: field(Schema.String, "Time entry ID."),
  projectId: field(Schema.String, "ID in `projects`."),
  taskId: field(Optional(Schema.String), "ID in `project_tasks`."),
  userId: field(Optional(Schema.String), "ID in `project_users`."),
  dateUtc: field(Optional(IsoDate), "Time the work was done."),
  dateEnteredUtc: field(Optional(IsoDate), "Time it was entered."),
  duration: field(Optional(Schema.Finite), "Minutes."),
  description: field(Optional(Schema.String), "Description."),
  status: field(Optional(Schema.String), "`ACTIVE`, `INVOICED` or `LOCKED`."),
};

export const ProjectTimeEntrySchema = Schema.Struct({
  ...ProjectTimeEntryFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "Time logged on projects." })
  .pipe(Iceberg.identifier("timeEntryId"));

export const ProjectUserFields = {
  userId: field(Schema.String, "User ID."),
  name: field(Optional(Schema.String), "Name."),
  email: field(Optional(Schema.String), "Email."),
};

export const ProjectUserSchema = Schema.Struct({ ...ProjectUserFields, readAt: snapshotReadAt })
  .annotate({ description: "Users who can log time on projects." })
  .pipe(Iceberg.identifier("userId"));

export const FileFields = {
  Id: field(Schema.String, "File ID."),
  Name: field(Optional(Schema.String), "File name."),
  MimeType: field(Optional(Schema.String), "MIME type."),
  Size: field(Optional(Schema.Finite), "Size in bytes."),
  FolderId: field(Optional(Schema.String), "ID in `folders`."),
  User: field(
    Optional(
      Schema.Struct({
        Id: field(Optional(Schema.String), "User ID."),
        FullName: field(Optional(Schema.String), "Name."),
      }),
    ),
    "User who added it.",
  ),
  CreatedDateUtc: field(Optional(IsoDate), "Time it was added."),
  UpdatedDateUtc: field(Optional(IsoDate), "Time it last changed."),
};

export const FileSchema = Schema.Struct({ ...FileFields, readAt: snapshotReadAt })
  .annotate({ description: "Files in the file library. File contents are not read." })
  .pipe(Iceberg.identifier("Id"));

export const FolderFields = {
  Id: field(Schema.String, "Folder ID."),
  Name: field(Optional(Schema.String), "Name."),
  FileCount: field(Optional(Schema.Finite), "Number of files."),
  IsInbox: field(Optional(Schema.Boolean), "Whether it is the inbox."),
};

export const FolderSchema = Schema.Struct({ ...FolderFields, readAt: snapshotReadAt })
  .annotate({ description: "Folders of the file library." })
  .pipe(Iceberg.identifier("Id"));

export const FileAssociationFields = {
  FileId: field(Schema.String, "ID in `files`."),
  ObjectId: field(Schema.String, "ID of the record the file is linked to."),
  ObjectGroup: field(Optional(Schema.String), "Group of the record, such as `Invoice`."),
  ObjectType: field(Optional(Schema.String), "Type of the record, such as `ACCREC`."),
  SendWithObject: field(Optional(Schema.Boolean), "Whether the file is sent with the record."),
  AssociationDateUtc: field(Optional(IsoDate), "Time it was linked."),
};

export const FileAssociationSchema = Schema.Struct({
  id: field(Schema.String, "Key: file ID and record ID."),
  ...FileAssociationFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "Links between files and records. Read weekly." })
  .pipe(Iceberg.identifier("id"));
