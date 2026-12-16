import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import { allPages, list, type Params, type XeroClientService } from "../client/client";
import {
  AssetFields,
  AssetSchema,
  AssetSettingsFields,
  AssetSettingsSchema,
  AssetTypeFields,
  AssetTypeSchema,
  FileAssociationFields,
  FileAssociationSchema,
  FileFields,
  FileSchema,
  FolderFields,
  FolderSchema,
  ProjectFields,
  ProjectSchema,
  ProjectTaskFields,
  ProjectTaskSchema,
  ProjectTimeEntryFields,
  ProjectTimeEntrySchema,
  ProjectUserFields,
  ProjectUserSchema,
} from "../schemas/apps";
import { snapshot, weekly } from "./shared";

/** Every page of a list that wraps its rows in `items`, such as Projects. */
const pages = <A>(
  client: XeroClientService,
  key: string,
  item: Schema.Decoder<A>,
  path: string,
  pageSize: number,
  params: Params = {},
) =>
  allPages(pageSize, (page) =>
    list(client, key, item, path, { params: { ...params, page, pageSize } }),
  );

const assetStatuses = ["DRAFT", "REGISTERED", "DISPOSED"];

export const makeAssets = Effect.fnUntraced(function* (client: XeroClientService) {
  const item = Schema.Struct(AssetFields);
  const read = Effect.forEach(assetStatuses, (status) =>
    pages(client, "items", item, "/assets.xro/1.0/Assets", 200, { status }),
  ).pipe(Effect.map((lists) => lists.flat()));
  return Resource.entity({
    name: "assets",
    rowSchema: AssetSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

export const makeAssetTypes = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "asset_types",
    rowSchema: AssetTypeSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.get(Schema.Array(Schema.Struct(AssetTypeFields)), "/assets.xro/1.0/AssetTypes"),
    )),
  });
});

export const makeAssetSettings = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "asset_settings",
    rowSchema: AssetSettingsSchema,
    version: "readAt",
    ...(yield* snapshot(
      client
        .get(Schema.Struct(AssetSettingsFields), "/assets.xro/1.0/Settings")
        .pipe(Effect.map((settings) => [{ id: "settings", ...settings }])),
    )),
  });
});

const projectsPageSize = 500;
const projects = (client: XeroClientService) =>
  pages(
    client,
    "items",
    Schema.Struct(ProjectFields),
    "/projects.xro/2.0/Projects",
    projectsPageSize,
  );

export const makeProjects = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "projects",
    rowSchema: ProjectSchema,
    version: "readAt",
    ...(yield* snapshot(projects(client))),
  });
});

const perProject = <A>(client: XeroClientService, item: Schema.Decoder<A>, list: string) =>
  projects(client).pipe(
    Effect.flatMap((all) =>
      Effect.forEach(all, ({ projectId }) =>
        pages(
          client,
          "items",
          item,
          `/projects.xro/2.0/Projects/${projectId}/${list}`,
          projectsPageSize,
        ),
      ),
    ),
    Effect.map((lists) => lists.flat()),
  );

export const makeProjectTasks = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "project_tasks",
    rowSchema: ProjectTaskSchema,
    version: "readAt",
    ...(yield* snapshot(perProject(client, Schema.Struct(ProjectTaskFields), "Tasks"))),
  });
});

export const makeProjectTimeEntries = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "project_time_entries",
    rowSchema: ProjectTimeEntrySchema,
    version: "readAt",
    ...(yield* snapshot(perProject(client, Schema.Struct(ProjectTimeEntryFields), "Time"))),
  });
});

export const makeProjectUsers = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "project_users",
    rowSchema: ProjectUserSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(
        client,
        "items",
        Schema.Struct(ProjectUserFields),
        "/projects.xro/2.0/ProjectsUsers",
        projectsPageSize,
      ),
    )),
  });
});

// The Files API calls its page size `pagesize` and returns at most 100.
const filesPageSize = 100;
const files = (client: XeroClientService) =>
  allPages(filesPageSize, (page) =>
    list(client, "Items", Schema.Struct(FileFields), "/files.xro/1.0/Files", {
      params: { page, pagesize: filesPageSize },
    }),
  );

export const makeFiles = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "files",
    rowSchema: FileSchema,
    version: "readAt",
    ...(yield* snapshot(files(client))),
  });
});

export const makeFolders = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "folders",
    rowSchema: FolderSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.get(Schema.Array(Schema.Struct(FolderFields)), "/files.xro/1.0/Folders"),
    )),
  });
});

// One call per file, so links are read weekly.
export const makeFileAssociations = Effect.fnUntraced(function* (client: XeroClientService) {
  const item = Schema.Struct(FileAssociationFields);
  const read = files(client).pipe(
    Effect.flatMap((all) =>
      Effect.forEach(all, (file) =>
        client.get(Schema.Array(item), `/files.xro/1.0/Files/${file.Id}/Associations`),
      ),
    ),
    Effect.map((lists) =>
      lists.flat().map((association) => ({
        ...association,
        id: `${association.FileId}|${association.ObjectId}`,
      })),
    ),
  );
  return Resource.entity({
    name: "file_associations",
    rowSchema: FileAssociationSchema,
    version: "readAt",
    ...(yield* snapshot(read, weekly)),
  });
});
