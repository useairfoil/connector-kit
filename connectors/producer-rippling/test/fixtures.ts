// Examples from Rippling's API docs.

export const salesDepartment = {
  id: "65699295fb7bc7c3510f4075",
  created_at: "2023-12-01T08:00:21.551000+00:00",
  updated_at: "2025-04-20T13:50:50.632000+00:00",
  name: "Sales",
  parent_id: null,
  parent: null,
  reference_code: "10f4075",
  department_hierarchy_id: ["65699295fb7bc7c3510f4075"],
  department_hierarchy: null,
};

export const smbDepartment = {
  id: "65699295fb7bc7c3510f407f",
  created_at: "2023-12-01T08:00:21.744000+00:00",
  updated_at: "2025-04-20T13:50:50.674000+00:00",
  name: "SMB",
  parent_id: "65699295fb7bc7c3510f4075",
  parent: null,
  reference_code: "10f407f",
  department_hierarchy_id: ["65699295fb7bc7c3510f4075", "65699295fb7bc7c3510f407f"],
  department_hierarchy: null,
};

export const worker = (id: string, updatedAt: string) => ({
  id,
  created_at: "2024-01-15T18:22:10+00:00",
  updated_at: updatedAt,
  work_email: "alex.chen@example.com",
  status: "ACTIVE",
  custom_fields: [
    {
      id: "65b2c3d4e5f6789012345678",
      name: "employee_is_manager_api",
      type: "text",
      value: "True",
    },
  ],
});

const role = { id: "6569928dfb7bc7c3510f3f14", display_value: "Jane Smith", image: "" };

export const licenseRecord = {
  id: "019c4efd-a27c-78ff-aeb2-7ee4becbf614",
  updated_at: "2026-02-11T23:16:11.004Z",
  created_at: "2026-02-11T23:16:11.004Z",
  created_by: role,
  external_id: null,
  last_modified_by: role,
  name: "License 1",
  owner_role: role,
  system_updated_at: "2026-02-11T23:16:11.004Z",
  textfield__c: "A",
};
