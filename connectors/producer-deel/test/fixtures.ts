// Small rows with the fields each schema needs, shaped like Deel's spec.

export const contract = (id: string, type: string) => ({
  id,
  type,
  title: "Senior Software Engineer",
  status: "in_progress",
  client: { team: { id: "team-1", name: "Product" } },
  worker: { id: `worker-${id}`, full_name: "Ana Costa" },
  created_at: "2026-03-02T10:00:00.000Z",
  signatures: { client_signed_at: null, worker_signature: null, worker_signed_at: null },
  invitations: {},
  is_archived: false,
  is_shielded: false,
  termination_date: null,
});

export const timeOff = {
  id: "to-1",
  amount: "2",
  status: "APPROVED",
  is_paid: true,
  start_date: "2026-12-10",
  end_date: "2026-12-11",
  created_at: "2026-12-01T09:00:00.000Z",
  updated_at: "2026-12-05T11:58:00.000Z",
  requested_at: "2026-12-01T09:00:00.000Z",
  half_start_date: false,
  half_end_date: false,
  entitlement_unit: "DAYS",
  time_off_type_id: "type-1",
};

export const invoice = {
  id: "inv-1",
  label: "INV-2026-001",
  total: "4049.00",
  status: "pending",
  vat_id: null,
  paid_at: null,
  currency: "USD",
  due_date: "2026-12-08T00:00:00.000Z",
  issued_at: "2026-12-01T00:00:00.000Z",
  vat_total: "0.00",
  created_at: "2026-12-01T00:00:00.000Z",
  is_overdue: false,
  contract_id: "c-1",
  vat_percentage: null,
};

export const milestone = {
  id: 7,
  title: "First release",
  amount: "3000.00",
  status: "approved",
  created_at: "2026-11-01T00:00:00.000Z",
  description: "Ship the first release.",
  reported_by: {},
  reviewed_by: {},
  approval_requested: true,
};

export const payrollCycle = (id: string, has_g2n_report: boolean) => ({
  id,
  type: "REGULAR",
  has_g2n_report,
  legal_entity_id: "le-1",
});
